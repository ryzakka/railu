import test from 'node:test';
import assert from 'node:assert/strict';
import {build,fresh,migrate,move,valid} from '../src/state.ts';
import {tickPassengers,type Passenger} from '../src/passengers.ts';
import {ticketGateOpen} from '../src/ticket-gates.ts';

const rider=(id:number,x:number,ticket=true):Passenger=>{
 const pos={x,y:18};
 return {id,appearance:'casual_man',kind:'departure',personality:'thrifty',destination:'Kirana',
  serviceId:1,scheduled:380,phase:'wait',pos,prev:pos,dir:'south',path:[],routeVersion:'',
  ticket,paid:ticket?10:0,serviceProgress:0,satisfaction:85,hunger:0,fatigue:20,budget:90,
  emotion:'waiting',seated:false,walked:false,spawned:360};
};

test('the two gate lanes scan paid passengers and leave their original fares intact',()=>{
 const s=fresh();
 const service={...s.rail.services[0],id:1,days:[],pass:false};
 s.rail.services=[service];
 assert.equal(build(s,'ticketGate',36,19),false);
 assert.ok(build(s,'ticketGate',40,20));
 const gate=s.items.at(-1)!;
 assert.equal(valid(s,'bench',40,19),false);
 assert.equal(ticketGateOpen(gate,[]),false);
 const a=rider(101,40),b=rider(102,41),unpaid=rider(103,39,false);
 s.passengers.people=[a,b,unpaid];
 const cash=s.money;
 tickPassengers(s,364);
 assert.ok(a.events?.some(e=>e.reason==='ticket_gate_checked'));
 assert.ok(b.events?.some(e=>e.reason==='ticket_gate_checked'));
 assert.equal(a.gatePass,'1:380');
 assert.equal(b.gatePass,'1:380');
 assert.equal(unpaid.gatePass,undefined);
 assert.equal(unpaid.phase,'ticket');
 assert.equal(s.money,cash);
 const restored=migrate(structuredClone(s))!;
 assert.equal(restored.passengers.people.find(p=>p.id===a.id)?.gatePass,a.gatePass);
 s.rail.trips=[{id:700,service,scheduled:380,lane:1,phase:'stopped',since:380}];
 s.passengers.arrivalDone['1:380']=true;
 tickPassengers(s,405);
 assert.ok(s.passengers.history.some(p=>p.id===a.id&&p.outcome==='boarded'));
 assert.ok(s.passengers.history.some(p=>p.id===b.id&&p.outcome==='boarded'));
 assert.ok(!s.passengers.history.some(p=>p.id===unpaid.id&&p.outcome==='boarded'));
});

test('an arriving passenger opens the gate when walking out and needs no additional check',()=>{
 const s=fresh();
 s.rail.services=[];
 assert.ok(build(s,'ticketGate',40,20));
 const gate=s.items.at(-1)!;
 const arrival=rider(101,40);
 arrival.kind='arrival';arrival.phase='exit';arrival.pos={x:40,y:22};arrival.prev=arrival.pos;
 s.passengers.people=[arrival];
 let opened=false;
 for(let minute=361;minute<=388;minute++){
  tickPassengers(s,minute);
  if(ticketGateOpen(gate,s.passengers.people))opened=true;
 }
 assert.equal(opened,true);
 assert.equal(arrival.gatePass,undefined);
 assert.ok(s.passengers.history.some(p=>p.id===arrival.id&&p.outcome==='arrived'));
 assert.equal(ticketGateOpen(gate,s.passengers.people),false);
});

test('a waiting seat may be near the gate while leaving both approaches clear',()=>{
 const s=fresh();
 assert.ok(build(s,'waitingSeat',40,18));
 assert.equal(build(s,'ticketGate',40,20),false);
 const chair=s.items.at(-1)!;
 assert.ok(build(s,'waitingSeat',43,18));
 assert.ok(move(s,chair.id,39,18));
 assert.ok(build(s,'ticketGate',40,20));
 assert.equal(valid(s,'waitingSeatRow',39,18),false);
});
