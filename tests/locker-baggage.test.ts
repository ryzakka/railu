import test from 'node:test';
import assert from 'node:assert/strict';
import {build,fresh,migrate,move} from '../src/state.ts';
import {tickPassengers,type Passenger} from '../src/passengers.ts';
import {serviceOccupancy,serviceSpecs} from '../src/station-services.ts';

function traveler(id:number):Passenger{
 const pos={x:35,y:15};
 return {id,appearance:'tourist_woman',kind:'departure',personality:'punctual',
  destination:'Kirana',serviceId:1,scheduled:432,phase:'wait',pos,prev:pos,dir:'north',
  path:[],routeVersion:'',ticket:true,paid:6,serviceProgress:0,satisfaction:85,hunger:10,
  fatigue:30,thirst:10,budget:90,emotion:'waiting',seated:false,walked:false,spawned:360};
}

test('a traveler stores and retrieves baggage within an ordinary ticketed wait',()=>{
 const s=fresh();
 const service={...s.rail.services[0],id:1,minute:432,days:[],pass:false};
 s.rail.services=[service];
 assert.ok(build(s,'lockerSmall',35,14));
 const bank=s.items.at(-1)!;
 const p=traveler(951);
 s.passengers.people=[p];
 const money=s.money;
 tickPassengers(s,363);
 assert.equal(p.lockerId,bank.id);
 assert.equal(s.money,money+5);
 assert.equal(move(s,bank.id,33,14),false);
 const restored=migrate(structuredClone(s))!;
 restored.rail.services=[service];
 tickPassengers(restored,400);
 const loaded=restored.passengers.people[0];
 assert.equal(loaded.lockerId,undefined);
 assert.ok(loaded.events?.some(e=>e.reason==='baggage_retrieved'));
 assert.equal(restored.money,money+5);
 assert.equal(restored.staff.facilityUses?.lockerDecor,1);
 restored.rail.trips=[{id:702,service,scheduled:432,lane:1,phase:'stopped',since:432}];
 restored.passengers.arrivalDone['1:432']=true;
 tickPassengers(restored,444);
 assert.ok(restored.passengers.history.some(row=>row.id===p.id&&row.outcome==='boarded'));
});

test('full compact banks reject new bags and a large bank exposes three service positions',()=>{
 const s=fresh();
 s.rail.services=[{...s.rail.services[0],id:1,days:[]}];
 assert.ok(build(s,'lockerSmall',35,14));
 const compact=s.items.at(-1)!;
 const holders=Array.from({length:serviceSpecs.lockerSmall.capacity},(_,i)=>({...traveler(900+i),lockerId:compact.id,scheduled:900}));
 const next=traveler(951);
 s.passengers.people=[...holders,next];
 tickPassengers(s,363);
 assert.equal(serviceOccupancy(s.passengers.people,compact.id),3);
 assert.equal(next.lockerId,undefined);
 assert.ok(build(s,'lockerLarge',36,13));
 const large=s.items.at(-1)!;
 tickPassengers(s,368);
 assert.equal(next.lockerId,large.id);
 assert.equal(serviceSpecs.lockerLarge.capacity,9);
});
