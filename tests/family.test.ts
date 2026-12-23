import test from 'node:test';
import assert from 'node:assert/strict';
import {fresh,advance,migrate,remove} from '../src/state.ts';
import {familySlice,relative,canTicketPair} from '../src/family.ts';
import {capacity} from '../src/railway.ts';

function trip(){
 const s=fresh();
 s.progress.level=2;
 s.rail.services=[{...s.rail.services[0],minute:480}];
 return s;
}

test('family slices preserve demand, including small and crowded trains',()=>{
 for(let target=1;target<=260;target++){
  const waves=Array.from({length:21},(_,i)=>familySlice(target,84-i*3));
  assert.equal(waves.reduce((n,w)=>n+w.count,0),target);
  assert.equal(waves.filter(w=>w.pair).length,Number(target>=2));
 }
});
test('a parent and child queue together, buy two tickets and board on the same tick after reload',()=>{
 const s=trip();
 advance(s,23,1);
 const parent=s.passengers.people.find(p=>p.family?.role==='parent')!;
 const child=relative(parent,s.passengers)!;
 assert.equal(parent.counter,child.counter);
 const resumed=migrate(structuredClone(s))!;
 advance(resumed,57,1);
 const pair=resumed.passengers.history.filter(h=>h.family);
 assert.equal(pair.length,2);
 assert.equal(pair[0].at,pair[1].at);
 assert.ok(pair.every(h=>h.outcome==='boarded'));
 assert.equal(resumed.passengers.familiesBoarded,1);
 assert.ok(resumed.passengers.tickets>=2);
});
test('one remaining seat cannot split a party or charge a partial fare',()=>{
 const s=trip();
 advance(s,23,1);
 const [parent,child]=s.passengers.people;
 const v=s.rail.services[0];
 s.passengers.tripBoarded[v.id+':480']=capacity(v.cars)-1;
 assert.equal(canTicketPair(s.passengers,parent,child,v),false);
 advance(s,15,1);
 assert.ok([parent,child].every(p=>!p.ticket&&!p.paid));
});
test('families with no ticket counter miss together and leave once',()=>{
 const s=trip();
 remove(s,1);
 advance(s,155,1);
 assert.equal(s.passengers.familiesMissed,1);
 assert.equal(s.passengers.history.filter(h=>h.family&&h.outcome==='missed').length,2);
 assert.equal(s.passengers.familiesBoarded??0,0);
});

test('an owned train collects two fares and reserves two class seats for one family',()=>{
 const s=trip();
 const service=s.rail.services[0];
 service.owner='owned';
 service.fare=10;
 service.cars=['economy'];
 advance(s,34,1);
 const family=s.passengers.people.filter(p=>p.family);
 assert.equal(family.length,2);
 assert.ok(family.every(p=>p.ticket&&p.ticketClass==='economy'&&p.paid===10));
 assert.equal(s.passengers.classTickets![service.id+':480:economy'],s.passengers.tickets);
 assert.equal(s.passengers.ticketRevenue,s.passengers.people.reduce((n,p)=>n+(p.paid??0),0));
});
