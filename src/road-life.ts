import type Phaser from 'phaser';
import type {State} from './state.ts';
import {trafficPose} from './living-motion.ts';

// Traffic time advances continuously, including changes at the edges of rush hour.
export function roadRate(s:State){
 const m=s.minute%1440;
 const crowd=Math.min(1,s.passengers.people.length/60);
 return (m>=360&&m<540||m>=960&&m<1140?.74:1)*(1-.27*crowd);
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
