import {RefinedShadows,type Sun} from './refined-shadows';
import type Phaser from 'phaser';
import type {GraphicsTheme} from './graphics-theme';
import {depotStart,workshopRow,type DepotJob} from './depot';
import {yardBuildings,workshopLights,yardSprites,chimneyMouth} from './yard-layout';
import {TILE as T} from './state';

type Graphics=Phaser.GameObjects.Graphics;
const ink=0x222637,cream=0xffefc6,gold=0xffbc4a;
export class RefinedYard{
 private lights:Graphics;
 private mechanic:Phaser.GameObjects.Sprite;
 private shadows:RefinedShadows;
 private theme:GraphicsTheme;
 private windows:Phaser.GameObjects.Image[]=[];
 private lamps:Phaser.GameObjects.Image[]=[];
 private vapour:Graphics;
 private bench:Graphics;
 private buildings:ReturnType<typeof yardBuildings>;
 constructor(scene:Phaser.Scene,theme:GraphicsTheme,group:Phaser.GameObjects.Group,lanes:number){
  this.theme=theme;
  this.shadows=new RefinedShadows(scene,group,-.865);
  this.buildings=yardBuildings(lanes);
  this.mechanic=scene.add.sprite((depotStart+15)*T,workshopRow*T+40,'employee_workshop','employee_workshop_work_west_0')
   .setOrigin(.5,1).setDepth(workshopRow*T+43).setVisible(false);
  group.add(this.mechanic);
  const strip=scene.add.graphics().setDepth(-.86);
  // Cable drums, stacked sleepers, and ribbed tool chests along the apron.
  const stores=scene.add.graphics().setDepth(-.80);
  group.add(stores);
  const y=(workshopRow-2)*T;
  if(theme.active('town')){
   // Leave a service lane between the loading bays and the workshop track.
   for(const [offset,name,w] of [
    [28,'sleepers',57],[32,'sleepers',50],[39,'pickup',47],
    [47,'tank',76],[57,'containers',66],[62,'containers',62]
   ] as const){
    const x=(depotStart+offset)*T;
    this.shadows.add(x,y,w);
    stores.fillStyle(0x594f51,.36).fillRect(x-w/2-4,y-20,w+8,28);
    stores.fillStyle(0x30283a,.3).fillEllipse(x+4,y-2,w+7,15);
    stores.fillStyle(ink).fillRect(x-w/2,y+3,w,5);
    for(let i=3;i<w-4;i+=9){
     for(let j=0;j<5;j++)stores.fillStyle(gold).fillRect(x-w/2+i-j+2,y+3+j,4,1);
    }
    group.add(scene.add.image(x,y,theme.key('town_'+name)).setOrigin(.5,1)
     .setDisplaySize(w,w).setDepth(-.78));
   }
  }else for(let i=0;i<5;i++){
   const x=(depotStart+[26,33,42,51,59][i])*T;
   if(i===2){
    for(let j=0;j<3;j++){
     const u=x+22*j;
     stores.fillStyle(ink).fillRect(u,y-21,17,27);
     stores.fillStyle(j===1?0x33717a:0x984733).fillRect(u+1,y-20,15,25);
     for(const v of [0,6,18])stores.fillStyle(0xe4c8a1).fillRect(u+1,y-20+v,15,2);
     stores.fillStyle(cream,.45).fillRect(u+3,y-19,3,22);
    }
    continue;
   }
   const stack=[4,2,0,3,5][i];
   for(let j=0;j<stack;j++){
    stores.fillStyle(ink).fillRect(x,y-j*5,43,6);
    stores.fillStyle(j%2?0x99664a:0xba8b59).fillRect(x+1,y+1-j*5,41,4);
    stores.fillStyle(cream,.6).fillRect(x+2,y+1-j*5,40,1);
   }
   for(const dx of [5,34])stores.fillStyle(ink).fillRect(x+dx,y-(stack-1)*5,3,stack*5+1);
   if(i===4)continue;
   stores.fillStyle(ink).fillRect(x+49,y-12,21,18);
   stores.fillStyle(0xb54933).fillRect(x+50,y-10,19,15);
   for(let j=0;j<3;j++)stores.fillStyle(cream).fillRect(x+55,y-8+4*j,9,1);
   if(i===1)continue;
   for(const [r,c] of [[13,ink],[11,0xc9985a],[9,0x9b6638],[6,0xebbc76],[3,ink]])
    stores.fillStyle(c).fillCircle(x+86,y-6,r);
  }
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
  const overhead=theme.active('town');
  for(const [index,b] of this.buildings.entries()){
   const x=b.x*T,w=b.size*T;
   this.shadows.add(x,base,w);
   // A narrow line of windbreak trees fits between the workshops.
   if(index){
    const tree=theme.key('tree'+index%3);
    const mid=(b.x+this.buildings[index-1].x)*T/2;
    group.add(scene.add.image(mid,base-4,tree).setScale(theme.scale(tree)).setOrigin(.5,1).setDepth(-.85));
   }
   const sprite=yardSprites[b.model];
   const lightY=base-w*sprite.light;
   // The two towers have a continuous band of glass on their top floor.
   if(b.model===1||b.model===5){
    this.windows.push(glow(x,lightY,w*.9,overhead?w*.26:w*.45,b.model===5));
   }else if(b.model!==0){
    const spread=b.model===4 ? (overhead ? .30 : .24) : .28;
    for(const sign of [-1,1])this.windows.push(glow(x+sign*spread*w,lightY,w*.50,overhead?w*.23:w*.44));
   }
   strip.fillStyle(0x334338,.33).fillEllipse(x+3,base-6,w,20);
   strip.fillStyle(0xf3d59b).fillRect(x-w*.39,base-6,w*.78,8);
   const key=theme.key(overhead?'town_'+sprite.model:'yard_building'+b.model);
   group.add(scene.add.image(x,base,key).setOrigin(.5,1).setDisplaySize(w,overhead?w:w*375/384).setDepth(-.84));
   for(const sign of [-1,1]){
    const u=x+sign*w*.46;
    strip.fillStyle(ink).fillRect(u-2,base-13,5,14);
    strip.fillStyle(gold).fillRect(u-1,base-12,3,4);
   }
  }
 }
 update(job:DepotJob|undefined,elapsed:number,animate:boolean,night:number,roof:number,sun:Sun){
  this.shadows.update(sun);
  const lights=this.lights.clear();
  for(const light of this.windows)light.setAlpha(night*.9).setVisible(night>.05);
  for(const lamp of this.lamps)lamp.setAlpha(night*(1-roof)*(job?.remaining?1:.47)).setVisible(night>.05&&roof<1);
  const steam=this.vapour.clear();
  if(animate){
   const boiler=this.buildings.find(b=>b.model===4)!;
   const w=boiler.size*T;
   const overhead=this.theme.active('town');
   for(const sign of [-1,1]){
    const chimney=chimneyMouth(overhead,sign);
    for(let i=0;i<4;i++){
     const t=((elapsed+sign*280+800+i*520)%2080)/2080;
     const x=boiler.x*T+w*(chimney.x+t*t*.13),y=boiler.y*T-w*(chimney.y+t*.17);
     steam.fillStyle(0xf6eee1,(1-t)*.53).fillCircle(x,y,w*(.022+t*.046));
    }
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
  const work=workshopLights(job?.coupling?undefined:job,elapsed,animate);
  this.mechanic.setVisible(!!work?.assembling&&roof<1).setAlpha(1-roof);
  if(!work)return;
  const x=(depotStart+11)*T,y=(workshopRow-3)*T;
  // Ten lamps above the workshop door show the actual assembly progress.
  const board=roof>.5?lights:bench;
  board.fillStyle(ink).fillRect(x-32,y,64,10);
  for(let i=0;i<10;i++)board.fillStyle(i<work.segments?0x78efd6:0x515669).fillRect(x-29+i*6,y+2,4,6);
  if(!work.assembling||roof>=1)return;
  const care=job?.care;
  const slot=care?job.ids.indexOf(care.unit):1;
  const center=(depotStart+(slot>0?8+(slot-.5)*12:4))*T;
  const reach=slot===0?45:70;
  const u=center+Math.sin(work.phase*2*Math.PI)*reach,v=workshopRow*T+40;
  this.mechanic.setPosition(u,v).setFlipX(Math.cos(work.phase*2*Math.PI)>0);
  const cart=u+18;
  bench.fillStyle(ink).fillRoundedRect(cart-2,v-14,21,13,2);
  bench.fillStyle(0xc64d35).fillRect(cart,v-12,17,9);
  for(const dy of [6,10])bench.fillStyle(cream).fillRect(cart+4,v-dy,8,1);
  for(const dx of [2,15])bench.fillStyle(ink).fillCircle(cart+dx,v,3);
  bench.fillStyle(gold).fillRect(cart+2,v-18,3,5);
  if(care&&care.kind!=='wash'){
   const t=job.remaining/job.total;
   bench.fillStyle(ink).fillRect(center-23,v+8,46,5);
   bench.fillStyle(0x80e8bf).fillRect(center-22,v+9,44*(1-t),3);
   bench.fillStyle(cream,.24).fillTriangle(u,v-6,u-18,v-30,u+14,v-30);
  }
  if(care){
   const fuel=care.refuel&&job.remaining<=4;
   if(fuel){
    bench.fillStyle(ink).fillRoundedRect(center+28,v-18,12,18,2);
    bench.fillStyle(gold).fillRect(center+30,v-16,8,11);
    bench.lineStyle(3,ink).lineBetween(center+32,v-10,center+18,v+2).lineBetween(center+18,v+2,center,v-21);
    bench.fillStyle(0x80e8bf).fillRect(center+31,v-6,6,-9*(1-job.remaining/4));
   }else if(job.remaining>job.total*.45||care.kind==='wash'){
    for(let j=0;j<18;j++){
     const f=(work.phase+j/18)%1;
     bench.fillStyle(j%2?0x8de8fa:cream,1-f*.8).fillCircle(u-4+Math.sin(j*76)*13*f,v-9-f*38,1+j%2);
    }
   }else bench.fillStyle(cream,.45).fillTriangle(u-3,v-14,u-28,v-5,u-31,v-18);
  }
  const key=this.theme.actor('employee_workshop');
  const frame=key.startsWith('refined:')?'employee_workshop_duty_west_'+(work.phase<.5?1:2)
   :'employee_workshop_work_west_0';
  if(this.mechanic.texture.key!==key||this.mechanic.frame.name!==frame)this.mechanic.setTexture(key,frame).setScale(key.startsWith('refined:')?.5:1);
  if(animate&&work.phase<.4&&!care)for(let j=0;j<9;j++){
   const t=(work.phase*3+j*.31)%1;
   bench.fillStyle(j%2?gold:cream,1-t).fillRect(this.mechanic.x-7-t*(8+j),
    this.mechanic.y-12-15*t+26*t*t+j%4,2,2);
  }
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
