import type {State} from './state.ts';
import {occurrenceKey} from './departure-report.ts';
import {servicePlatform,type Service} from './railway.ts';

// A lower-bound travel estimate, never a reservation or a change of route.
export function liveCounts(s:State,v:Service,at:number,lane:number|undefined,departure?:number){
 const platform=lane===undefined?undefined:servicePlatform(s.rail,v,lane);
 const boarded=s.passengers.tripBoarded[occurrenceKey(v.id,at)]??0;
 const counters=new Map<number,number>();
 let tickets=0,hall=0,waiting=0,risk=0;
 for(const p of s.passengers.people){
  if(p.serviceId!==v.id||p.scheduled!==at||p.kind==='arrival'||p.kind==='visitor'||p.phase==='exit')continue;
  const dy=platform?Math.abs(platform.row-2-p.pos.y):0;
  if(!p.ticket){
   tickets++;
   if(p.counter!==undefined)counters.set(p.counter,(counters.get(p.counter)??0)+1);
  }else if(platform&&dy===0&&p.phase==='platform')waiting++;
  else hall++;
  if(departure!==undefined&&departure>s.minute&&departure-s.minute<=dy+(p.ticket?2:6))risk++;
 }
 const counter=[...counters].sort((a,b)=>b[1]-a[1])[0]?.[0];
 return {boarded,tickets,hall,waiting,risk,counter,total:boarded+tickets+hall+waiting};
}
