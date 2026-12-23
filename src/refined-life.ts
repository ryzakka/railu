import {activeEvent} from './season';
import {visibleTrips} from './through-traffic';
import type Phaser from 'phaser';
import type {GraphicsTheme} from './graphics-theme';
import {TILE,WIDTH,HEIGHT,catalog,type State} from './state';
import {coachPanes,occupiedPanes,vergePlan} from './station-life';
import {occurrenceKey} from './departure-report';
import {carIndex,doorFrame} from './train-motion';
import {windowColumns} from './scene-detail';
import {movement,platformStart} from './railway';
import {preferences} from './experience';
import {isShop} from './commercial';

type Image=Phaser.GameObjects.Image;
type Draw=(id:string,key:string,x:number,y:number,depth:number,alpha:number,w:number,h:number)=>Image;
const W=WIDTH*TILE,H=HEIGHT*TILE;
const gold=0xffbd63,milk=0xffefbd;

// All pooled light sprites are owned by WorldVisuals. These drawing layers
// carry no input handlers or state used by the simulation.
export class RefinedLife {
 private lights:Phaser.GameObjects.Graphics;
 private street:Phaser.GameObjects.Graphics;
 private glass:Phaser.GameObjects.Graphics;
 private lastRow=-1;
 private patches:ReturnType<typeof vergePlan>=[];
 private reducedMotion=matchMedia('(prefers-reduced-motion: reduce)');
 constructor(scene:Phaser.Scene,private theme:GraphicsTheme,private draw:Draw){
  this.lights=scene.add.graphics().setDepth(8996);
  this.street=scene.add.graphics().setDepth(126);
  this.glass=scene.add.graphics().setDepth(8989);
 }
 private glow(id:string,x:number,y:number,w:number,h:number,tint:number,alpha:number){
  if(alpha<.01)return;
  this.draw('halo:'+id,this.theme.key('life_glow'),x,y,8995,alpha,w,h).setTint(tint).setBlendMode(1);
 }
 update(s:State,elapsed:number,darkness:number,open:ReadonlySet<number>,roof:number,original:boolean,gable:boolean,
        trains:Map<number,Image[]>,cars:Image[],walkers:Phaser.GameObjects.Sprite[]){
  this.lights.clear();this.street.clear();this.glass.clear();
  if(!this.theme.active('verge'))return;
  const motion=preferences.motion&&!this.reducedMotion.matches;
  const time=motion?elapsed:0,night=preferences.weather?darkness:0;
  const rain=preferences.weather&&s.progress.weather==='rain';
  this.gardens(s,time,night,motion);
  const event=activeEvent(s.progress,s.minute);
  if(event?.extra){
   const festival=event.day%14===13;
   const g=this.street;
   for(let i=-6;i<=6;i++){
    const x=(40.5+i*.65)*TILE,y=8*TILE-9-i*i*.29;
    const col=i%2?0xf06342:festival?0xffc450:0x30a8ae;
    g.lineStyle(1,0x423442).lineBetween(x-10,y-.3*i,x+11,y-.3*i);
    if(festival){
     g.fillStyle(col).fillRoundedRect(x-5,y,10,12,4);
     g.fillStyle(milk).fillRect(x-2,y+2,3,8);
     this.glow('lantern'+i,x,y+6,35,35,gold,.65*night);
    }else g.fillStyle(col).fillTriangle(x-5,y,x+5,y,x+Math.sin(time*.005+i)*3,y+9);
   }
  }
  this.streetLife(cars,walkers,night,rain);
  this.compartments(s,trains,night,time,motion);
  if(night>.04)this.concourse(s,open,night,roof,original,gable);
 }
 private gardens(s:State,time:number,night:number,motion:boolean){
  const row=Math.max(...s.rail.lanes.map(l=>l.row));
  if(row!==this.lastRow){
   this.lastRow=row;
   this.patches=vergePlan(row,W,H,TILE);
  }
  const calm=!preferences.weather||s.progress.weather==='clear';
  for(const [i,a] of this.patches.entries()){
   const key=this.theme.key('life_garden'+a.kind);
   this.draw('root'+i,'fx_shadow_plant',a.x,a.y-1,-1.6,.74,a.w,Math.min(10,a.h*.35));
   this.draw('hedge'+i,key,a.x,a.y-a.h/2,-1.5+a.y/10000,1,a.w,a.h).setFlipX(i%3===2);
   if(!calm||!motion||row>=35||i%2===1)continue;
   const x=a.x+Math.cos(time*.00066+i*3)*19;
   const y=a.y-a.h+3+Math.sin(time*.0011+i)*6;
   if(night>.52){
    const pulse=(.62+.38*Math.sin(time*.003+i))*(night-.52)*2;
    this.glow('fly'+i,x,y,20,20,0xdfff64,.64*pulse);
    this.lights.fillStyle(0xfff8a2,pulse).fillRect(x,y,2,2);
   }else{
    const w=1+Math.round(Math.abs(Math.sin(time*.016+i))*2);
    this.street.fillStyle(i%4===0?0xffe299:0xf9ecff).fillRect(x-w,y,w,3).fillRect(x+1,y,w,3);
    this.street.fillStyle(0x412839).fillRect(x,y+1,1,3);
   }
  }
  if(!calm||row>=35)return;
  const arrival=s.rail.trips.find(t=>t.phase==='entering');
  const lift=motion&&arrival?Math.min(1,(s.minute-arrival.since+1)/movement):0;
  const y=(row+2)*TILE+24;
  if(night<.5)for(let i=0;i<5;i++){
   const u=(44+i*.6)*TILE+lift*110,v=y-5+i%3*4-lift*(55+i*12);
   this.street.fillStyle(0x332e45,.25*(1-lift)).fillEllipse(u,y+4,9,3);
   this.street.fillStyle(0x424059).fillEllipse(u,v,9,5).fillCircle(u+4,v-3,2);
   const wing=lift?Math.sin(time*.023+i)*7:-2;
   this.street.fillStyle(0xbeb6bc).fillTriangle(u-4,v,u-6,v+wing,u+2,v);
   this.street.fillStyle(gold).fillRect(u+6,v-3,2,1);
  }
  const x=40.5*TILE+Math.sin(time*.00034)*64;
  const frame=[0,1,2,3,4,5,0,0,0,0,0,0][Math.floor(time/180)%12];
  this.draw('catShadow','fx_shadow_plant',x,y,-1.4,.8,27,7);
  this.draw('cat',this.theme.key('life_cat'+frame),x,y-10,-1.3,1,28,20).setFlipX(Math.cos(time*.00034)<0);
 }
 private streetLife(cars:Image[],walkers:Phaser.GameObjects.Sprite[],night:number,rain:boolean){
  if(night>.12||rain)for(const [i,car] of cars.entries()){
   if(!car.visible)continue;
   const dir=car.flipX?-1:1,x=car.x+dir*15,y=car.y-5;
   if(rain&&preferences.motion&&!this.reducedMotion.matches){
    for(const offset of [-9,9]){
     const wheel=car.x+offset;
     this.street.fillStyle(0xc2e2f2,.55).fillTriangle(wheel,y+6,wheel-dir*10,y+3,wheel-dir*4,y+8);
    }
   }
   if(night<=.12)continue;
   this.glow('car'+i,x+dir*11,y+1,52,16,milk,.5*night);
   this.lights.fillStyle(milk,night).fillRect(x-1,y,3,2);
   this.lights.fillStyle(0xff5032,night).fillRect(x-dir*30-1,y,3,2);
   if(rain)for(let j=0;j<3;j++)this.lights.fillStyle(gold,(.45-j*.12)*night).fillRect(x+j,y+6+j*2,6-j,1);
  }
  if(!rain)return;
  for(const [i,walker] of walkers.entries()){
   if(!walker.visible)continue;
   const x=walker.x,y=walker.y-22,cloth=[0xfbbb4d,0xf0675b,0x55b4c9,0x9188d4][i];
   const g=this.street;
   g.fillStyle(0x272840).fillRect(x+5,y-1,1,15).fillRect(x-1,y-8,2,3);
   for(let j=0;j<7;j++){
    const w=5+Math.round(8*Math.sin(j*.22));
    g.fillStyle(0x272840).fillRect(x-w-1,y-6+j,w*2+2,2);
    g.fillStyle(cloth).fillRect(x-w,y-6+j,w*2,1);
    g.fillStyle(milk,.85).fillRect(x-w+2,y-6+j,2,1);
   }
  }
 }
 private concourse(s:State,open:ReadonlySet<number>,night:number,roof:number,original:boolean,gable:boolean){
  const indoor=night*(1-roof),accent=s.progress.level>=5?0x91deff:gold;
  const g=this.lights;
  if(original){
   for(const col of windowColumns){
    const x=(col+2.5)*TILE;
    this.glow('floor'+col,x+4,10*TILE,95,105,accent,.25*indoor);
    for(const offset of [-5,1]){
     g.fillStyle(milk,.78*indoor).fillRect(x+offset,9*TILE-24,4,7);
     g.fillStyle(gold,.63*indoor).fillRect(x+offset,9*TILE-15,4,8);
    }
   }
   for(const y of [9,21])this.glow('entry'+y,41*TILE,y*TILE,114,97,gold,.48*indoor);
  }
  if(gable&&roof>.01&&this.theme.active(s.progress.level===1?'hall':'level'+s.progress.level)){
   this.glow('clock',41*TILE,21*TILE-25,115,115,gold,.52*roof*night);
   for(const dx of [-74,74])this.glow('gable'+dx,41*TILE+dx,21*TILE-24,66,56,milk,.42*roof*night);
  }
  // A closed counter has no display lighting. The aisle lighting remains on.
  if(indoor>.01){
   for(const x of [26,36,46,56])this.glow('aisle'+x,x*TILE,16*TILE,206,158,milk,.115*indoor);
   for(const item of s.items){
    const k=item.kind,dim=catalog[k];
    const x=(item.x+dim.w/2)*TILE,y=(item.y+dim.h)*TILE;
    if(k==='lamp'){
     this.glow('standing'+item.id,x,y,122,76,accent,.34*indoor);
    }else if(k==='ticket'||k==='infoDesk'||k==='ticketMachine'||open.has(item.id)){
     this.glow('store'+item.id,x,y-5,dim.w*24+40,64,isShop(k)?gold:accent,.49*indoor);
     g.fillStyle(milk,.73*indoor).fillRect(x-dim.w*5,y-9,dim.w*10,1);
    }
   }
  }
  for(const lane of s.rail.lanes){
   if(!lane.platform)continue;
   const start=platformStart(lane);
   for(let j=2;j<lane.platform-1;j+=5){
    const x=(start+j+.5)*TILE,y=(lane.row-.65)*TILE;
    this.glow('edge'+lane.id+'-'+j,x,y-8,110,47,accent,night*.24);
    g.fillStyle(milk,night*.92).fillRect(x-3,y,6,1.5);
   }
  }
 }
 private compartments(s:State,trains:Map<number,Image[]>,night:number,time:number,motion:boolean){
  const minute=s.minute%1440;
  const warm=preferences.weather&&s.progress.weather==='clear'
   ?Math.max(0,1-Math.min(Math.abs(minute-370),Math.abs(minute-1070))/110):0;
  for(const trip of visibleTrips(s.rail)){
   const parts=trains.get(trip.id);
   if(!parts)continue;
   const {cars,direction,id}=trip.service;
   const count=s.passengers.tripBoarded[occurrenceKey(id,trip.scheduled)]??0;
   const open=doorFrame(trip,s.minute);

   if(trip.phase==='stopped'&&!trip.service.pass){
    const left=Math.max(trip.since+trip.service.dwell,trip.meeting?.until??0)-s.minute;
    const cab=parts[direction==='east'?parts.length-1:0];
    if(cab&&left<=7&&left>0){
     const sign=direction==='east'?1:-1;
     const x=cab.x+sign*cab.displayWidth*.32,y=cab.y-14;
     this.glass.fillStyle(0x202737).fillRect(x-4,y-4,8,9);
     this.lights.fillStyle(left<=1?0x74fa94:0xffce57,.98).fillCircle(x,y,2.6);
     if(left<=1&&motion)this.lights.fillStyle(0xfffbbb,.25).fillCircle(x,y,6+Math.sin(time*.012));
    }
    if(trip.meeting&&left>0){
     const tail=parts[direction==='east'?0:parts.length-1];
     this.glass.fillStyle(0x352a32).fillRect(tail.x-8,tail.y-8,16,6);
     for(const d of [-4,4])this.lights.fillStyle(0xff9743,motion?.6+.35*Math.sin(time*.006):1).fillCircle(tail.x+d,tail.y-5,2);
    }
   }
   const load=trip.coachLoad;
   const occupied=load&&load.reduce((n,v)=>n+v,0)===count?
    cars.map((c,i)=>occupiedPanes([c],load[i])[0]):occupiedPanes(cars,count);
   for(const [i,part] of parts.entries()){
    if(!part.texture.key.startsWith('refined:')||part.x<-part.displayWidth||part.x>W+part.displayWidth)continue;
    const index=carIndex(i,cars.length,direction==='east');
    const sign=direction==='east'?1:-1;
    if(motion&&trip.phase==='entering'&&trip.since+movement-s.minute<3){
     const drift=(time%720)/720;
     for(const u of [-.33,.33])this.glass.fillStyle(0xe1c29d,.36*(1-drift))
      .fillCircle(part.x+part.displayWidth*u-sign*drift*17,part.y-4-drift*6,2+drift*6);
    }
    if(index<0||index>=cars.length){
     if(motion&&trip.phase!=='stopped'&&trip.service.locoModel?.includes('diesel')){
      for(let j=0;j<4;j++){
       const u=((time+j*425)%1700)/1700;
       this.glass.fillStyle(0x696a75,.33*(1-u)).fillCircle(part.x-sign*u*49,part.y-part.displayHeight+5-u*17,3+u*8);
      }
     }
     continue;
    }
    if(index===cars.length-1){
     const tail=part.x-sign*(part.displayWidth/2-4);
     this.lights.fillStyle(0xff6851,.9).fillCircle(tail,part.y-11,2);
    }
    const windows=coachPanes(cars[index]);
    const left=part.x-part.displayWidth/2,top=part.y-part.displayHeight;
    for(const [n,pane] of windows.entries()){
     const x=left+pane.x,y=top+pane.y,w=pane.w,h=pane.h;
     // Platform lights and sky catch the leading edge of each moving pane.
     const glint=.5+.5*Math.cos(x*.037+time*.00048);
     if(preferences.weather&&night<.7){
      this.glass.fillStyle(warm>.3?0xffd389:0xbdeeff,(.1+.28*glint)*(1-night))
       .fillTriangle(x+.5,y+.5,x+w*.73,y+.5,x+.5,y+h*.54);
      if(warm>0)this.glass.fillStyle(0xff9e50,warm*.31).fillRect(x,y,w,h);
     }
     if(night>.04){
      const light=night*(.73+.08*Math.cos(n*13+i));
      this.lights.fillStyle(0xffb752,light).fillRect(x,y,w,h);
      this.lights.fillStyle(0xffefb4,light).fillRect(x,y,w,1.6);
     }
     // Fill alternate windows first, keeping the same occupants when boarding.
     const order=n%2===0?n/2:Math.ceil(windows.length/2)+(n-1)/2;
     if(order>=occupied[index])continue;
     const u=x+w*(n%2?.42:.58),v=y+h;
     const g=night>.04?this.lights:this.glass;
     g.fillStyle(0x24263d,.85).fillCircle(u,v-3.7,1.65).fillRect(u-2.6,v-2.3,5.2,2.3);
     if(motion&&trip.phase==='leaving'&&n%4===0&&w>=9&&h>=7){
      const reach=2.8+.75*Math.sin(time*.013+i);
      g.lineStyle(1,0x24263d,.92).lineBetween(u+1,v-1,u+reach,v-5);
      g.fillCircle(u+reach,v-5,.85);
     }
    }
    if(open&&windows.length){
     for(const u of [13.75,178.25]){
      this.lights.fillStyle(0xffd571,.2*open).fillRect(left+u-3,top+38,6,1);
     }
    }
   }
  }
 }
}
