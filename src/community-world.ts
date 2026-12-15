import type Phaser from 'phaser';
import type {State} from './state';
import {regionalEvent} from './balancing';
import {keepsakes} from './community';

// Pixel ornaments stay outside the usable hall, on the entrance fascia and verge.
export function communityWorld(scene:Phaser.Scene){
 const entrance=scene.add.graphics().setDepth(9*16+.75);
 const platform=scene.add.graphics().setDepth(21*16+.75);
 let g=entrance;
 const glow=scene.add.graphics().setDepth(8994);
 const badge=scene.add.graphics();
 let key='';
 const brass=0xf4b84c,ink=0x40334a;
 function rect(x:number,y:number,w:number,h:number,color:number){
  g.fillStyle(color).fillRect(Math.round(x),Math.round(y),w,h);
 }
 function light(x:number,y:number,lamp:number,night:boolean){
  if(night){
   glow.fillStyle(0xffc558,.07).fillCircle(x,y,17);
   glow.fillStyle(0xffb140,.14).fillCircle(x,y,10);
   glow.fillStyle(lamp,.88).fillRect(x-3,y-3,6,6);
   glow.fillStyle(0xffef9e,.96).fillRect(x-2,y-3,2,5);
  }
  rect(x-4,y-6,8,12,ink);
  rect(x-5,y-4,10,8,ink);
  rect(x-4,y-3,8,6,lamp);
  rect(x-3,y-4,6,8,lamp);
  rect(x-2,y-3,2,5,0xffec99);
  rect(x-3,y+4,6,1,0xd77a32);
  rect(x,y+6,1,4,brass);
 }
 function garden(x:number){
  for(let i=0;i<6;i++){
   const base=x+i*6;
   rect(base,133,7,4,0x356748);
   rect(base+1,130+i%2,5,5,0x75a843);
   rect(base+2,128+i%3,3,3,[0xf7dc78,0xff8979,0xfff4cf][i%3]);
   rect(base+3,129+i%3,1,1,0x964642);
  }
  rect(x-1,137,39,5,0x7a4034);
  rect(x,137,37,3,0xc97245);
  rect(x-2,136,41,2,0xffc478);
 }
 function draw(s:State,show:boolean,animate:boolean){
  const c=s.progress.book?.community;
  const level=s.progress.level;
  const event=regionalEvent(Math.floor(s.minute/1440)+1);
  const night=s.minute%1440>=1080||s.minute%1440<330;
  const frame=animate?Math.floor(s.minute/6)%4:0;
  const next=[level,c?.decor,c?.stamps.length,Object.values(c?.hearts??{}).join(),event?.id,night,frame,show].join('/');
  if(key===next)return;
  key=next;
  glow.clear();
  platform.clear();
  g=entrance;
  g.clear();
  if(!show)return;
  const unlocked=c&&c.decor!==false?keepsakes(c):undefined;
  const palette=event?.id==='holiday'?[0x5bcda6,0x65c5ed,0xffeb8f]:
   event?.id==='trade'?[brass,0x67c4c2,0x9461b4]:[0xf65946,0xffedbb,0xf4b243];
  for(const side of [-1,1]){
   const x=41*16+side*39;
   if(level>=2){
    rect(x-3,105,7,37,ink);
    rect(x-2,106,5,35,0x347276);
    rect(x-4,107,9,3,brass);
    rect(x-4,137,9,4,brass);
    light(x,102,brass,night);
    for(let n=0;n<level-1;n++)rect(x-1,115+n*4,3,2,0xffec9b);
   }
   if(level>=3||unlocked?.garden)garden(side<0?x-56:x+20);
   if(level>=4||unlocked?.flags||event){
    for(let i=0;i<85;i++){
     const pos=x+side*i;
     const y=105+8*Math.sin(Math.PI*i/84);
     rect(pos,y,1,2,ink);
     if(i%12!==6)continue;
     const color=palette[Math.floor(i/12)%3];
     for(let j=0;j<7;j++){
      const width=7-2*Math.floor(j/2);
      const drift=j>=4?[0,1,0,-1][frame]:0;
      rect(pos+drift-Math.floor(width/2),y+2+j,width,1,color);
     }
    }
   }
   if(event||level>=5){
    for(const i of [0,1,2]){
     const px=x+side*(18+i*30);
     rect(px,113,1,8,ink);
     light(px,122,palette[i],night);
    }
   }
  }
  // The player normally follows the train to the platform, away from the entrance.
  // Keep the centre doorway and the station's route signs clear.
  g=platform;
  if(event||unlocked?.flags||level>=4){
   for(const dir of [-1,1]){
    for(let i=0;i<=152;i++){
     const x=656+(23+i)*dir;
     const y=312+5*Math.sin(Math.PI*(i%76)/76);
     rect(x,y,1,2,ink);
     if(i%19===0){
      if(event){
       rect(x,y,1,6,ink);
       light(x,y+8,palette[(i/19)%3],night);
      }else{
       for(let j=0;j<8;j++)rect(x-4+Math.floor(j/2),y+2+j,8-Math.floor(j/2)*2,1,palette[(i/19)%3]);
      }
     }
    }
   }
  }
  g=entrance;
  if(level>=6){
   for(let i=0;i<11;i++)rect(626+i*6,92-Math.min(i,10-i),4,5,brass);
  }
 }
 function emblem(x:number,y:number,angle:number,east:boolean){
  badge.setVisible(true).setDepth(y+.2).setPosition(x,y-20).setRotation(angle);
  badge.fillStyle(ink).fillRect(-10,-5,20,10);
  badge.fillStyle(brass).fillRect(-9,-4,18,8);
  badge.fillStyle(0x16454e).fillRect(-8,-3,16,6);
  badge.fillStyle(0xffde65).fillRect(-1,-3,2,6).fillRect(-3,-1,6,2);
  badge.fillStyle(0xf65841).fillRect(east?6:-8,-3,2,6);
 }
 return {draw,emblem,clearEmblem:()=>badge.clear().setVisible(false)};
}
