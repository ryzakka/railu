import type Phaser from 'phaser';
import {TILE as T,catalog,type State} from './state';
import {isFloor} from './catalog';
import {isShop,isOpen} from './commercial';
import {onShift} from './employees';
type Actors=ReadonlyMap<number,{image:Phaser.GameObjects.Sprite}>;

// Furnishings use the floor layer only. Never claim a cell or cover another fixture.
export function waitingCorners(g:Phaser.GameObjects.Graphics,s:State){
 const seats=s.items.filter(i=>['bench','premiumBench','waitingSeatRow'].includes(i.kind));
 for(const seat of seats){
  const w=catalog[seat.kind].w;
  const dx=seat.x+w,y=seat.y;
  if(y<9||y>18||dx>63||dx===40||dx===41||s.items.some(i=>i!==seat&&!isFloor(i.kind)&&
   i.x<dx+1&&i.x+catalog[i.kind].w>dx&&i.y<y+1&&i.y+catalog[i.kind].h>y))continue;
  const u=dx*T,v=y*T;
  g.fillStyle(0x31283c,.3).fillEllipse(u+7,v+12,15,6);
  g.fillStyle(0x573442).fillRoundedRect(u,v+1,13,11,2);
  g.fillStyle(0xcd834a).fillRect(u+1,v,11,9);
  g.fillStyle(0xfbe8be).fillRect(u+2,v+1,7,6);
  g.fillStyle(0x335966).fillRect(u+3,v+2,5,2);
  g.fillStyle(0x1a745e).fillCircle(u+10,v+1,3);
  g.fillStyle(0xa6c947).fillCircle(u+11,v,1.7);
 }
}

export function hallLife(g:Phaser.GameObjects.Graphics,s:State,staff:Actors,elapsed:number,animate:boolean){
 const ink=0x383043,cream=0xffecbd;
 for(const shop of Object.values(s.commerce.shops)){
  const item=s.items.find(i=>i.id===shop.id);
  if(!item||!isShop(item.kind))continue;
  const x=(item.x+catalog[item.kind].w)*T-6,y=(item.y+catalog[item.kind].h)*T-7;
  const open=isOpen(shop,s.minute);
  g.fillStyle(ink).fillRect(x-6,y-4,12,8);
  g.fillStyle(open?0x19a279:0xa94432).fillRect(x-5,y-3,10,6);
  g.fillStyle(cream).fillRect(x-3,y,6,1);
  if(open)g.fillRect(x,y-2,1,5);
 }
 for(const e of s.staff.employees){
  const sprite=staff.get(e.id)?.image;
  if(!sprite?.visible||!onShift(e,s.minute))continue;
  const x=sprite.x+7,y=sprite.y-8;
  if(s.studio){
   const ink=[0x209681,0xd84959,0x496fc8,0xb97442][s.studio.uniform];
   g.fillStyle(ink).fillRect(x-11,y-3,8,3);
   g.fillStyle(cream).fillRect(x-6,y-3,2,2);
  }
  const t=animate?(elapsed+e.id*543)%3600:0;
  if(e.exchange&&e.exchange.until>s.minute){
   const guide=e.exchange.kind==='guide',breaktime=e.exchange.kind==='break';
   const u=sprite.x+(breaktime?-7:7),v=sprite.y-28;
   g.fillStyle(ink).fillRoundedRect(u-7,v-5,14,10,3);
   g.fillStyle(guide?0x8de4dc:cream).fillRoundedRect(u-6,v-4,12,8,2).fillRect(u-3,v+3,2,3);
   if(guide){
    g.lineStyle(1,ink).lineBetween(u-4,v,u+3,v).lineBetween(u+3,v,u+1,v-2).lineBetween(u+3,v,u+1,v+2);
   }else for(let j=0;j<3;j++)g.fillStyle(ink).fillRect(u-4+3*j,v-(t%1200>j*300?1:0),2,2);
  }
  if(e.mentoredDay===Math.floor(s.minute/1440)&&e.ready&&e.mentor&&s.minute%30<3){
   g.fillStyle(0xffc642).fillCircle(x,y-19,4);
   g.fillStyle(cream).fillRect(x-2,y-19,5,1).fillRect(x,y-21,1,5);
  }
  if(e.briefing===Math.floor(s.minute/1440)&&s.minute%1440-e.start*60<45){
   g.fillStyle(0x3e485d).fillRect(x-1,y-4,7,10);
   g.fillStyle(cream).fillRect(x,y-3,5,7);
   g.fillStyle(0x308072).fillRect(x+1,y,3,1);
  }else if(e.ready&&e.role==='cook'){
   g.fillStyle(ink).fillEllipse(x,y,10,5);
   g.fillStyle(0xe49b41).fillEllipse(x,y-1,8,3);
   g.fillStyle(cream,.75).fillCircle(x+Math.sin(t/180)*2,y-2-t%950/130,1.5);
  }else if(e.resting){
   g.fillStyle(cream).fillRect(x,y,5,4).fillRect(x+5,y+1,2,2);
   if(animate)g.fillStyle(cream,1-t/3600).fillCircle(x+2,y-2-t/400,1);
  }else if(e.activity==='clean'){
   const a=x+Math.sin(t*.008)*3;
   g.lineStyle(1,0xc77b32).lineBetween(x,y-3,a,y+7);
   g.fillStyle(0x34616a).fillRect(a-3,y+6,7,3);
  }else if(e.role==='platform'&&e.ready){
   const trip=s.rail.trips.find(r=>r.phase==='stopped'&&Math.abs((s.rail.lanes.find(l=>l.id===r.lane)?.row??0)-e.pos.y)<=3);
   if(trip&&Math.max(trip.since+trip.service.dwell,trip.meeting?.until??0)-s.minute<=4){
    g.fillStyle(ink).fillRect(x,y-13,2,14);
    g.fillStyle(cream).fillCircle(x+1,y-13,5);
    g.fillStyle(0x158552).fillCircle(x+1,y-13,3);
   }
  }else if(e.ready&&(e.role==='ticket'||e.role==='information')&&t>2000){
   g.fillStyle(ink).fillRect(x-1,y-3,7,6);
   g.fillStyle(cream).fillRect(x,y-3,5,5);
   g.fillStyle(0xba5544).fillRect(x+1,y-2,3,1);
  }
 }
}

// Rotating destination boards and service counters share the game clock.
export function counterLife(g:Phaser.GameObjects.Graphics,s:State,t:number){
 const busy=new Set<number>();
 for(const p of s.passengers.people){
  if(p.counter!==undefined&&p.phase==='ticket'&&p.serviceProgress>0)busy.add(p.counter);
  if(p.shopId!==undefined&&p.shopProgress)busy.add(p.shopId);
  if(p.visit?.progress)busy.add(p.visit.id);
  if(p.diningTableId!==undefined&&p.seated)busy.add(p.diningTableId);
 }
 for(const i of s.items){
  const k=i.kind;
  if(k!=='ticket'&&k!=='atm'&&k!=='ticketMachine'&&k!=='vendingDecor'&&k!=='infoDesk'&&k!=='diningTable')continue;
  const x=(i.x+catalog[k].w/2)*T,y=(i.y+catalog[k].h)*T;
  const working=busy.has(i.id);
  const ink=0x28263d;
  if(k==='ticket'||k==='infoDesk'){
   const u=x-12;
   g.fillStyle(ink).fillRect(u,y-13,11,8).fillRect(u+4,y-6,3,4);
   g.fillStyle(working?0x91e8c9:0x6383a6).fillRect(u+1,y-12,9,5);
   g.fillStyle(ink).fillRect(u+2,y-11,6,1).fillRect(u+2,y-9,3,1);
   g.fillStyle(0xeab757).fillRect(x+8,y-9,7,6);
   for(let j=0;j<3;j++)g.fillStyle([0x179c9b,0xffeee1,0xdb5546][j]).fillRect(x+8+j*2,y-11+j%2,2,5);
  }else if(k==='diningTable'){
   if(working){
    g.fillStyle(0xffedcb).fillEllipse(x-4,y-8,10,6).fillRect(x+4,y-13,4,7);
    g.fillStyle(0xc87536).fillEllipse(x-4,y-8,6,4);
    g.fillStyle(0xffda83).fillRect(x+5,y-12,2,4);
   }
   continue;
  }else{
   g.fillStyle(working?0x88ff9a:0xffcc63).fillRect(x+3,y-10,2,2);
  }
  if(working){
   const drop=Math.floor(t%1100/220);
   g.fillStyle(ink).fillRect(x-4,y-6,8,3);
   g.fillStyle(k==='atm'?0x94e4a4:k==='vendingDecor'?0xe06736:0xfff5d9).fillRect(x-3,y-5,6,2+drop);
  }
 }
}
