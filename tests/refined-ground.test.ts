import test from 'node:test';
import assert from 'node:assert/strict';
import {buildGround} from '../scripts/refined-ground.mjs';
import {readFileSync} from 'node:fs';
import {inflateSync} from 'node:zlib';
import {chimneyMouth,yardSprites} from '../src/yard-layout.ts';

function tile(w:number,h:number){
 const pixels=new Uint32Array(w*h);
 function box(x:number,y:number,width:number,height:number,color:number){
  if(x<0||y<0||x+width>w||y+height>h)throw Error('Outside sprite');
  for(let j=y;j<y+height;j++)pixels.fill(color,j*w+x,j*w+x+width);
 }
 return {w,h,box,pixels};
}

test('meadow is opaque and repeatable, with the rail and sleepers clear of the verge',()=>{
 function render(){
  const result:Record<string,ReturnType<typeof tile>>={};
  buildGround({tile,save:(_:string,key:string,image:ReturnType<typeof tile>)=>result[key]=image});
  return result;
 }
 const a=render(),b=render();
 assert.deepEqual(a.meadow.pixels,b.meadow.pixels);
 assert.ok(a.meadow.pixels.every(c=>c!==0));
 const {w,h,pixels}=a.ballastEdge;
 assert.ok(pixels.subarray(11*w,(h-11)*w).every(c=>!c));
 assert.ok(pixels.subarray(0,10*w).some(c=>c));
 assert.ok(pixels.subarray(-10*w).some(c=>c));
});

// Read the indexed PNG8 sprites shipped to players without invoking the offline
// art toolchain. ImageMagick emits unfiltered rows with one transparent index.
function sprite(name:string){
 const png=readFileSync(new URL('../public/assets/refined/'+name+'.png',import.meta.url));
 const w=png.readUInt32BE(16),h=png.readUInt32BE(20),chunks:Buffer[]=[];
 assert.deepEqual([...png.subarray(24,26)],[8,3]);
 let transparent=-1;
 for(let i=8;i<png.length;){
  const size=png.readUInt32BE(i),kind=png.toString('ascii',i+4,i+8);
  const data=png.subarray(i+8,i+8+size);
  if(kind==='IDAT')chunks.push(data);
  if(kind==='tRNS')transparent=data.indexOf(0);
  i+=size+12;
 }
 assert.notEqual(transparent,-1);
 const rows=inflateSync(Buffer.concat(chunks));
 assert.equal(rows.length,(w+1)*h);
 for(let y=0;y<h;y++)assert.equal(rows[y*(w+1)],0);
 const solid=(x:number,y:number)=>rows[y*(w+1)+x+1]!==transparent;
 return {w,h,solid,mask:rows.map(c=>Number(c!==transparent))};
}

test('both depot sprite sets sit on the baseline with aligned steam stacks',()=>{
 for(const overhead of [false,true]){
  const shapes=new Set<string>();
  for(const [i,building] of yardSprites.entries()){
   const {w,h,solid,mask}=sprite(overhead?'town_'+building.model:'yard_building'+i);
   const edge=Array.from({length:w},(_,x)=>solid(x,h-1));
   assert.ok(edge.some(Boolean)&&!edge.every(Boolean));
   shapes.add(mask.toString('base64'));
   if(i===4)for(const side of [-1,1]){
    const pos=chimneyMouth(overhead,side);
    const x=Math.round(w*(.5+pos.x)),y=Math.round(h*(1-pos.y));
    assert.ok(solid(x,y)&&!solid(Math.floor(w/2),y));
   }
  }
  assert.equal(shapes.size,6);
 }
});

test('all three road vehicles retain their frame and transparent surroundings',()=>{
 const shapes=new Set<string>();
 for(const view of ['car','roof'])for(let i=0;i<3;i++){
  const {w,h,mask}=sprite('road_'+view+'_'+i);
  assert.deepEqual([w,h],[136,68]);
  shapes.add(mask.toString('base64'));
 }
 assert.equal(shapes.size,6);
});
