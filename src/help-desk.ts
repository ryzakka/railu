import type {State} from './state.ts';
import {staffName,type Role} from './employees.ts';

export const calls={
 reunion:['Anak mencari orang tua','Child looking for a parent','security',12],
 bag:['Tas tertinggal di aula','Bag left in the hall','porter',18],
 group:['Rombongan minta pemandu','Tour group needs a guide','information',20],
 vip:['Sambut perwakilan kota','Welcome a city delegate','platform',25],
 extra:['Koordinasi kereta tambahan','Arrange relief service','dispatcher',30],
 disruption:['Bantu penumpang terdampak keterlambatan','Help stranded riders','ticket',15]
} as const;
export type DeskCall={
 day:number;kind:keyof typeof calls;person:number;until:number;
 mode:'open'|'manual'|'staff'|'auto'|'done'|'expired';since:number;worker?:string;workerId?:number;
};
export function deskWait(event:DeskCall,minute:number){
 const duration=event.mode==='open'?60:event.mode==='manual'?calls[event.kind][3]:event.mode==='staff'?10:45;
 return Math.max(0,event.since+duration-Math.floor(minute));
}
export function availableHelper(s:State,role:Role,id?:number){
 return s.staff.employees.find(e=>(id===undefined||e.id===id)&&e.role===role&&e.active&&!e.resting&&(e.drivingUntil??0)<=s.minute);
}
export function answer(s:State,day:number,mode:'manual'|'staff'|'auto'){
 const event=s.progress.book?.call;
 if(day!==Math.floor(s.minute/1440)||!event||event.day!==day||event.mode!=='open'||s.minute>=event.until)return false;
 const worker=availableHelper(s,calls[event.kind][2]);
 if(mode==='staff'&&!worker)return false;
 event.mode=mode;
 event.since=Math.floor(s.minute);
 if(mode==='staff'&&worker){event.worker=staffName(worker);event.workerId=worker.id;}
 return true;
}
export function deskTick(s:State){
 const book=s.progress.book,now=Math.floor(s.minute),day=Math.floor(now/1440);
 if(!book||s.progress.level<2)return;
 if(book.call?.day!==day){
  if(now%1440<360||now%1440>1310||now%5!==0)return;
  const crowd=s.passengers.people.filter(p=>p.phase!=='exit');
  const child=crowd.find(p=>p.family?.role==='child'&&crowd.some(q=>q.id===p.family?.other&&Math.abs(p.pos.x-q.pos.x)+Math.abs(p.pos.y-q.pos.y)>3));
  const tourist=crowd.find(p=>p.companion?.group==='tour');
  const traveller=child??tourist??crowd[0];
  if(!traveller)return;
  const kind=child?'reunion':s.rail.trips.some(t=>t.phase==='waiting'&&t.scheduled<now)?'disruption':
   day%5===3?'vip':day%5===4?'extra':tourist?'group':'bag';
  book.call={day,kind,person:traveller.id,until:now+120,since:now,mode:book.autoDesk?'auto':'open'};
 }
 const e=book.call;
 if(e.mode==='done'||e.mode==='expired')return;
 if(now>e.until){e.mode='expired';return;}
 if(e.mode==='open'&&!deskWait(e,now))answer(s,day,'auto');
 if(e.mode==='open')return;
 if(e.mode==='staff'){
  const worker=availableHelper(s,calls[e.kind][2],e.workerId);
  if(!worker||(e.workerId===undefined&&staffName(worker)!==e.worker)){
   e.mode='auto';e.since=now;delete e.worker;delete e.workerId;
  }
 }
 if(deskWait(e,now))return;
 const subject=s.passengers.people.find(p=>p.id===e.person);
 if(e.kind==='reunion'&&subject){
  const parent=s.passengers.people.find(p=>p.id===subject.family?.other);
  if(parent&&Math.abs(parent.pos.x-subject.pos.x)+Math.abs(parent.pos.y-subject.pos.y)>3)return;
 }
 const bonus=e.mode==='manual'?65:e.mode==='staff'?50:20;
 for(const p of s.passengers.people){
  if(p.id===e.person||p.family?.other===e.person||p.companion?.friend===e.person)
   p.satisfaction=Math.min(100,p.satisfaction+5);
 }
 book.bank+=bonus;e.mode='done';book.lastCallReward=bonus;
}
