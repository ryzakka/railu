import type {Rail, Service, Trip} from './railway.ts';

export const missCauses=['ticket_queue','ticket_pending','ticket_unavailable','capacity','platform_access','boarding_time','cancelled'] as const;
export type MissCause=typeof missCauses[number];
export type MissSummary=Partial<Record<MissCause,number>>;

export type DepartureReport={
 serviceId:number;
 name:string;
 to:string;
 scheduled:number;
 at:number;
 platform?:number;
 boarded:number;
 misses:MissSummary;
 ticketPoint?:number;
 passengerService:boolean;
 delay?:number;
};

export const occurrenceKey=(serviceId:number,scheduled:number)=>`${serviceId}:${scheduled}`;

export function saveDeparture(
 rail:Rail,trip:Pick<Trip,'scheduled'|'passengerMisses'|'ticketPoint'>&{service:Pick<Service,'id'|'name'|'to'>},
 at:number,boarded=0,platform?:number,delay?:number,passengerService=false,
){
 const {service,scheduled,passengerMisses,ticketPoint}=trip;
 const report:DepartureReport={
  serviceId:service.id,name:service.name,to:service.to,scheduled,at,
  boarded,misses:{...passengerMisses},passengerService,
  ...(platform===undefined?{}:{platform}),
  ...(ticketPoint===undefined?{}:{ticketPoint}),
  ...(delay===undefined?{}:{delay}),
 };
 const reports=rail.departures??=[];
 reports.push(report);
 if(reports.length>60)reports.shift();
 return report;
}

export function findDeparture(rail:Rail,serviceId:number,scheduled:number){
 return rail.departures?.find(report=>report.serviceId===serviceId&&report.scheduled===scheduled);
}

export function recordMiss(rail:Rail,trip:Trip|undefined,service:Pick<Service,'id'|'name'|'to'>,scheduled:number,at:number,cause:MissCause,ticketPoint?:number){
 if(trip?.phase==='leaving'){
  const misses=trip.passengerMisses??={};
  misses[cause]=(misses[cause]??0)+1;
  if(ticketPoint!==undefined)trip.ticketPoint??=ticketPoint;
  return;
 }
 const report=findDeparture(rail,service.id,scheduled)??saveDeparture(rail,{service,scheduled},at,0,undefined,undefined,true);
 report.misses[cause]=(report.misses[cause]??0)+1;
 if(ticketPoint!==undefined)report.ticketPoint??=ticketPoint;
}

export function recentDepartures(rail:Rail,now:number){
 return (rail.departures??[]).filter(report=>report.at>=now-1440).sort((a,b)=>b.at-a.at);
}

export function missedCount(report:Pick<DepartureReport,'misses'>){
 return missCauses.reduce((sum,cause)=>sum+(report.misses[cause]??0),0);
}
