import type Phaser from 'phaser';
import {TILE} from './state.ts';
import {wallFixtures} from './scene-detail.ts';

export const hallPalette={top:0xffe6bd,front:0x296355,edge:0x24343b,highlight:0xe4b566,trim:0xb98146};

// Every edited or purchased section has its own bounds, including one-tile roofs.
export function refinedRoof(g:Phaser.GameObjects.Graphics,x:number,y:number,w:number,h:number,main:boolean){
 const {edge,highlight,top}=hallPalette;
 const box=(x:number,y:number,w:number,h:number,color:number)=>g.fillStyle(color).fillRect(x,y,w,h);
 if(main){y-=22;h+=22;}
 const ridge=y+Math.floor(h*.43);
 g.fillStyle(0x182534,.3).fillRect(x+4,y+7,w,h);
 box(x,y,w,h,edge);
 box(x+2,y+2,w-4,ridge-y,0x396f5a);
 box(x+2,ridge,w-4,y+h-ridge-4,0x1e503e);
 for(let v=y+11;v<y+h-10;v+=18){
  g.fillStyle(0x102b2a,.18).fillRect(x+2,v,w-4,1);
  g.fillStyle(0x99bf8a,.15).fillRect(x+2,v+1,w-4,1);
 }
 for(let u=x+6;u<x+w-6;u+=12){
  box(u,y+2,3,h-7,0x193e37);
  g.fillStyle(0x0b2731,.18).fillRect(u+3,y+2,2,h-11);
  box(u,y+2,1,ridge-y,0x9fb687);
  box(u,ridge,1,y+h-ridge-5,0x618963);
 }
 box(x+2,y+2,w-4,2,0xa4b580);
 box(x,ridge-3,w,7,edge);
 box(x+1,ridge-2,w-2,4,0x558e67);
 box(x+1,ridge-2,w-2,1,0xbacf93);
 box(x+1,y+h-8,w-2,6,0x855330);
 box(x+1,y+h-8,w-2,2,top);
 box(x+1,y+h-6,w-2,2,highlight);
 for(const u of [x,x+w-6])for(const v of [y,ridge-4,y+h-9]){
  box(u,v,6,8,edge);box(u+1,v+1,4,6,highlight);box(u+1,v+1,4,2,top);
 }
 if(!main)return;
 // Recessed glass panels on both wings, leaving room for the clock.
 for(const u of [x+54,x+175,x+w-271,x+w-150]){
  const v=ridge+29;
  box(u+3,v+5,96,40,0x15382f);
  box(u,v,96,40,edge);box(u+2,v+2,92,36,0x9e805a);
  box(u+2,v+2,92,2,top);box(u+2,v+36,92,2,highlight);box(u+4,v+4,88,32,edge);
  for(let p=u+6;p+15<=u+92;p+=17){
   box(p,v+6,15,28,0x588e9f);box(p,v+6,15,9,0x77afb7);
   box(p,v+6,15,2,0xb7d6c6);box(p,v+26,15,8,0x466c80);
   for(let d=0;d<7;d++)g.fillStyle(0xc4f0ec,.38).fillRect(p+d,v+15-d,4,1);
   box(p,v+19,15,2,edge);
  }
 }
}

export function clockHands(minute:number){
 const t=Math.floor(minute);
 return {hour:2*Math.PI*(t%720)/720,minute:2*Math.PI*(t%60)/60};
}

function hands(g:Phaser.GameObjects.Graphics,x:number,y:number,r:number,minute:number){
 const time=clockHands(minute);
 for(const [angle,length,width] of [[time.hour,.52,.14],[time.minute,.76,.09]]){
  g.lineStyle(Math.max(1,r*width),0x302430).lineBetween(x,y,x+Math.sin(angle)*r*length,y-Math.cos(angle)*r*length);
 }
 g.fillStyle(0x362336).fillCircle(x,y,r*.14);
 g.fillStyle(0xffcb4d).fillCircle(x,y,r*.08);
}

// Both wall clocks and the gable use the simulation's existing time source.
export class StationClocks {
 private wall:Phaser.GameObjects.Graphics;
 private roof:Phaser.GameObjects.Container;
 private dial:Phaser.GameObjects.Graphics;
 private lastMinute=-1;
 private initialized=false;

 constructor(scene:Phaser.Scene){
  this.wall=scene.add.graphics().setDepth(9*TILE+.8).setVisible(false);
  this.roof=scene.add.container(41*TILE,21*TILE+5).setDepth(1601).setVisible(false);
  this.dial=scene.add.graphics();
  this.roof.add(this.dial);
 }

 update(minute:number,wall:boolean,gableKey:string|undefined,opacity:number){
  this.wall.setVisible(wall);
  const showRoof=!!gableKey&&opacity>.005;
  this.roof.setVisible(showRoof).setAlpha(opacity);
  if(!wall&&!showRoof)return;
  if(gableKey&&showRoof&&!this.initialized){
   this.roof.addAt(this.roof.scene.add.image(0,0,gableKey).setOrigin(.5,1).setScale(.25),0);
   this.initialized=true;
  }
  if(Math.floor(minute)===this.lastMinute)return;
  this.lastMinute=Math.floor(minute);
  this.wall.clear();
  for(const f of wallFixtures)if(f.key==='wallClock')hands(this.wall,(f.x+.5)*TILE,9*TILE-12,5.5,minute);
  this.dial.clear();
  hands(this.dial,0,-30,19.75,minute);
 }
}
