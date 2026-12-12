import test from 'node:test';
import assert from 'node:assert/strict';
import {build,fresh,migrate,valid} from '../src/state.ts';
import {tickPassengers,type Passenger} from '../src/passengers.ts';

const passenger=(id:number,x:number,budget=100):Passenger=>{
 const pos={x,y:15};
 return {id,appearance:'casual_man',kind:'departure',personality:'thrifty',destination:'Kirana',
  serviceId:1,scheduled:420,phase:'ticket',pos,prev:pos,dir:'north',path:[],routeVersion:'',
  ticket:false,paid:0,serviceProgress:0,satisfaction:85,hunger:0,thirst:0,fatigue:20,budget,
  emotion:'ticket_need',seated:false,walked:false,spawned:360};
};

test('a self-service machine issues one ticket at a time, charging normal fares and allowing boarding',()=>{
 const s=fresh();
 const service={...s.rail.services[0],id:1,owner:'owned' as const,minute:420,days:[],pass:false,fare:19};
 s.rail.services=[service];
 s.staff.employees=s.staff.employees.filter(e=>e.role!=='ticket');
 assert.ok(build(s,'ticketGate',40,20));
 assert.ok(build(s,'ticketMachine',34,14));
 const machine=s.items.at(-1)!;
 const a=passenger(901,34),b=passenger(902,33);
 s.passengers.people=[a,b];
 const money=s.money;
 tickPassengers(s,361);
 assert.equal(a.counter,machine.id);
 assert.equal(b.counter,machine.id);
 assert.equal(a.ticket,false);
 tickPassengers(s,362);
 assert.equal(a.ticketSource,'machine');
 assert.equal(b.ticket,false);
 assert.equal(s.money,money+19);
 assert.ok(a.events?.some(e=>e.reason==='ticket_machine_purchased'));
 tickPassengers(s,366);
 assert.equal(b.ticketSource,'machine');
 assert.equal(s.passengers.ticketRevenue,38);
 assert.equal(s.money,money+38);
 const restored=migrate(structuredClone(s))!;
 assert.equal(restored.passengers.people[0].ticketSource,'machine');
 restored.rail.trips=[{id:721,service,scheduled:420,lane:1,phase:'stopped',since:420}];
 restored.passengers.arrivalDone['1:420']=true;
 tickPassengers(restored,444);
 for(const id of [a.id,b.id])assert.ok(restored.passengers.history.some(p=>p.id===id&&p.outcome==='boarded'));
 assert.equal(restored.passengers.ticketRevenue,38);
});

test('a machine needs a reachable purchase spot and follows normal fare limits',()=>{
 const s=fresh();
 const v={...s.rail.services[0],id:1,owner:'owned' as const,minute:420,days:[],fare:70};
 s.rail.services=[v];
 assert.equal(valid(s,'ticketMachine',40,19),false);
 assert.ok(build(s,'ticketMachine',34,14));
 const p=passenger(901,34,10);
 s.passengers.people=[p];
 const before=s.money;
 tickPassengers(s,362);
 assert.equal(p.ticket,false);
 assert.equal(p.paid,0);
 assert.equal(s.money,before);
});
