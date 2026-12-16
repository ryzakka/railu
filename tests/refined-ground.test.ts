import test from 'node:test';
import assert from 'node:assert/strict';
import {buildGround} from '../scripts/refined-ground.mjs';
import {industrialBuilding} from '../scripts/refined-industrial.mjs';
import {roadVehicle} from '../scripts/refined-services.mjs';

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

test('all six depot silhouettes sit on the yard baseline and the steam stacks line up',()=>{
 const shapes=new Set<string>();
 for(let i=0;i<6;i++){
  const {w,h,pixels}=industrialBuilding(tile,i);
  assert.ok(pixels.subarray(-4*w).some((c:number)=>c));
  assert.ok(!pixels.subarray((h-1)*w).some((c:number)=>c));
  shapes.add(pixels.map((c:number)=>Number(!!c)).join(''));
  if(i===4)for(const side of [-1,1]){
   const x=Math.round(w*(.5+.16*side));
   assert.ok(pixels[40*w+x]);
  }
 }
 assert.equal(shapes.size,6);
 for(let i=0;i<3;i++){
  const car=roadVehicle(tile,i);
  assert.equal(car.w,136);
  assert.equal(car.h,68);
 }
});
