import {test} from 'node:test';
import assert from 'node:assert/strict';
import {bankWidth,boatPose,countryClearance,countryPlots,ricePlot,riverLine,shopSign,villageLot} from '../src/country-layout.ts';
import {solarAngle,townFacade,windowLight} from '../src/miniature-layout.ts';
import {refinedPath} from '../src/graphics-theme.ts';
import {RefinedShadows} from '../src/refined-shadows.ts';
import {TILE} from '../src/state.ts';
import type Phaser from 'phaser';

test('garden paths and roofs stay inside their plots for each station and lane count',()=>{
 for(const lanes of [1,2,3]){
  const upper=lanes===3?12:15;
  for(const {x,y,w,model} of countryPlots(lanes)){
   if([3,5].includes(model))continue;
   const {base,room}=villageLot(x,y,upper,TILE);
   const boundary=(y-countryClearance(x,y,upper))*TILE;
   assert.ok(base<y*TILE&&room>0);
   for(let level=1;level<=6;level++)for(let plot=0;plot<8;plot++){
    const lot=townFacade(level,plot,w*TILE,room);
    assert.ok(base-lot.height>=boundary);
    assert.ok(refinedPath('town_'+shopSign(lot.model,x,y,upper)));
   }
  }
 }
 assert.notEqual(shopSign(11,50,65,15),shopSign(15,80,65,15));
});

test('irrigated terraces and their fixed size shelter fit the narrowest road verge',()=>{
 for(const lanes of [1,2,3]){
  for(const {x,y,w,model} of countryPlots(lanes)){
   if(model!==1)continue;
   const room=countryClearance(x,y,lanes===3?12:15)*TILE;
   const plot=ricePlot(Math.min(w*TILE,room*448/332),room);
   assert.equal(plot.shed,42);
   assert.ok(plot.h<=room&&plot.h>=plot.shed);
   assert.ok(plot.w<=w*TILE);
   assert.ok(plot.inlet-plot.shed/2>0&&plot.inlet+8+plot.shed/2<plot.w);
  }
 }
 for(const name of ['rice','shoots','shelter','banana','reeds','hibiscus','cart','pier','canoe',
  'gazebo','stop','tank','containers','pickup','sleepers'])assert.ok(refinedPath('town_'+name),name);
});

test('the boat follows the channel at both turns and the river closes past the last turn',()=>{
 for(let t=0;t<=60000;t+=100){
  const {x,y}=boatPose(t);
  for(const u of [x-1,x,x+1]){
   const offset=(y-riverLine(u))*TILE;
   assert.ok(offset-16>-bankWidth(u,-1)&&offset+8<bankWidth(u,1));
  }
 }
 for(const side of [-1,1]){
  assert.equal(bankWidth(41,side),44);
  assert.equal(bankWidth(86,side),0);
  assert.ok(bankWidth(84,side)>bankWidth(85,side));
 }
});

test('night windows follow local time across midnight and change gradually',()=>{
 assert.equal(windowLight(1200,50,true),1);
 assert.equal(windowLight(1255,50,true),1/3);
 assert.equal(windowLight(1260,50,true),0);
 assert.equal(windowLight(1260,50,false),1);
 assert.equal(windowLight(1445,50,false),0);
 assert.equal(windowLight(1445,1,false),1);
 assert.equal(windowLight(1440+360,50,true),0);
});

test('retained shadows fade and hide without rebuilding static outlines',()=>{
 let draws=0,visible=false;
 const layer={
  setDepth(){return this;},setAlpha(){return this;},setVisible(on:boolean){visible=on;return this;},
  clear(){draws++;return this;},fillStyle(){return this;},fillEllipse(){},fillPoints(){},
 };
 const scene={add:{graphics:()=>layer}} as unknown as Phaser.Scene;
 const group={add(){}} as unknown as Phaser.GameObjects.Group;
 const shade=new RefinedShadows(scene,group,-.9);
 shade.add(40,80,50,true);shade.add(100,80,75);
 const sun=solarAngle(480);
 shade.update(sun);
 shade.update({...sun,strength:.4});
 assert.equal(draws,1);
 shade.update({...sun,strength:0});
 assert.equal(visible,false);
 shade.update(solarAngle(1020));
 assert.equal(visible,true);
 assert.equal(draws,2);
});
