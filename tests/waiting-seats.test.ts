import test from 'node:test';
import assert from 'node:assert/strict';
import {build,fresh,remove,move,migrate} from '../src/state.ts';
import {tickPassengers,type Passenger} from '../src/passengers.ts';
import {waitingSeatCells} from '../src/waiting-seats.ts';

const rider=(id:number,slot:number):Passenger=>{
 const pos={x:34+slot,y:16};
 return {id,appearance:'casual_man',kind:'departure',personality:'thrifty',destination:'Kirana',
  serviceId:1,scheduled:600,phase:'wait',pos,prev:pos,dir:'north',path:[],routeVersion:'',
  ticket:true,paid:5,serviceProgress:0,satisfaction:85,hunger:0,fatigue:70,thirst:0,budget:100,
  emotion:'waiting',seated:false,walked:false,spawned:360};
};

test('three waiting passengers occupy different slots and rest until departure approaches',()=>{
 const s=fresh();
 s.rail.services=[{...s.rail.services[0],id:1,days:[]}];
 assert.ok(build(s,'waitingSeatRow',34,14));
 const row=s.items.at(-1)!;
 row.variant=2;
 s.passengers.people=[rider(101,0),rider(102,1),rider(103,2)];
 tickPassengers(s,362);
 assert.deepEqual(s.passengers.people.map(p=>p.pos),waitingSeatCells(row));
 for(const p of s.passengers.people){
  assert.equal(p.seated,true);
  assert.ok(p.fatigue<70);
  assert.ok(p.satisfaction>85);
 }
 assert.equal(move(s,row.id,32,14),false);
 assert.equal(remove(s,row.id),false);
 const restored=migrate(structuredClone(s))!;
 assert.equal(restored.items.at(-1)?.variant,2);
 tickPassengers(restored,567);
 assert.ok(restored.passengers.people.every(p=>!p.seated));
 assert.ok(move(restored,row.id,32,14));
});

test('a single chair offers one resting spot to an arriving passenger',()=>{
 const s=fresh();
 s.rail.services=[];
 assert.ok(build(s,'waitingSeat',34,14));
 const arriving=rider(105,0);
 arriving.kind='arrival';
 arriving.localUntil=385;
 s.passengers.people=[arriving];
 tickPassengers(s,364);
 assert.equal(arriving.seated,true);
 assert.deepEqual(arriving.pos,{x:34,y:15});
 tickPassengers(s,415);
 assert.ok(s.passengers.history.some(p=>p.id===arriving.id&&p.outcome==='arrived'));
});
