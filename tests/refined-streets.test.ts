import test from 'node:test';
import assert from 'node:assert/strict';
import {buildShop} from '../scripts/refined-streets.mjs';
import manifest from '../src/refined-assets.json' with {type:'json'};

// Exercise the offline artist without invoking ImageMagick. A flat, opaque
// shop interior makes a missing / misaligned shutter unambiguous.
function tile(w:number,h:number){
 const pixels=Buffer.alloc(w*h*4);
 function box(x:number,y:number,width:number,height:number,rgb:number){
  for(let j=y;j<y+height;j++)for(let i=x;i<x+width;i++)
   pixels.writeUInt32BE(rgb*256+255,(j*w+i)*4);
 }
 return {w,h,pixels,box};
}

test('every shop and expansion keeps its canopy and counter when the shutter closes',()=>{
 const art=Object.assign({},...Object.values(manifest));
 const signs=new Set<string>();
 for(const kind of ['market','cafe','restaurant','news','bakery','souvenir','flower']){
  const {w,h}=art['theme1_'+kind];
  const goods=tile(w,h);
  goods.box(0,0,w,h,0x244888);
  const sprites:Record<string,ReturnType<typeof tile>>={};
  buildShop(tile,kind,goods,(name:string,a:ReturnType<typeof tile>)=>sprites[name]=a);
  assert.equal(Object.keys(sprites).length,8);
  for(const key of [kind,...['left','middle','right'].map(side=>'module_'+kind+'_'+side)]){
   const open=sprites[key],closed=sprites[key+'_closed'];
   const stride=open.w*4;
   assert.equal(open.w,art['theme1_'+key].w);
   assert.equal(open.h,128);
   assert.deepEqual(open.pixels.subarray(0,44*stride),closed.pixels.subarray(0,44*stride));
   assert.deepEqual(open.pixels.subarray(90*stride),closed.pixels.subarray(90*stride));
   const middle=64*stride+open.w*2;
   assert.equal(open.pixels.readUInt32BE(middle),0x244888ff);
   assert.notEqual(closed.pixels.readUInt32BE(middle),0x244888ff);
   if(key===kind){
    let sign='';
    for(let y=8;y<40;y++)sign+=open.pixels.toString('hex',stride*y+w*2-64,stride*y+w*2+64);
    signs.add(sign);
   }
  }
 }
 assert.equal(signs.size,7);
});
