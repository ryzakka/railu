import type Phaser from 'phaser';
import {TILE} from './state.ts';
import {wallFixtures} from './scene-detail.ts';

const roofs=[
 [0x396f5a,0x1e503e,0x9fb687,0xe4b566],
 [0x516c89,0x2c435e,0x99b7ce,0xe4ae72],
 [0xac5140,0x783533,0xf0a570,0xf3bd59],
 [0x286c70,0x193f4c,0x84b8a8,0xf6be52],
 [0x4587a7,0x225471,0xb4e3ec,0xbde5ed],
 [0x515d94,0x282e57,0x8fb5f3,0x52e5df],
];
export function hallPalette(level:number){
 const [upper,front,rib,highlight]=roofs[level-1]??roofs[0];
 return {top:0xffe6bd,front,edge:0x24343b,highlight,upper,rib};
}

// Every edited or purchased section has its own bounds, including one-tile roofs.
export function refinedRoof(g:Phaser.GameObjects.Graphics,x:number,y:number,w:number,h:number,main:boolean,level=1){
 const {edge,highlight,top,upper,front,rib}=hallPalette(level);
 const box=(x:number,y:number,w:number,h:number,color:number)=>g.fillStyle(color).fillRect(x,y,w,h);
 if(main){y-=22;h+=22;}
 const ridge=y+Math.floor(h*.43);
 g.fillStyle(0x182534,.3).fillRect(x+4,y+7,w,h);
 box(x,y,w,h,edge);
 box(x+2,y+2,w-4,ridge-y,upper);
 box(x+2,ridge,w-4,y+h-ridge-4,front);
 for(let v=y+11;v<y+h-10;v+=18){
  g.fillStyle(0x102b2a,.18).fillRect(x+2,v,w-4,1);
  g.fillStyle(0x99bf8a,.15).fillRect(x+2,v+1,w-4,1);
 }
 for(let u=x+6;u<x+w-6;u+=12){
  box(u,y+2,3,h-7,edge);
  g.fillStyle(0x0b2731,.18).fillRect(u+3,y+2,2,h-11);
  box(u,y+2,1,ridge-y,rib);
  box(u,ridge,1,y+h-ridge-5,upper);
 }
 box(x+2,y+2,w-4,2,rib);
 box(x,ridge-3,w,7,edge);
 box(x+1,ridge-2,w-2,4,upper);
 box(x+1,ridge-2,w-2,1,rib);
 box(x+1,y+h-8,w-2,6,0x855330);
 box(x+1,y+h-8,w-2,2,top);
 box(x+1,y+h-6,w-2,2,highlight);
 for(const u of [x,x+w-6])for(const v of [y,ridge-4,y+h-9]){
  box(u,v,6,8,edge);box(u+1,v+1,4,6,highlight);box(u+1,v+1,4,2,top);
 }
 if(!main)return;
 // A raised lantern over the central hall. Leave the clock and both ranks
 // of clerestories clear, even at the largest terminal.
 const cx=x+w/2,base=ridge-12;
 if(w>=700&&h>=215){
  const glass=level>=5?0x60bfdd:0x508497;
  const half=level===4?40:level>=5?65:52;
  box(cx-half+4,base-37,half*2,44,0x23323b);
  box(cx-half,base-40,half*2,40,edge);
  box(cx-half+2,base-38,half*2-4,35,highlight);
  box(cx-half+4,base-34,half*2-8,29,front);
  const count=level===4?5:level>=5?9:7;
  const step=Math.floor((half*2-8)/count);
  for(let i=0;i<count;i++){
   const u=cx+(i-(count-1)/2)*step-5;
   box(u,base-30,10,23,edge);box(u+1,base-29,8,19,glass);
   box(u+1,base-29,8,3,0xb3e2df);box(u+1,base-20,8,2,upper);
   box(u+1,base-10,8,2,highlight);
  }
  box(cx-half-4,base-4,2*half+8,5,edge);
  box(cx-half-3,base-4,2*half+6,2,highlight);
  // Stepped silhouettes for tiled hips, pitched glass, Art Deco,
  // a copper dome, a butterfly roof and a terraced solar canopy.
  for(let i=0;i<9;i++){
   const r=[0,half+6-5*i,half+4-6*i,half-14*Math.floor(i/3),
    Math.round(half*Math.sqrt(1-(i/9)**2)),half+5,half+7-i*3][level]??half;
   const v=base-42-i*3;
   if(level===5){
    for(const sign of [-1,1]){
     const u=sign<0?cx-r:cx+6*i;
     box(u,v,r-6*i,4,edge);box(u+1,v,r-6*i-2,2,glass);
    }
   }else{
    box(cx-r,v,2*r,4,edge);
    box(cx-r+2,v,2*r-4,2,i===0||i===8?highlight:level===6?glass:upper);
    box(cx-r+3,v,4,2,rib);
    if(level===4)for(const d of [-.6,0,.6])box(cx+Math.round(r*d),v,2,3,highlight);
   }
  }
  if(level===1||level===4){
   box(cx-2,base-78,4,13,edge);box(cx-1,base-78,2,12,highlight);
   box(cx-4,base-74,8,5,edge);box(cx-3,base-74,6,4,highlight);
  }
 }
 // Clerestories on the later terminals, stepped brass panels on the Art Deco roof.
 for(let i=0;i<level-1;i++)for(const left of [true,false]){
  const u=left?x+38+i*56:x+w-84-i*56;
  const v=y+30;
  box(u,v,46,33,edge);box(u+2,v+2,42,29,highlight);
  for(let d=0;d<3;d++){
   const dy=level===3&&d!==1?5:0;
   box(u+4+d*13,v+4+dy,12,25-dy,front);
   box(u+5+d*13,v+5+dy,10,16-dy,level>=5?0x7ec5dc:rib);
   box(u+5+d*13,v+5+dy,10,3,top);
  }
 }
 // Two roof service bays echo the ribbed vents and enamel panels on the coaches.
 if(w>=700&&h>=210)for(const sign of [-1,1]){
  const u=cx+sign*(w/2-98)-42,v=ridge+7;
  g.fillStyle(0x101729,.42).fillRect(u+4,v+3,86,17);
  box(u,v,86,17,edge);box(u+1,v+1,84,13,rib);
  box(u+1,v+1,84,2,top);box(u+3,v+13,80,2,front);
  for(const d of [4,61]){
   box(u+d,v+4,21,9,front);
   for(let line=0;line<3;line++)box(u+d+1,v+5+line*3,19,1,edge);
   box(u+d+1,v+12,19,1,highlight);
  }
  for(const d of [28,42,56])box(u+d,v+4,1,8,upper);
  const pipe=sign<0?x+18:x+w-23;
  box(pipe,ridge,6,y+h-ridge-9,edge);
  box(pipe+1,ridge+2,3,y+h-ridge-12,rib);
  for(let j=ridge+4;j<y+h-14;j+=30){
   box(pipe-1,j,8,4,edge);box(pipe,j,6,2,highlight);
  }
  // Later stations have stepped metal flashing with a narrow glass lip.
  if(level>=3){
   const lx=sign<0?cx-171:cx+82;
   box(lx+3,ridge-18,89,18,edge);
   box(lx,ridge-21,89,18,front);
   for(let j=0;j<6;j++){
    const dx=lx+j*14+3;
    box(dx,ridge-19,12,13,edge);box(dx+1,ridge-18,10,9,0x46879c);
    box(dx+1,ridge-18,10,3,0xbce1da);box(dx+2,ridge-15,4,2,0x8acadb);
   }
   box(lx,ridge-22,89,2,highlight);
  }
 }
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

export function hands(g:Phaser.GameObjects.Graphics,x:number,y:number,r:number,minute:number){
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
 private gable?:Phaser.GameObjects.Image;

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
  if(gableKey&&showRoof&&this.gable?.texture.key!==gableKey){
   if(this.gable)this.gable.setTexture(gableKey);
   else{
    this.gable=this.roof.scene.add.image(0,0,gableKey).setOrigin(.5,1).setScale(.25);
    this.roof.addAt(this.gable,0);
   }
  }
  if(Math.floor(minute)===this.lastMinute)return;
  this.lastMinute=Math.floor(minute);
  this.wall.clear();
  for(const f of wallFixtures)if(f.key==='wallClock')hands(this.wall,(f.x+.5)*TILE,9*TILE-12,5.5,minute);
  this.dial.clear();
  hands(this.dial,0,-30,19.75,minute);
 }
}
