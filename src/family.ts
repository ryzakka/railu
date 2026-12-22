import {spawnSlice} from './balancing.ts';
import {availableClass,isLocal} from './passenger-life.ts';
import type {Passenger,PassengerState} from './passengers.ts';
import {capacity,type Service} from './railway.ts';

export type Relative={soldOut?:boolean;role:'parent'|'child';other:number};

// Bring the first two existing riders in on the same tick. The sum of
// the 21 slices and the total number of fares stay unchanged.
export function familySlice(target:number,lead:number){
 const count=spawnSlice(target,lead);
 const after=Math.floor((87-lead)*target/63);
 const before=after-count;
 if(target<2||before>=2)return {count,pair:false};
 return after<2?{count:0,pair:false}:{count:after,pair:true};
}

export function linkFamily(parent:Passenger,child:Passenger){
 parent.family={role:'parent',other:child.id};
 child.family={role:'child',other:parent.id};
 parent.appearance=parent.id%2?'parent_man':'parent_woman';
 child.appearance=parent.id%3?'child_boy':'child_girl';
}

export function relative(p:Passenger,ps:PassengerState){
 if(!p.family)return;
 return ps.people.find(q=>q.id===p.family?.other&&q.family?.other===p.id&&
  q.serviceId===p.serviceId&&q.scheduled===p.scheduled);
}

// Reserve in a scratch ledger first so the first fare is never charged
// if the second rider cannot buy a ticket.
export function canTicketPair(ps:PassengerState,a:Passenger,b:Passenger,v:Service){
 if(a.ticket||b.ticket||b.phase!=='ticket')return false;
 const key=v.id+':'+a.scheduled;
 if(v.owner==='external'){
  const sold=ps.people.filter(q=>q.ticket&&!isLocal(q)&&q.phase!=='exit'&&q.serviceId===v.id&&q.scheduled===a.scheduled).length;
  return sold+(ps.tripBoarded[key]??0)+2<=capacity(v.cars)&&Math.min(a.budget,b.budget)>=v.fare;
 }
 const cls=availableClass(ps,a,v,a.scheduled);
 if(!cls)return false;
 const ledger={...ps.classTickets};
 ledger[key+':'+cls]=(ledger[key+':'+cls]??0)+1;
 return !!availableClass({...ps,classTickets:ledger},b,v,b.scheduled);
}
