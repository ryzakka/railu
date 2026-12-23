import {jobPin} from './dispatch.ts';
import {nextArrival} from './game-flow.ts';
import {findDeparture} from './departure-report.ts';
import {movement,allowsPassengers} from './railway.ts';
import type {State} from './state.ts';

export const eventSpeed=30;

export type TimeGoal=
 |{kind:'wave';at:number;deadline:number}
 |{kind:'operator';at:number;deadline:number;jobAt:number}
 |{kind:'watch';at:number;deadline:number;serviceId:number;scheduled:number}
 |{kind:'occasion';at:number;deadline:number}
 |{kind:'departure';at:number;deadline:number;completed:number}
 |{kind:'renewal';at:number;deadline:number;contractId:number};

// Target the exact occurrence, including a train already approaching at midnight.
export function watchService(s:State,serviceId:number):TimeGoal|undefined{
 const live=s.rail.trips.find(t=>t.service.id===serviceId);
 const next=nextArrival(s.rail.services.filter(v=>v.id===serviceId),s.minute);
 const service=live?.service??next?.service;
 const scheduled=live?.scheduled??next?.at;
 if(!service||scheduled===undefined||service.pass||!allowsPassengers(service))return;
 const contract=s.regional.contracts.find(c=>c.id===service.contractId);
 if(!live&&contract&&(contract.status!=='active'||scheduled>=(contract.endAt??contract.end)))return;
 const at=scheduled+service.dwell;
 return {kind:'watch',serviceId,scheduled,at,deadline:Math.max(s.minute,at)+180};
}

// Riders start arriving 84 game minutes before their service.
export function nextWaveGoal(s:State):TimeGoal|undefined{
 const next=nextArrival(s.rail.services.filter(v=>{
  if(!allowsPassengers(v)||v.pass)return false;
  const contract=s.regional.contracts.find(c=>c.id===v.contractId);
  if(!contract)return true;
  const at=nextArrival([v],Math.floor(s.minute)+85)?.at;
  return contract.status==='active'&&at!==undefined&&at<(contract.endAt??contract.end);
 }),Math.floor(s.minute)+85);
 if(!next)return;
 const at=next.at-84;
 return {kind:'wave',at,deadline:at+1};
}

export function nextDepartureGoal(s:State):TimeGoal|undefined{
 const next=nextArrival(s.rail.services,s.minute);
 const forecast=next?next.at+(next.service.pass?0:next.service.dwell):Infinity;
 const active=s.rail.trips.reduce((soonest,trip)=>{
  const stop=trip.service.pass?0:trip.service.dwell;
  const at=trip.phase==='leaving'?trip.since+movement:
   trip.phase==='stopped'?Math.max(trip.meeting?.until??0,trip.since+stop):
   trip.phase==='entering'?trip.since+movement+stop:trip.scheduled+stop;
  return Math.min(soonest,Math.max(s.minute,at));
 },Infinity);
 const at=Math.min(forecast,active);
 if(!Number.isFinite(at))return;
 return {kind:'departure',at,deadline:Math.ceil(at)+180,completed:s.rail.completed};
}

export function nextRenewalGoal(s:State):TimeGoal|undefined{
 const next=s.regional.contracts.flatMap(contract=>{
  const end=contract.endAt??contract.end;
  if(contract.status!=='active'||!Number.isFinite(end)||end<=s.minute||contract.renewalForEnd===end)return [];
  const at=Math.max(Math.floor(s.minute)+1,end-3*1440);
  return at<end?[{kind:'renewal' as const,at,deadline:Math.min(at+30,end),contractId:contract.id}]:[];
 }).sort((a,b)=>a.at-b.at)[0];
 return next;
}

export function readyRenewal(s:State){
 return s.regional.contracts.find(c=>c.status==='active'&&c.renewalOffer?.status==='pending'&&c.renewalOffer.expiresAt>s.minute);
}

export function operatorGoal(s:State):TimeGoal|undefined{
 const job=s.rail.traffic?.job;
 if(!job||job.status!=='accepted'||job.at-18<=s.minute)return;
 return {kind:'operator',at:job.at-18,deadline:job.at,jobAt:job.at};
}

export function timeGoalResult(s:State,goal:TimeGoal){
 const job=s.rail.traffic?.job;
 if(goal.kind==='operator'){
  if(!job||job.at!==goal.jobAt||job.status!=='accepted')return 'timeout';
  if(s.minute>=goal.at)return 'operator';
 }
 // Only interrupt unrelated jumps for a request explicitly pinned by the player.
 if(job?.status==='offer'&&s.progress.book?.pin===jobPin(job)&&s.minute===job.deadline-10)return 'operator';
 if(goal.kind==='wave'&&s.minute>=goal.at)return 'wave';
 if(goal.kind==='watch'){
  if(findDeparture(s.rail,goal.serviceId,goal.scheduled))return 'watch';
  if(!s.rail.services.some(v=>v.id===goal.serviceId&&v.enabled)&&!s.rail.trips.some(t=>t.service.id===goal.serviceId))return 'timeout';
 }
 if(goal.kind==='occasion'&&s.minute>=goal.at)return 'occasion';
 if(goal.kind==='departure'&&s.rail.completed>goal.completed)return 'departure';
 if(goal.kind==='renewal'&&s.regional.contracts.some(c=>c.id===goal.contractId&&c.renewalOffer?.status==='pending'))return 'renewal';
 if(s.minute>=goal.deadline)return 'timeout';
}
