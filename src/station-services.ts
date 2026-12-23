import {note,changeSatisfaction} from './passenger-life.ts';
import {footprint,isLocker} from './catalog.ts';
import {presentWorker,credit,type StaffWorld} from './employees.ts';
import type {Cell,Navigation} from './commercial.ts';
import type {Passenger,PassengerWorld} from './passengers.ts';
export const serviceSpecs={atm:{capacity:1,fee:2,duration:2},prayerRoom:{capacity:2,fee:0,duration:7},lockerSmall:{capacity:3,fee:5,duration:2},lockerDecor:{capacity:6,fee:5,duration:2},lockerLarge:{capacity:9,fee:5,duration:2},clinic:{capacity:1,fee:0,duration:5},lounge:{capacity:2,fee:12,duration:8}} as const;
export type ServiceKind=keyof typeof serviceSpecs;
export type Visit={id:number,kind:ServiceKind,slot:number,progress:number,retrieve?:boolean};
export const isStationService=(kind:string):kind is ServiceKind=>Object.hasOwn(serviceSpecs,kind);
export function serviceFee(w:StaffWorld,id:number,kind:ServiceKind){return w.staff?.facilityFees?.[id]??serviceSpecs[kind].fee;}
export function setFacilityFee(w:StaffWorld,id:number,fee:number){const a=w.items.find(a=>a.id===id);if(!w.staff||!a||!isStationService(a.kind)||a.kind==='clinic'||a.kind==='prayerRoom'||!Number.isInteger(fee)||fee<0||fee>100)return false;(w.staff.facilityFees??={})[id]=fee;return true;}
export function serviceOccupancy(people:Passenger[],id:number){return people.filter(p=>p.lockerId===id||p.visit?.id===id).length;}
export function serviceVisitSlots(kind:ServiceKind){
 if(kind==='lounge'||kind==='prayerRoom')return serviceSpecs[kind].capacity;
 return isLocker(kind)?footprint(kind).w:1;
}
export function servicePoint(a:{x:number,y:number,kind:string},slot:number,nav:Pick<Navigation,'walkable'>){const f=footprint(a.kind);const g={x:Math.floor(a.x)+slot%f.w,y:Math.ceil(a.y+f.h)};return nav.walkable(g)?g:undefined;}
function charge(w:PassengerWorld,p:Passenger,id:number,kind:ServiceKind,now:number){if(!w.staff)return false;const fee=serviceFee(w,id,kind);if(p.budget<fee)return false;p.budget-=fee;w.money+=fee;w.staff.facilityRevenue=(w.staff.facilityRevenue??0)+fee;const day=Math.floor(now/1440)+1;const rows=w.staff.facilityDays??={};rows[day]=(rows[day]??0)+fee;return true;}
function count(w:PassengerWorld,kind:ServiceKind){if(w.staff){const counts=w.staff.facilityUses??={};counts[kind]=(counts[kind]??0)+1;}}
function activityKey(kind:ServiceKind){
 return isLocker(kind)?'lockerDecor':kind;
}

function openVisitSlot(w:PassengerWorld,p:Passenger,id:number,slot:number){
 return !w.passengers.people.some(q=>q.id!==p.id&&q.visit?.id===id&&q.visit.slot===slot);
}

// Optional station services reserve capacity while the passenger walks to the fixture.
export function tickFacilityVisit(w:PassengerWorld,p:Passenger,now:number,nav:Navigation&{onward?:Navigation['path']},dest:Cell|undefined,trainReady:boolean,go:(g:Cell)=>boolean):boolean{
 if(!w.staff||!['wait','facility'].includes(p.phase))return false;
 const visitor=p.kind==='visitor'||p.kind==='arrival',lead=visitor?(p.localUntil??p.scheduled)-now:p.scheduled-now;
 const safe=(g:Cell,duration:number)=>{
  const a=nav.path(p.pos,g);
  if(!a)return false;
  if(visitor)return lead>a.length+duration+10;
  const b=dest&&(nav.onward??nav.path)(g,dest);
  return !trainReady&&!!b&&lead>a.length*2+b.length*2+duration+30;
 };
 const returnLead=(distance:number)=>Math.max(p.platformAdvice?48:45,distance+16);
 const canStore=(g:Cell,duration:number)=>{
  const approach=nav.path(p.pos,g);
  const onward=dest&&(nav.onward??nav.path)(g,dest);
  return !trainReady&&!!approach&&!!onward&&lead>approach.length+duration+returnLead(onward.length)+8;
 };
 const clear=()=>{p.visit=undefined;p.phase='wait';p.seated=false;};
 const returnBag=()=>{p.lockerId=undefined;note(p,now,'baggage_returned');clear();};
 if(p.lockerId!==undefined&&!p.visit?.retrieve){
  const bank=w.items.find(a=>a.id===p.lockerId);
  if(!bank||!isLocker(bank.kind))returnBag();
  else{
   const routes=Array.from({length:serviceVisitSlots(bank.kind)},(_,slot)=>{
    const g=servicePoint(bank,slot,nav);
    const path=g&&nav.path(p.pos,g);
    const onward=g&&dest&&(nav.onward??nav.path)(g,dest);
    return path&&onward?{slot,distance:path.length+onward.length}:undefined;
   }).flatMap(route=>route?[route]:[]).sort((a,b)=>a.distance-b.distance);
   const nearest=routes[0];
   if(trainReady||lead<=returnLead(nearest?.distance??0)){
    if(!nearest||lead<nearest.distance+8){returnBag();return false;}
    clear();
    const route=routes.find(r=>openVisitSlot(w,p,bank.id,r.slot));
    if(!route)return true;
    p.visit={id:bank.id,kind:bank.kind,slot:route.slot,progress:0,retrieve:true};
   }
  }
 }
 if(!p.visit){
  if(trainReady)return false;
  const kinds:ServiceKind[]=[];
  if(p.fatigue>=82&&!p.facilityDone?.clinic)kinds.push('clinic');
  if(!visitor&&p.ticket&&p.lockerId===undefined&&lead>54&&!p.facilityDone?.lockerDecor
   &&/traveler|backpacker|tourist|parent|photographer|business_executive/.test(p.appearance)){
   // Keep all bank sizes in one choice set so passengers try the nearest suitable bank first.
   kinds.push('lockerDecor');
  }
  if(p.fatigue>=65&&p.personality==='relaxed'&&!p.facilityDone?.lounge)kinds.push('lounge');
  const m=now%1440;
  if(!p.facilityDone?.prayerRoom&&p.id%3===0&&[295,720,915,1080,1160].some(t=>m>=t&&m<t+45))kinds.push('prayerRoom');
  if(!p.facilityDone?.atm&&(p.budget<35||p.id%7===2))kinds.push('atm');
  for(const kind of kinds){
   const options=w.items.filter(a=>{
    const type=a.kind;
    return isStationService(type)&&(kind==='lockerDecor'?isLocker(type):type===kind)
     &&serviceOccupancy(w.passengers.people,a.id)<serviceSpecs[type].capacity
     &&p.budget>=serviceFee(w,a.id,type)&&(type!=='clinic'||presentWorker(w,'firstAid',now,a.id));
   }).sort((a,b)=>Math.abs(a.x-p.pos.x)+Math.abs(a.y-p.pos.y)-Math.abs(b.x-p.pos.x)-Math.abs(b.y-p.pos.y));
   for(const a of options){
    if(!isStationService(a.kind))continue;
    const type=a.kind, duration=serviceSpecs[type].duration;
    const slot=Array.from({length:serviceVisitSlots(type)},(_,i)=>i).find(i=>{
     const g=servicePoint(a,i,nav);
     return !!g&&openVisitSlot(w,p,a.id,i)&&(isLocker(type)?canStore(g,duration):safe(g,duration));
    });
    if(slot===undefined)continue;
    p.visit={id:a.id,kind:type,slot,progress:0};
    break;
   }
   if(p.visit)break;
  }
 }
 const v=p.visit;
 if(!v)return false;
 const a=w.items.find(a=>a.id===v.id&&a.kind===v.kind),g=a&&servicePoint(a,v.slot,nav);
 if(!g){if(v.retrieve)returnBag();else clear();return false;}
 const duration=serviceSpecs[v.kind].duration-v.progress;
 if(!v.retrieve&&(!(isLocker(v.kind)?canStore(g,duration):safe(g,duration))
  ||v.kind==='clinic'&&!presentWorker(w,'firstAid',now,v.id))){clear();return false;}
 if(v.retrieve){
  const path=nav.path(p.pos,g),onward=dest&&(nav.onward??nav.path)(g,dest);
  if(!path||!onward||lead<path.length+onward.length+8){returnBag();return false;}
 }
 p.phase='facility';p.emotion='waiting';if(!go(g))return true;
 p.seated=v.kind==='lounge'||v.kind==='clinic';v.progress++;
 if(v.progress<serviceSpecs[v.kind].duration)return true;
 if(v.retrieve){p.lockerId=undefined;note(p,now,'baggage_retrieved');clear();return true;}
 if(charge(w,p,v.id,v.kind,now)){
  const activity=activityKey(v.kind);
  (p.facilityDone??={})[activity]=true;
  count(w,activity);
  if(isLocker(v.kind)){p.lockerId=v.id;note(p,now,'baggage_stored');}
  else if(v.kind==='clinic'){
   p.fatigue=Math.max(0,p.fatigue-35);changeSatisfaction(p,now,'clinic',5);
   const e=presentWorker(w,'firstAid',now,v.id);if(e)credit(e);
  }else if(v.kind==='atm'){
   p.budget+=50;note(p,now,'withdrawal');
  }else if(v.kind==='prayerRoom'){
   p.fatigue=Math.max(0,p.fatigue-12);changeSatisfaction(p,now,'prayer',4);
  }else{p.fatigue=Math.max(0,p.fatigue-30);changeSatisfaction(p,now,'lounge',4);}
 }
 clear();return true;
}
