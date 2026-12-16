import type Phaser from 'phaser';
import type {GraphicsTheme} from './graphics-theme';
import {depotStart,workshopRow,type DepotJob} from './depot';
import {yardBuildings,workshopLights} from './yard-layout';
import {TILE as T} from './state';

type Graphics=Phaser.GameObjects.Graphics;
const ink=0x222637,cream=0xffefc6,gold=0xffbc4a;
export class RefinedYard{
 private lights:Graphics;
 private windows:Phaser.GameObjects.Image[]=[];
 private lamps:Phaser.GameObjects.Image[]=[];
 private vapour:Graphics;
 private bench:Graphics;
 private buildings:ReturnType<typeof yardBuildings>;
 constructor(scene:Phaser.Scene,theme:GraphicsTheme,group:Phaser.GameObjects.Group,lanes:number){
  this.buildings=yardBuildings(lanes);
  const strip=scene.add.graphics().setDepth(-.86);
  this.lights=scene.add.graphics().setDepth(8994);
  this.vapour=scene.add.graphics().setDepth(-.81);
  this.bench=scene.add.graphics().setDepth(workshopRow*T+42);
  group.addMultiple([strip,this.lights,this.bench,this.vapour]);
  const glow=(x:number,y:number,w:number,h:number,cool=false)=>{
   const light=scene.add.image(x,y,cool?'fx_lamp_cool_small':'fx_lamp_warm_small')
    .setDepth(8993).setBlendMode('ADD').setDisplaySize(w,h);
   group.add(light);
   return light;
  };
  for(let i=0;i<5;i++)this.lamps.push(glow((depotStart+1.9)*T+69*i,workshopRow*T-24,122,110));
  const base=this.buildings[0].y*T;
  strip.fillStyle(0x867c62).fillRect(92*T,base-5,78*T,12);
  strip.fillStyle(0xe0c495).fillRect(92*T+1,base-4,78*T-2,10);
  for(let i=92;i<170;i++)strip.fillStyle(0xae916f).fillRect(i*T,base-4,1,10);
  for(const [index,b] of this.buildings.entries()){
   const x=b.x*T,w=b.size*T;
   // A narrow line of windbreak trees fits between the workshops.
   if(index){
    const tree=theme.key('tree'+index%3);
    const mid=(b.x+this.buildings[index-1].x)*T/2;
    group.add(scene.add.image(mid,base-4,tree).setScale(theme.scale(tree)).setOrigin(.5,1).setDepth(-.85));
   }
   // The two towers have a continuous band of glass on their top floor.
   if(b.model===1||b.model===5){
    this.windows.push(glow(x,base-w*(b.model===5?.71:.60),w*.9,w*.45,b.model===5));
   }else if(b.model!==0){
    const spread=b.model===4?.24:.28;
    for(const sign of [-1,1])this.windows.push(glow(x+sign*spread*w,base-w*.31,w*.50,w*.44));
   }
   strip.fillStyle(0x334338,.33).fillEllipse(x+3,base-6,w,20);
   strip.fillStyle(0xf3d59b).fillRect(x-w*.39,base-6,w*.78,8);
   const key=theme.key('yard_building'+b.model);
   group.add(scene.add.image(x,base,key).setOrigin(.5,1).setDisplaySize(w,w*375/384).setDepth(-.84));
   for(const sign of [-1,1]){
    const u=x+sign*w*.46;
    strip.fillStyle(ink).fillRect(u-2,base-13,5,14);
    strip.fillStyle(gold).fillRect(u-1,base-12,3,4);
   }
  }
 }
 update(job:DepotJob|undefined,elapsed:number,animate:boolean,night:number,roof:number){
  const lights=this.lights.clear();
  for(const light of this.windows)light.setAlpha(night*.9).setVisible(night>.05);
  for(const lamp of this.lamps)lamp.setAlpha(night*(1-roof)*(job?.remaining?1:.47)).setVisible(night>.05&&roof<1);
  const steam=this.vapour.clear();
  if(animate){
   const boiler=this.buildings.find(b=>b.model===4)!;
   const w=boiler.size*T;
   for(const sign of [-1,1])for(let i=0;i<4;i++){
    const t=((elapsed+sign*280+800+i*520)%2080)/2080;
    const x=boiler.x*T+sign*w*.16+t*t*w*.13,y=boiler.y*T-w*(.89+t*.17);
    steam.fillStyle(0xf6eee1,(1-t)*.53).fillCircle(x,y,w*(.022+t*.046));
   }
  }
  const bench=this.bench.clear().setAlpha(1-roof);
  if(night>.05)for(const b of this.buildings){
   const x=b.x*T,y=b.y*T,w=b.size*T;
   for(const sign of [-1,1]){
    const u=x+sign*w*.46;
    lights.fillStyle(0xffb439,.12*night).fillCircle(u,y-10,12);
    lights.fillStyle(cream,.83*night).fillRect(u-1,y-12,3,4);
   }
  }
  const work=workshopLights(job,elapsed,animate);
  if(!work)return;
  const x=(depotStart+11)*T,y=(workshopRow-3)*T;
  // Ten lamps above the workshop door show the actual assembly progress.
  const board=roof>.5?lights:bench;
  board.fillStyle(ink).fillRect(x-32,y,64,10);
  for(let i=0;i<10;i++)board.fillStyle(i<work.segments?0x78efd6:0x515669).fillRect(x-29+i*6,y+2,4,6);
  if(!work.assembling||roof>=1)return;
  // Two travelling hoists. Keep cables and hooks inside the open bay.
  for(const sign of [-1,1]){
   const a=2*Math.PI*work.phase;
   const u=Math.round(x+sign*91+32*Math.sin(a)),v=y+26+Math.round(6*Math.cos(a));
   bench.fillStyle(ink).fillRect(u-10,y,20,9).fillRect(u-3,y+9,2,v-y-9).fillRect(u+2,y+9,2,v-y-9);
   bench.fillStyle(gold).fillRect(u-8,y+1,16,6).fillRect(u-4,v,9,5);
   bench.fillStyle(ink).fillRect(u-2,v+5,2,5).fillRect(u-1,v+9,5,2).fillRect(u+3,v+7,2,3);
   bench.fillStyle(cream).fillRect(u-7,y+2,5,2);
  }
 }
}
