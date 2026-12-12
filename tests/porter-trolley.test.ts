import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync,readFileSync} from 'node:fs';
import {porterUsesTrolley,staffTaskTexture} from '../src/staff-appearance.ts';
import {freshGame} from '../src/state.ts';

const lookup=(path:string)=>JSON.parse(readFileSync(new URL('../'+path,import.meta.url),'utf8'));
const manifest=lookup('src/assets.json');
const refs=lookup('src/actor-atlases.json');

test('logistics porters use complete four-direction trolley frames for both outfits',()=>{
 for(const appearance of [undefined,'luggage_officer'])for(const direction of ['north','south','east','west']){
  for(let i=0;i<4;i++){
   const key=staffTaskTexture('porter',appearance,'carry',direction,i,true,true);
   assert.match(key,/_trolley_/);
   const atlas=lookup('public/assets/Rail_U_RC9_3/actors/'+refs[key]+'.json');
   assert.equal(atlas.frames[key].sourceSize.w,32);
   assert.ok(existsSync(new URL('../public/'+manifest[key],import.meta.url)));
  }
  const staticKey=staffTaskTexture('porter',appearance,'carry',direction,3,false,true);
  assert.ok(staticKey.endsWith('_0'));
 }
 assert.equal(staffTaskTexture('porter',undefined,'walk','east',2,true,true),'employee_porter_walk_east_2');
 assert.equal(staffTaskTexture('cleaner',undefined,'carry','east',2,true,true),'employee_cleaner_carry_east_2');
});


test('trolley choice uses only a porter’s picked load, preserving hand carry for small batches',()=>{
 const {commerce}=freshGame();
 const pos={x:20,y:12};
 commerce.deliveries.push({id:1,shop:2,sku:'water',qty:4,pos,start:pos,path:[],routeVersion:'',carrier:3,picked:true});
 commerce.unloads=[{id:2,sku:'water',qty:4,source:pos,carrier:3,picked:false}];
 assert.equal(porterUsesTrolley(commerce,3),false);
 assert.equal(staffTaskTexture('porter',undefined,'carry','east',2,true,false),'employee_porter_carry_east_2');
 commerce.unloads[0].picked=true;
 assert.equal(porterUsesTrolley(commerce,3),true);
 assert.equal(porterUsesTrolley(commerce,4),false);
});
