import type Phaser from 'phaser';
import type {GraphicsTheme} from './graphics-theme';
import {drawRoad} from './terrain-art';
import {depotWidth} from './depot';
import {TILE as T} from './state';
import {boatPose,countryPlots,riverLine} from './country-layout';

type Graphics=Phaser.GameObjects.Graphics;
const ink=0x293b42,cream=0xffe7ae;
const rect=(g:Graphics,x:number,y:number,w:number,h:number,c:number,alpha=1)=>
 g.fillStyle(c,alpha).fillRect(Math.round(x),Math.round(y),w,h);

// This scenery lives on the same grass as the depot extension. Everything
// belongs to the depot group and is removed with it on a theme/layout change.
export class RefinedCountry{
 private live:Graphics;
 private river:Graphics;
 private lamps:Phaser.GameObjects.Image[]=[];
 private scene:Phaser.Scene;
 constructor(scene:Phaser.Scene,theme:GraphicsTheme,group:Phaser.GameObjects.Group,lanes:number){
  this.scene=scene;
  const banks=scene.add.graphics().setDepth(-.95);
  this.river=scene.add.graphics().setDepth(-.94);
  this.live=scene.add.graphics().setDepth(-.93);
  const bridge=scene.add.graphics().setDepth(-.91);
  group.addMultiple([banks,this.river,this.live,bridge]);
  drawRoad(banks,84*T,(depotWidth-84)*T);
  for(let i=0;i<20;i++){
   const key=theme.key('tree'+(i%3));
   const x=(86+5*i)*T;
   group.add(scene.add.image(x,3.4*T-i%4*3,key).setScale(theme.scale(key)).setOrigin(.5,1).setDepth(-.9));
  }
  // Connect both streets to the road through the gaps between the plots.
  const upper=lanes===3?12:15,lower=lanes===3?upper:23;
  for(const y of new Set([upper,lower])){
   rect(banks,84*T,y*T,(depotWidth-84)*T,13,0x997a5c);
   rect(banks,84*T,y*T+1,(depotWidth-84)*T,10,0xe2c495);
   for(let x=84;x<depotWidth;x++)rect(banks,x*T,y*T+1,1,10,0xb79e89);
  }
  const joinY=Math.max(20,lower)*T;
  rect(banks,84*T,upper*T,13,joinY-upper*T+12,0x997a5c);
  rect(banks,84*T+1,upper*T+1,11,joinY-upper*T+10,0xe2c495);
  rect(banks,84*T-1,20*T-2,10,13,0xe2c495);
  for(const x of [108,156]){
   const h=(lower-7)*T;
   rect(banks,x*T-7,7*T+6,14,h,0x997a5c);
   rect(banks,x*T-6,7*T+6,12,h,0xe2c495);
   for(let y=8;y<=lower;y++)rect(banks,x*T-6,y*T,12,1,0xb79e89);
  }
  for(const {model,x,y,w} of countryPlots(lanes)){
   const key=theme.key('country_'+model);
   const base=y*T,width=w*T;
   banks.fillStyle(0x354f3a,.28).fillEllipse(x*T+2,base-8,width*.84,14);
   const sprite=scene.add.image(x*T,base,key).setOrigin(.5,1).setDisplaySize(width,width*332/448).setDepth(-.89);
   if(model===3||model===5)sprite.setFlipX(x%3===0);
   group.add(sprite);
   if(model===0||model===2||model===4){
    const door=x*T-(model===4?width*13/112:0);
    const street=x>=84?(y>upper?lower:upper):y<38?37:65;
    rect(banks,door-10,base-1,20,street*T-base+2,0xe2c495);
    const light=scene.add.image(door,base-width*.19,'fx_lamp_warm_small')
     .setDepth(8993).setBlendMode('ADD').setDisplaySize(width*.82,width*.54);
    this.lamps.push(light);group.add(light);
   }
  }
  // The meandering river ends in a round reed-lined pool before the yard.
  const river=this.river,end=81*T;
  const bands=[[64,0x709848],[59,0xb2c965],[56,0xe4ba76],[51,0xa57850],
   [48,0x346769],[46,0x8edec5],[43,0x4eb5ac],[35,0x309fa6],[24,0x298a99]];
  for(const [radius,color] of bands){
   river.fillStyle(color).fillCircle(end,riverLine(81)*T,radius);
   for(let x=0;x<=end;x+=4){
    const y=riverLine(x/T)*T;
    rect(river,x,y-radius,4,2*radius,color);
   }
  }
  for(let x=4;x<end;x+=11){
   const y=riverLine(x/T)*T,sign=x%2?1:-1;
   rect(river,x,y+sign*(51+x%5),5,2,cream,.58);
   if(x%3===0){
    const u=y+sign*40;
    river.fillStyle(0x236859).fillEllipse(x,u,11,6);
    river.fillStyle(0x7ab853).fillEllipse(x,u-2,9,5);
    if(x%5<2)rect(river,x-2,u-4,4,3,0xffadc2);
   }
  }
  // Reed beds break up the regular shoreline. Leave both bridge landings clear.
  for(let i=0;i<38;i++){
   const x=15+i*33+Math.round(8*Math.sin(i*3));
   if(Math.abs(x-41*T)<48)continue;
   const y=riverLine(x/T)*T+(i%3===0?1:-1)*(53+i%7);
   for(let n=0;n<7;n++){
    const h=3+(n*7+i)%9,u=x+2*n,v=y+n%3;
    rect(river,u,v-1,4,2,0x476948);
    rect(river,u,v-h,2,h,n%2?0x548348:0x709848);
    rect(river,u,v-h,1,h-1,0xadc365);
    if(n%3===1)rect(river,u,v-h-2,2,3,0x975636);
   }
  }
  for(const [x,y,w] of [[85,43,6],[86,52,5],[75,56,6],[16,53,5],[32,52,6],[62,54,7]]){
   const key=theme.key('country_5');
   group.add(scene.add.image(x*T,y*T,key).setOrigin(.5,1).setDisplaySize(w*T,w*T*.74).setDepth(-.88));
  }
  // A narrow village footpath leads to a wooden footbridge.
  const cx=41*T,cy=Math.round(riverLine(41)*T);
  for(const [x,y,w,h] of [[0,65*T,89*T,19],[cx-12,cy+46,24,73*T-cy-46],[cx-12,37*T,24,cy-37*T-48],[10*T,37*T,62*T,15]]){
   rect(banks,x,y,w,h,0xb38c56);rect(banks,x+1,y+1,w-2,h-2,0xe3c48e);
  }
  for(let i=0;i<89;i++){
   for(const [left,right,y] of [[0,89,65],[10,72,37]]){
    if(i<left||i>=right||i===40||i===41)continue;
    rect(banks,i*T,y*T+1,1,14,0xac8d62,.65);
    if(i%5===0){
     rect(banks,i*T,y*T-7,5,8,ink);
     rect(banks,i*T+1,y*T-6,3,4,cream);
    }
   }
  }
  rect(bridge,cx-18,cy-57,42,122,ink,.4);
  for(let j=-60;j<60;j+=6){
   rect(bridge,cx-18,cy+j,36,6,0x603c32);
   rect(bridge,cx-17,cy+j,34,5,j%4?0xc9854c:0xb66d41);
   rect(bridge,cx-17,cy+j,34,1,cream);
  }
  for(const sign of [-1,1]){
   const x=cx+sign*17;
   rect(bridge,x-2,cy-65,5,125,ink);rect(bridge,x-1,cy-65,3,125,0xbd5433);
   for(let y=cy-65;y<=cy+55;y+=24){
    rect(bridge,x-4,y,9,10,ink);rect(bridge,x-3,y+1,7,6,0xf2a74b);
    rect(bridge,x-2,y+1,5,2,cream);
   }
  }
 }
 update(elapsed:number,animate:boolean,night:number){
  for(const lamp of this.lamps)lamp.setVisible(night>.05).setAlpha(.76*night);
  const g=this.live.clear();
  const view=this.scene.cameras.main.worldView;
  const visible=view.bottom>=43*T&&view.y<=55*T&&view.x<=86*T;
  this.river.setVisible(visible);
  if(!visible)return;
  const time=animate?elapsed:0;
  for(let i=0;i<108;i++){
   const x=((i*173+i*i*19)%1280+time*.012)%1280;
   if(x<view.x-14||x>view.right)continue;
   const y=riverLine(x/T)*T+((i*29+i*i*7)%71)-35;
   rect(g,x,y,5+i%9,1.5,0xc4ffea,.4+.26*Math.sin(time*.003+i));
  }
  const pose=boatPose(time);
  const x=pose.x*T,y=pose.y*T,dir=pose.east?1:-1;
  for(const s of [-1,1])for(let i=0;i<7;i++){
   rect(g,x-dir*(16+i*4),y+s*(4+i),4,1,0xd2ffee,(7-i)*.1);
  }
  g.fillStyle(ink,.42).fillEllipse(x,y+3,44,14);
  for(let i=0;i<5;i++)rect(g,x-21+i*2,y-5+i*2,42-i*4,3,i===0?cream:i===4?ink:0xab4c32);
  rect(g,x-11,y-9,22,12,ink);rect(g,x-9,y-8,18,9,0xbf804b);
  for(let i=-8;i<=8;i+=4)rect(g,x+i,y-10,2,11,cream);
  rect(g,x+dir*14-2,y-8,5,6,ink);rect(g,x+dir*14-4,y-10,9,4,0xf9bb54);
  rect(g,x+dir*14-2,y-12,5,2,cream);
 }
}
