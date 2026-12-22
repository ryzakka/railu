// One optional assignment per game day. Its target is an exact occurrence,
// never a service name or a counter that could include another train.
import {allowsPassengers,length,movement,trackOrder,approachLead,type Rail,type Trip} from './railway.ts';
import type {Slot} from './through-traffic.ts';
import type {State} from './state.ts';
import type {IncomeListener} from './station-income.ts';

export type Meeting={
 kind:'cross'|'pass',other:string,track:number,until:number,extra:number
};
export type DispatchJob={
 kind:'priority'|'extra'|'tour'|'rush'|'repair',
 status:'offer'|'accepted'|'declined'|'expired'|'won'|'lost',
 at:number,deadline:number,announced:number,finishedAt?:number,reward:number,operator:string,trustGain?:number,
 service?:number,name?:string,slot?:Slot,paired?:{id:number,scheduled:number,met?:boolean}
};

export const jobNames:Record<DispatchJob['kind'],[string,string]>={
 priority:['Ekspres terlambat','Delayed express'],
 extra:['Kereta tambahan','Extra service'],
 tour:['Kunjungan wisata','Scenic excursion'],
 rush:['Rombongan liburan','Holiday crowd'],
 repair:['Gangguan sinyal','Signal fault'],
};

function dailyJob(s:State,now:number):DispatchJob|undefined{
 const a=s.rail.traffic!,start=a.day*1440,weekday=a.day%7;
 const services=s.rail.services.filter(v=>v.enabled&&!v.pass&&allowsPassengers(v)&&v.days.includes(weekday)
  &&v.minute+v.dwell<1330&&start+v.minute>=now+100).sort((a,b)=>a.minute-b.minute);
 const local=services[0];
 if(local&&(weekday===2||weekday===6)&&start+local.minute>=now+120){
  const at=start+local.minute;
  return {kind:'rush',status:'offer',at,announced:now,deadline:at-85,reward:120,operator:'local_network',name:local.name,service:local.id};
 }
 const parallel=s.rail.lanes.length>1;
 const kind=weekday===5?'tour':weekday===3&&parallel?'repair':weekday===4?'extra':'priority';
 const stock=kind==='tour'?'heritage':kind==='extra'?'commuter':kind==='repair'?'inspection':'express';
 // Pair the extra train with a platform call when a parallel track exists.
 const pair=parallel&&local&&kind==='priority'?local:undefined;
 let at=pair?start+pair.minute+pair.dwell+1:Math.max(start+545,now+100);
 while(a.slots.some(slot=>Math.abs(slot.at-at)<(pair?1:25)))at++;
 if(at>start+1330)return;
 const east=pair?(pair.direction==='east')===(a.day%2===0):a.day%2===0;
 return {kind,status:'offer',at,announced:now,deadline:at-30,reward:kind==='priority'?150:100,
  operator:kind==='tour'?'wisata_rail':'regional_transit',name:pair?.name,
  paired:pair?{id:pair.id,scheduled:start+pair.minute}:undefined,
  slot:{kind:stock,at,east,special:true,avoid:kind==='repair'?1:undefined}};
}

export function decideJob(s:State,accept:boolean){
 const a=s.rail.traffic,job=a?.job;
 if(!a||!job||job.status!=='offer'||s.minute>=job.deadline)return false;
 if(!accept){job.status='declined';return true;}
 if(job.slot){
  if(a.slots.some(slot=>slot.at===job.at))return false;
  a.slots.push({...job.slot,permission:'go'});
  a.slots.sort((x,y)=>x.at-y.at);
 }
 job.status='accepted';
 return true;
}

export function updateJob(s:State,now:number,onIncome?:IncomeListener){
 const a=s.rail.traffic!;
 if(!a.job&&now%1440>=360&&now%1440<1230)a.job=dailyJob(s,now);
 const job=a.job;
 if(!job)return;
 if(job.status==='offer'&&now>=job.deadline)job.status='expired';
 if(job.status!=='accepted')return;
 const slot=a.slots.find(row=>row.special&&row.at===job.at);
 const pair=job.paired;
 if(pair&&!pair.met&&a.active.some(t=>t.scheduled===job.at&&t.through.at===now)){
  pair.met=s.rail.trips.some(t=>t.phase==='stopped'&&t.service.id===pair.id&&t.scheduled===pair.scheduled);
 }
 const report=job.service===undefined?undefined:s.rail.departures?.find(d=>d.scheduled===job.at&&d.serviceId===job.service);
 if(!slot?.result&&!report&&now<job.at+100)return;
 const won=job.service!==undefined?!!report?.passengerService&&report.boarded>=4:slot?.result==='done'&&(!pair||pair.met);
 job.status=won?'won':'lost';
 job.finishedAt=now;
 if(!won)return;
 const day=a.day+1;
 a.income+=job.reward;
 a.daily[day]=(a.daily[day]??0)+job.reward;
 s.money+=job.reward;
 const trust=s.regional.operatorTrust;
 const before=trust[job.operator]??50;
 trust[job.operator]=Math.min(100,before+1);
 job.trustGain=trust[job.operator]-before;
 onIncome?.({kind:'transit',lane:slot?.used??report?.platform??1,amount:job.reward});
}

export function priority(slot:Slot){
 if(slot.special)return 5;
 switch(slot.kind){
  case 'express':case 'night':return 4;
  case 'commuter':case 'heritage':return 3;
  case 'engine':case 'empty':case 'inspection':return 1;
  default:return 2;
 }
}

// An agreed meet extends the stop by at most six minutes. Only hold a local
// for a train already admitted on a separate track. Keep the next call safe.
export function planMeetings(r:Rail,now:number){
 const traffic=r.traffic;
 if(!traffic?.active.length||traffic.meets===false)return;
 for(const local of r.trips){
  if(local.phase!=='stopped'||local.service.pass||local.meeting||!allowsPassengers(local.service))continue;
  const departure=local.since+local.service.dwell;
  if(now>=departure)continue;
  for(const run of traffic.active){
   if(run.lane===local.lane)continue;
   const same=local.service.direction===run.service.direction;
   if(same&&run.through.speed<10)continue;
   const until=run.through.at+Math.ceil(length(run.service.cars)/(2*run.through.speed));
   const extra=until-departure;
   if(extra<1||extra>6)continue;
   if(r.trips.some(t=>t.phase==='waiting'&&trackOrder(r,t.service).includes(local.lane)))continue;
   const day=Math.floor(now/1440);
   if(r.services.some(v=>v.enabled&&[day,day+1].some(d=>{
    const start=d*1440+v.minute-approachLead(r,v);
    return start>now&&start<until+movement&&v.days.includes(d%7)&&trackOrder(r,v).includes(local.lane);
   })))continue;
   const kind=same?'pass':'cross';
   local.meeting={kind,until,extra,other:run.service.name,track:run.lane};
   const slot=traffic.slots.find(slot=>slot.at===run.scheduled);
   if(slot)slot.meet={kind,name:local.service.name,until};
   break;
  }
 }
}

export function releaseMeeting(r:Rail,trip:Trip){
 if(trip.phase!=='stopped'||!trip.meeting||trip.meeting.until<=r.lastTick)return false;
 const slot=r.traffic?.slots.find(slot=>slot.meet?.until===trip.meeting!.until&&slot.used===trip.meeting!.track);
 if(slot)delete slot.meet;
 trip.meeting.extra=Math.max(0,r.lastTick+1-trip.since-trip.service.dwell);
 trip.meeting.until=r.lastTick;
 return true;
}

export function jobGoal(job:DispatchJob,tr:(id:string,en:string)=>string){
 if(job.kind==='rush')return tr('Ada 4 penumpang tambahan. Berangkatkan minimal 4 penumpang.','Four extra riders. Depart with at least four passengers.');
 if(job.kind==='repair')return tr('Sinyal masuk J1 bermasalah. Lewatkan kereta inspeksi di jalur lain.','Track 1 signal fault. Send the inspection train via another track.');
 if(job.name)return tr('Lintasi jalur sebelah saat '+job.name+' berhenti di peron.','Pass on another track while '+job.name+' is stopped.');
 return tr('Pastikan kereta berhasil melintas.','Clear the train through the station.');
}

export function jobPin(job:DispatchJob){return 'dispatch:'+job.at;}
