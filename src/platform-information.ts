import {allowsPassengers,servicePlatform,trackOrder,type Rail,type Service,type Trip} from './railway.ts';
import {liveBoardTimes} from './train-board-times.ts';
import type {Cell} from './passengers.ts';

export type PlatformNotice={
 serviceId:number;
 scheduled:number;
 destination:string;
 arrival:number;
 platform?:number;
 phase:Exclude<Trip['phase'],'leaving'>|'scheduled';
};

export function platformBoardApproach(board:Cell&{kind?:string}):Cell{
 return {x:board.x+(board.kind==='informationKiosk'?0:1),y:board.y+1};
}

function notice(rail:Rail,service:Service,scheduled:number,minute:number,trip?:Trip):PlatformNotice{
 const lane=trip?.lane||trackOrder(rail,service)[0];
 const platform=lane?servicePlatform(rail,service,lane)?.id:undefined;
 return {
  serviceId:service.id,scheduled,destination:service.to,platform,
  arrival:trip?liveBoardTimes(trip,minute).arrival:scheduled,
  phase:trip&&trip.phase!=='leaving'?trip.phase:'scheduled',
 };
}

function passengerStop(service:Service){
 return allowsPassengers(service)&&!service.pass;
}

export function platformNotices(rail:Rail,minute:number){
 const rows:PlatformNotice[]=[];
 const trips=new Set(rail.trips.map(trip=>trip.service.id+':'+trip.scheduled));
 for(const trip of rail.trips){
  if(trip.phase!=='leaving'&&passengerStop(trip.service))rows.push(notice(rail,trip.service,trip.scheduled,minute,trip));
 }
 const day=Math.floor(minute/1440);
 for(const service of rail.services){
  if(!service.enabled||!passengerStop(service))continue;
  for(const d of [day,day+1]){
   const at=d*1440+service.minute;
   if(at<minute||!service.days.includes((d%7+7)%7)||trips.has(service.id+':'+at))continue;
   rows.push(notice(rail,service,at,minute));
  }
 }
 return rows.sort((a,b)=>(Number(b.phase==='stopped')-Number(a.phase==='stopped'))||a.arrival-b.arrival||a.serviceId-b.serviceId)
  .slice(0,6);
}

export function platformNoticeTime(arrival:number,reference:number){
 const dayOffset=Math.floor(arrival/1440)-Math.floor(reference/1440);
 const at=(Math.floor(arrival)%1440+1440)%1440;
 const time=String(Math.floor(at/60)).padStart(2,'0')+':'+String(at%60).padStart(2,'0');
 return dayOffset>0?time+' +'+dayOffset:time;
}
