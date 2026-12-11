import {nextArrival} from './game-flow.ts';
import {allowsPassengers,movement,plannedLane} from './railway.ts';
import {offerEligibility,type ContractWindow} from './regional.ts';
import type {State} from './state.ts';

export const openingCatalogRoute='region:1:opening';

export function firstContractTripCompleted(s:State){
  if((s.progress.campaign?.completedStages??0)>0)return true;
  const passengerIds=new Set(s.regional.contracts.filter(c=>c.category!=='freight').map(c=>c.id));
  return s.regional.contracts.some(c=>passengerIds.has(c.id)&&(c.performance?.completedTrips??0)>0)
    || (s.rail.routeDays??[]).some(r=>r.completed>0&&r.contractId!==undefined&&passengerIds.has(r.contractId));
}

export function recommendedOpeningOffer(s:State){
  return s.regional.offers.find(o=>o.kind==='feeder'&&o.category==='passenger'
    &&o.windows.length===1&&o.windows[0].days.length===7&&offerEligibility(s,o).length===0);
}

export function openingArrivalTime(window:ContractWindow,minute:number,travelLead:number){
  const day=Math.floor(minute/1440);
  const earliest=Math.ceil((minute%1440+travelLead+6)/5)*5;
  const firstToday=Math.max(earliest,window.startMinute);
  if(window.days.includes(day%7)&&firstToday<=window.endMinute)return firstToday;
  return window.startMinute;
}

export function openingMission(s:State){
  if(s.progress.level>1||firstContractTripCompleted(s))return undefined;
  const contracts=s.regional.contracts.filter(c=>c.category!=='freight'&&(c.status==='setup'||c.status==='active'||c.status===undefined));
  const ids=new Set(contracts.map(c=>c.id));
  const serviceIds=new Set(contracts.flatMap(c=>c.serviceIds??(c.serviceId===undefined?[]:[c.serviceId])));
  const belongs=(v:State['rail']['services'][number])=>allowsPassengers(v)
    &&(serviceIds.has(v.id)||(v.contractId!==undefined&&ids.has(v.contractId)));
  const trip=s.rail.trips.filter(t=>belongs(t.service)).sort((a,b)=>a.scheduled-b.scheduled)[0];
  if(trip)return {step:'run' as const,phase:trip.phase,at:trip.scheduled,service:trip.service,
    lane:plannedLane(s.rail,trip.service,trip),tripId:trip.id,trip};
  const arrival=nextArrival(s.rail.services.filter(belongs),Math.floor(s.minute)+movement+1);
  if(arrival)return {step:'run' as const,phase:'upcoming' as const,...arrival,lane:plannedLane(s.rail,arrival.service)};
  for(const contract of contracts){
    const window=contract.status==='setup'&&contract.windows?.find(w=>contract.windowServiceIds?.[w.id]===undefined);
    if(window)return {step:'schedule' as const,route:`region:contract:${contract.id}:${window.id}:opening`,operator:contract.operatorName,window:window.label};
  }
  if(contracts.length)return {step:'schedule' as const,route:'rail:schedule'};
  return {step:'contract' as const,route:openingCatalogRoute};
}

export function busiestTicketQueue(s:State){
  const counters=new Map<number,number>();
  const ticketCounters=new Set(s.items.filter(item=>item.kind==='ticket').map(item=>item.id));
  for(const p of s.passengers.people){
    if(p.phase!=='ticket'||p.counter===undefined||!ticketCounters.has(p.counter))continue;
    counters.set(p.counter,(counters.get(p.counter)??0)+1);
  }
  let busiest:{counter:number;count:number}|undefined;
  for(const [counter,count] of counters){
    if(!busiest||count>busiest.count)busiest={counter,count};
  }
  return busiest;
}
