import {seasonRate} from './season.ts';
import type {Passenger,PassengerWorld} from './passengers.ts';
import {chooseAlternative} from './passenger-life.ts';
import {identityTicket} from './station-identity.ts';
import {shiftHelp} from './shift-stories.ts';
import {journeyCost} from './balancing.ts';
import {allowsPassengers,type Service} from './railway.ts';
import type {State} from './state.ts';

// At busy desks, prepare forms in line. Machines already have a fixed throughput.
export function ticketBoost(w:PassengerWorld,now:number,queue:number,machine:boolean){
 return seasonRate(w.progress,now,machine)*(shiftHelp(w,now)?1.25:1)*identityTicket(w.progress?.book?.city,now)*
  (machine||!w.rail.completed?1:1+Math.max(0,Math.min(6,queue-3))*.09);
}

// Only reroute unissued fares. Keep the original miss in that train's statistics.
export function standby(w:PassengerWorld,p:Passenger,now:number){
 if(p.ticket||p.family||p.regular!==undefined||p.companion||p.retried||p.personality==='impatient')return false;
 const candidate={...p,phase:'ticket' as const,serviceProgress:0,lastRouteChoice:undefined,events:[...(p.events??[])]};
 chooseAlternative(w,candidate,now);
 if(candidate.scheduled<=p.scheduled)return false;
 Object.assign(p,candidate,{retried:true,missReason:undefined,missAt:undefined,emotion:'ticket_need',queueSince:now});
 return true;
}

export function expansionRisk(s:State,v:Omit<Service,'id'>,id?:number){
 const nearby=s.rail.services.filter(o=>o.id!==id&&o.enabled&&!o.pass&&allowsPassengers(o)&&
  o.days.some(d=>v.days.includes(d))&&Math.abs(v.minute-o.minute)<60).length;
 const desks=s.items.filter(a=>a.kind==='ticketMachine').length+
  Math.min(s.items.filter(a=>a.kind==='ticket').length,s.staff.employees.filter(e=>e.role==='ticket').length);
 const cost=v.owner==='owned'?journeyCost({...v,id:id??0},s.progress.research.includes('rail')):0;
 const reserve=s.staff.employees.reduce((sum,e)=>sum+e.wage,0)+cost;
 return {cost,reserve,low:s.money<reserve,crowded:!v.pass&&allowsPassengers(v)&&nearby>=desks};
}
