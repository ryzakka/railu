import type {State} from './state.ts';
import type {City} from './regional.ts';
import type {Rail,Service} from './railway.ts';
export type Programme='visitors'|'connection'|'parcels';
export type Outpost={level:number;programme:Programme;opened:number};
export type Journey={name:string;to:string;sent:number;until:number;operator?:number;service:number};
export function departed(r:Rail,v:Service,now:number){
 const runs=r.enRoute??=[];
 runs.push({name:v.name,to:v.to,sent:now,until:now+Math.max(1,v.travel),operator:v.contractId,service:v.id});
}
export function travelPosition(j:Journey,now:number){
 return Math.max(0,Math.min(1,(now-j.sent)/(j.until-j.sent)));
}
export const linked=(s:State,name:string)=>s.rail.services.filter(v=>v.enabled&&(v.to===name||v.from===name));
export function officeCost(c:City){
 return [550,950,1450][c.outpost?.level??0];
}
export function invest(s:State,name:string,expected:number){
 const city=s.regional.cities.find(c=>c.name===name);
 if(!city||s.progress.level<2||!linked(s,name).length||(city.outpost?.level??0)!==expected)return false;
 const cost=officeCost(city);
 if(!cost||s.money<cost)return false;
 s.money-=cost;
 const office=city.outpost??={level:0,opened:s.minute,programme:'visitors'};
 office.level++;
 return true;
}
export function chooseProgramme(c:City,programme:Programme){
 if(!c.outpost||!['visitors','connection','parcels'].includes(programme))return false;
 c.outpost.programme=programme;return true;
}
export function benefit(c:City|undefined,kind:Programme){
 return c?.outpost?.programme===kind?c.outpost.level:0;
}
export function connections(cities:City[]|undefined,to:string,wait:number){
 return wait>=100-15*benefit(cities?.find(c=>c.name===to),'connection')&&wait<=240;
}
