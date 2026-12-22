import type {DistrictPlan} from './districts.ts';
import {allowsPassengers,type Service} from './railway.ts';

export type Feeder='auto'|'homes'|'junction'|'off';
export function feederRoute(plan:DistrictPlan|undefined,at:number){
 if(!plan||plan.feeder==='off')return;
 const m=at%1440;
 if(m<360||m>=1260)return;
 const peak=m<540||m>=960&&m<1140;
 const route=plan.feeder==='homes'||plan.feeder==='junction'?plan.feeder:peak?'homes':'junction';
 if(!plan.levels[route])return;
 return route;
}

// One minibus per stopping passenger service, dropping off an hour before arrival.
export function approachingBus(plan:DistrictPlan|undefined,services:Service[],now:number){
 if(!plan)return;
 for(const v of services){
  if(!v.enabled||v.pass||!allowsPassengers(v))continue;
  const at=Math.floor(now/1440)*1440+v.minute;
  const t=now-at+60;
  if(t< -12||t>=5||!v.days.includes(Math.floor(at/1440)%7))continue;
  const route=feederRoute(plan,at);
  if(route)return {route,t,at};
 }
}
