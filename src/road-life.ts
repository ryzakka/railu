import type Phaser from 'phaser';
import type {State} from './state.ts';
import {trafficPose} from './living-motion.ts';

// Traffic time advances continuously, including changes at the edges of rush hour.
export function roadRate(s:State){
 const m=s.minute%1440;
 const crowd=Math.min(1,s.passengers.people.length/60);
 return (m>=360&&m<540||m>=960&&m<1140 ? .74 : 1)*(1-.27*crowd);
}
export function streetTransport(g:Phaser.GameObjects.Graphics,time:number,width:number,night:number){
 const ink=0x29273f,cream=0xffeed5;
 const box=(x:number,y:number,w:number,h:number,c:number)=>g.fillStyle(c).fillRect(Math.round(x),Math.round(y),w,h);
 for(const id of [0,1,2]){
  const car=trafficPose(time,id,width);
  const x=car.x+(car.east?1:-1)*87,y=car.lane*16;
  if(id===0){
   g.fillStyle(ink,.24).fillEllipse(x,y,59,7);
   g.fillStyle(ink).fillRoundedRect(x-30,y-16,60,16,3);
   box(x-28,y-14,56,12,0x0a7670);box(x-28,y-15,55,5,cream);
   box(x-27,y-5,54,2,0xe68b37);
   for(let j=0;j<8;j++){
    box(x-27+j*7,y-11,6,6,ink);
    box(x-26+j*7,y-10,4,4,night>.35?0xf6c279:0x739fca);
   }
   for(const d of [-20,19])g.fillStyle(ink).fillCircle(x+d,y-1,3);
   box(x+27,y-6,2,2,0xffefac);
  }else{
   const sign=car.east?1:-1;
   for(const d of [-6,6])g.fillStyle(ink).fillCircle(x+d,y-2,3);
   box(x-7,y-6,14,4,ink);box(x-5,y-6,10,2,id===1?0xf07642:0xecc040);
   box(x-3,y-11,6,6,0x203d56);
   g.fillStyle(ink).fillCircle(x+sign,y-12,4);
   g.fillStyle(cream).fillCircle(x+sign,y-13,3);
   box(x+sign*7,y-6,2,2,cream);
  }
 }
}

export function streetWeather(g:Phaser.GameObjects.Graphics,s:State,time:number,walkers:readonly Phaser.GameObjects.Sprite[],cars:readonly Phaser.GameObjects.Image[]){
 const m=s.minute%1440,rain=s.progress.weather==='rain',dark=m<340||m>1120;
 const wet=rain?1:Math.max(0,1-(s.minute-(s.progress.rainEnded??-480))/480);
 if(wet>0)for(let i=0;i<12;i++){
  const x=34+(i*151)%1310,y=i%2?104:73;
  const size=(15+4*(i%4))*wet;
  g.fillStyle(dark?0x304465:0x6898af,.48*wet).fillEllipse(x,y,size,4*wet);
  g.fillStyle(dark?0xf5cb95:0xcde7f2,.66*wet).fillRect(x-size*.32,y-1,size*.36,1);
  if(rain){
   const ripple=(time/870+i*.37)%1;
   g.lineStyle(1,0xe2f4ff,.54*(1-ripple)).strokeEllipse(x+3,y,12*ripple,4*ripple);
  }
 }
 if(!rain&&m>=280&&m<=402){
  const opacity=.1*Math.sin(Math.PI*(m-280)/122);
  for(let i=0;i<11;i++)g.fillStyle(0xddeedd,opacity).fillEllipse(i*145+Math.cos(time/7100+i)*53,85+(i%3)*16,285,36);
 }
 if(rain)for(const [i,p] of walkers.entries()){
  if(!p.visible)continue;
  const x=p.x,y=p.y-21;
  g.fillStyle(0x22233a,.85).fillEllipse(x,y+2,22,12);
  g.fillStyle([0xda5246,0x217887,0xd29439,0x715697][i%4]).fillEllipse(x,y,21,12);
  g.fillStyle(0xffeab9,.8).fillEllipse(x-3,y-3,6,2).fillCircle(x,y,1);
 }
 if(rain||dark)for(const car of cars){
  if(!car.visible)continue;
  const x=car.x+car.displayWidth*(car.flipX?-.43:.43),y=car.y-3;
  g.fillStyle(0xffe5a4,.95).fillRect(x-1,y-2,3,2);
  if(rain)for(let j=0;j<4;j++){
   const u=x+Math.sin(j+time*.006)*2;
   g.fillStyle(0xffdf85,.43-j*.08).fillRect(u-4,y+4+j*2,9-j,1);
  }
 }
}
