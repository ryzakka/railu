import assert from 'node:assert/strict';
import test from 'node:test';
import {activateDepot,depotEnd,layoutDepot,queueAssembly,queueAssemblyIssue} from '../src/depot.ts';
import {findPath,topology,entrance} from '../src/passengers.ts';
import {addLane,addService,buyFleet,buyUnit,editSchedule,initialRail,length,setPlatform,setPlatformUsage,shortenPlatform,tickRail,type Car,type Service,type Wallet} from '../src/railway.ts';
import {freshGame,migrate} from '../src/state.ts';

const cars:Car[]=['economy','business','commuter','economy','executive'];

test('the depot can assemble and park one locomotive with five cars',()=>{
 const w:Wallet={money:50000,rail:initialRail(360)};
 w.rail.services=[];
 activateDepot(w.rail);
 assert.ok(buyUnit(w,'heritage_diesel','green_gold'));
 for(const car of [...cars,'freight'] as Car[])assert.ok(buyUnit(w,car,'green_gold'));
 tickRail(w,450);
 const ids=w.rail.units!.map(unit=>unit.id);
 assert.equal(queueAssemblyIssue(w,'Terlalu panjang',ids)?.code,'cars');
 assert.ok(queueAssembly(w,'Lintas Utama',ids.slice(0,6)));
 tickRail(w,510);
 const train=w.rail.fleet[0];
 assert.deepEqual(train.cars,cars);
 assert.deepEqual(train.unitIds,ids.slice(0,6));
 const berth=layoutDepot(w.rail).berths.find(b=>b.fleetId===train.id)!;
 assert.equal(berth.length,68);
 assert.equal(berth.x+berth.length,depotEnd);
 assert.equal(layoutDepot(w.rail).overflow.length,0);
});

test('the full train can be purchased, scheduled and operated when a compatible platform fits',()=>{
 const rail=initialRail(360),w:Wallet={money:50000,rail};
 const [starter]=rail.services;
 rail.services=[];
 activateDepot(rail);
 assert.equal(buyFleet(w,'Terlalu panjang',[...cars,'freight'],'green_gold'),false);
 assert.ok(buyFleet(w,'Lintas Utama',cars,'green_gold'));
 const f=rail.fleet[0];
 const draft:Omit<Service,'id'>={...starter,owner:'owned',fleetId:f.id,cars,preferred:0,minute:430};
 assert.equal(addService(w,draft),false);
 assert.ok(addLane(w));
 assert.ok(setPlatform(w,2,68));
 assert.equal(length(cars),rail.lanes[1].platform);
 assert.ok(addService(w,draft));
 assert.equal(setPlatformUsage(w,2,'cargo'),false);
 const service=rail.services[0];
 assert.ok(editSchedule(w,service.id,{preferred:2,trackPolicy:'fixed'}));
 assert.equal(shortenPlatform(w,2,64),false);
 tickRail(w,430);
 assert.equal(rail.trips[0]?.phase,'stopped');
 assert.equal(rail.trips[0]?.lane,2);
 assert.equal(rail.trips[0]?.service.cars.length,5);
 tickRail(w,480);
 assert.equal(rail.completed,1);
});

test('extended platform ends are connected to the concourse for existing saves',()=>{
 const old=freshGame('Stasiun Lama');
 const s=migrate(structuredClone(old))!;
 assert.equal(s.rail.lanes[0].platform,48);
 s.money=50000;
 assert.ok(addLane(s));
 assert.ok(setPlatform(s,1,68));
 assert.ok(setPlatform(s,2,68));
 const nav=topology(s);
 for(const y of [23,28]){
  for(const x of [8,75])assert.ok(findPath(nav,entrance,{x,y}),`platform end at ${x},${y}`);
  for(const x of [7,76])assert.equal(nav.walkable({x,y}),false);
 }
});
