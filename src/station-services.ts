import {note,changeSatisfaction} from './passenger-life.ts';
import {footprint} from './catalog.ts';
import {presentWorker,credit,type StaffWorld} from './employees.ts';
import type {Cell,Navigation} from './commercial.ts';
import type {Passenger,PassengerWorld} from './passengers.ts';
export const serviceSpecs={lockerDecor:{capacity:6,fee:5,duration:2},clinic:{capacity:1,fee:0,duration:5},lounge:{capacity:2,fee:12,duration:8}} as const;
export type ServiceKind=keyof typeof serviceSpecs;
export type Visit={id:number,kind:ServiceKind,slot:number,progress:number,retrieve?:boolean};
export const isStationService=(kind:string):kind is ServiceKind=>Object.hasOwn(serviceSpecs,kind);
export function serviceFee(w:StaffWorld,id:number,kind:ServiceKind){return w.staff?.facilityFees?.[id]??serviceSpecs[kind].fee;}
export function setFacilityFee(w:StaffWorld,id:number,fee:number){const a=w.items.find(a=>a.id===id);if(!w.staff||!a||!isStationService(a.kind)||a.kind==='clinic'||!Number.isInteger(fee)||fee<0||fee>100)return false;(w.staff.facilityFees??={})[id]=fee;return true;}
export function serviceOccupancy(people:Passenger[],id:number){return people.filter(p=>p.lockerId===id||p.visit?.id===id).length;}
export function servicePoint(a:{x:number,y:number,kind:string},slot:number,nav:Pick<Navigation,'walkable'>){const f=footprint(a.kind);const g={x:Math.floor(a.x)+slot%f.w,y:Math.ceil(a.y+f.h)};return nav.walkable(g)?g:undefined;}
function charge(w:PassengerWorld,p:Passenger,id:number,kind:ServiceKind,now:number){if(!w.staff)return false;const fee=serviceFee(w,id,kind);if(p.budget<fee)return false;p.budget-=fee;w.money+=fee;w.staff.facilityRevenue=(w.staff.facilityRevenue??0)+fee;const day=Math.floor(now/1440)+1;const rows=w.staff.facilityDays??={};rows[day]=(rows[day]??0)+fee;return true;}
function count(w:PassengerWorld,kind:ServiceKind){if(w.staff){const counts=w.staff.facilityUses??={};counts[kind]=(counts[kind]??0)+1;}}
// Optional station services never replace ticketing or boarding. A visit reserves a capacity slot until it ends.
export function tickFacilityVisit(w:PassengerWorld,p:Passenger,now:number,nav:Navigation,dest:Cell|undefined,trainReady:boolean,go:(g:Cell)=>boolean):boolean{
 if(!w.staff||!['wait','facility'].includes(p.phase))return false;
 const visitor=p.kind==='visitor'||p.kind==='arrival',lead=visitor?(p.localUntil??p.scheduled)-now:p.scheduled-now;
 const safe=(g:Cell,duration:number)=>{const a=nav.path(p.pos,g);if(!a)return false;if(visitor)return lead>a.length+duration+10;const b=dest&&nav.path(g,dest);return !trainReady&&!!b&&lead>a.length*2+b.length*2+duration+30;};
 const clear=()=>{p.visit=undefined;p.phase='wait';p.seated=false;};
 if(p.lockerId!==undefined&&!w.items.some(a=>a.id===p.lockerId&&a.kind==='lockerDecor'))p.lockerId=undefined;
 if(p.lockerId!==undefined&&(lead<=45||trainReady)&&!p.visit?.retrieve){clear();p.visit={id:p.lockerId,kind:'lockerDecor',slot:0,progress:0,retrieve:true};}
 if(!p.visit){if(trainReady)return false;const kinds:ServiceKind[]=[];
  if(p.fatigue>=82&&!p.facilityDone?.clinic)kinds.push('clinic');
  if(!visitor&&lead>65&&p.personality==='relaxed'&&/traveler|backpacker|tourist|parent|photographer/.test(p.appearance)&&!p.facilityDone?.lockerDecor)kinds.push('lockerDecor');
  if(p.fatigue>=65&&p.personality==='relaxed'&&!p.facilityDone?.lounge)kinds.push('lounge');
  for(const kind of kinds){const options=w.items.filter(a=>a.kind===kind&&serviceOccupancy(w.passengers.people,a.id)<serviceSpecs[kind].capacity&&p.budget>=serviceFee(w,a.id,kind)&&(kind!=='clinic'||presentWorker(w,'firstAid',now,a.id)));
   for(const a of options){const slot=Array.from({length:kind==='lounge'?2:1},(_,i)=>i).find(i=>!w.passengers.people.some(q=>q.id!==p.id&&q.visit?.id===a.id&&q.visit.slot===i));if(slot===undefined)continue;const g=servicePoint(a,slot,nav);if(!g||!safe(g,serviceSpecs[kind].duration+(kind==='lockerDecor'?12:0)))continue;p.visit={id:a.id,kind,slot,progress:0};break;}if(p.visit)break;}
 }
 const v=p.visit;if(!v)return false;const a=w.items.find(a=>a.id===v.id&&a.kind===v.kind),g=a&&servicePoint(a,v.slot,nav);
 if(!g){if(v.retrieve)p.lockerId=undefined;clear();return false;}
 if(!v.retrieve&&(!safe(g,serviceSpecs[v.kind].duration-v.progress)||v.kind==='clinic'&&!presentWorker(w,'firstAid',now,v.id)||v.kind==='lockerDecor'&&lead<=45)){clear();return false;}
 // If a cancelled/late trip or a newly blocked path makes collection impossible, return baggage abstractly so no passenger is trapped.
 if(v.retrieve){const path=nav.path(p.pos,g);const onward=dest&&nav.path(g,dest);if(!path||!onward||lead<path.length+onward.length+8){p.lockerId=undefined;clear();return false;}}
 p.phase='facility';p.emotion='waiting';if(!go(g))return true;p.seated=v.kind==='lounge'||v.kind==='clinic';v.progress++;
 if(v.progress<serviceSpecs[v.kind].duration)return true;
 if(v.retrieve){p.lockerId=undefined;note(p,now,'baggage_retrieved');clear();return true;}
 if(charge(w,p,v.id,v.kind,now)){(p.facilityDone??={})[v.kind]=true;count(w,v.kind);if(v.kind==='lockerDecor'){p.lockerId=v.id;note(p,now,'baggage_stored');}else if(v.kind==='clinic'){p.fatigue=Math.max(0,p.fatigue-35);changeSatisfaction(p,now,'clinic',5);const e=presentWorker(w,'firstAid',now,v.id);if(e)credit(e);}else{p.fatigue=Math.max(0,p.fatigue-30);changeSatisfaction(p,now,'lounge',4);}}
 clear();return true;
}
