import test from 'node:test';
import assert from 'node:assert/strict';
import {buyFleet,buyUnit,initialRail,tickRail,unitOwner,type Wallet} from '../src/railway.ts';
import {activateDepot,layoutDepot,couplingPoses,planCoupling,startCoupling,cancelAssembly,shuntParking,unitReady,sellUnit,depotLeadBusy} from '../src/depot.ts';
function yard(){
 const w:Wallet={rail:initialRail(360),money:100000};
 const r=w.rail;
 buyFleet(w,'Kenanga',['economy','business'],'green_gold');
 const f=r.fleet[0];
 r.services=[{...r.services[0],name:'Kenanga',owner:'owned',fleetId:f.id,cars:[...f.cars],minute:900,days:[0],usage:'passenger'}];
 const d=activateDepot(r);
 const op={kind:'detach' as const,unit:f.unitIds![1],slot:1};
 return {w,r,f,d,op};
}
test('remove the first car, save during the move and couple the same car back at the tail',()=>{
 const {w,r,f,d,op}=yard();
 const before=[...f.unitIds!];
 const b=layoutDepot(r).berths[0];
 assert.ok(startCoupling(w,f.id,op));
 assert.ok(depotLeadBusy(r,r.lastTick));
 assert.equal(d.job!.total,24);
 assert.equal(shuntParking(r,f.id,2),false);
 assert.equal(unitReady(r,op.unit),false);
 for(let i=0;i<12;i++){
  const poses=couplingPoses(r,b,r.lastTick+.5);
  assert.equal(poses.size,3);
  for(const p of poses.values())assert.ok(Number.isFinite(p.x+p.y+p.angle));
  assert.equal(poses.get(before[0])!.y,b.row);
  tickRail(w,r.lastTick+1);
 }
 assert.deepEqual(f.unitIds,before);
 const saved:Wallet=JSON.parse(JSON.stringify(w));
 tickRail(saved,384);
 const rail=saved.rail,train=rail.fleet[0];
 assert.equal(rail.depot!.lastCoupling?.result,'done');
 assert.equal(unitOwner(rail,op.unit),undefined);
 assert.deepEqual(rail.services[0].cars,['business']);
 assert.ok(startCoupling(saved,f.id,{kind:'attach',slot:2,unit:op.unit}));
 assert.equal(sellUnit(saved,op.unit),false);
 assert.equal(rail.depot!.job!.total,8);
 tickRail(saved,392);
 assert.deepEqual(train.unitIds,[before[0],before[2],before[1]]);
 assert.deepEqual(rail.services[0].cars,['business','economy']);
 assert.deepEqual(rail.services[0].carLiveries,train.carLiveries);
 assert.deepEqual(layoutDepot(rail).overflow,[]);
 assert.equal(unitOwner(rail,op.unit)?.id,f.id);
 assert.equal(startCoupling(saved,f.id,{kind:'attach',slot:1,unit:op.unit}),false);
});
test('cancel or lose a technician during shunting without affecting the consist',()=>{
 const {w,r,f,d,op}=yard();
 assert.ok(startCoupling(w,f.id,op));
 tickRail(w,370);
 assert.ok(cancelAssembly(r));
 assert.ok(unitReady(r,op.unit));
 assert.equal(d.lastCoupling?.result,'cancelled');
 assert.ok(startCoupling(w,f.id,op));
 w.staff={employees:[]} as unknown as Wallet['staff'];
 tickRail(w,380);
 assert.equal(d.lastCoupling?.result,'interrupted');
 assert.equal(d.job,undefined);
 assert.equal(depotLeadBusy(r,380),false);
 assert.deepEqual(f.cars,['economy','business']);
});
test('guard the locomotive, slot, passengers, impending services, fleet and last car',()=>{
 const {w,r,f,op}=yard();
 const denied=(code:string)=>assert.equal((planCoupling(w,f.id,op) as {issue:{code:string}}).issue.code,code);
 assert.equal(startCoupling(w,f.id,{...op,slot:0,unit:f.unitIds![0]}),false);
 assert.equal(startCoupling(w,f.id,{...op,slot:2}),false);
 r.services[0].minute=468;
 denied('schedule');
 r.services[0].minute=900;
 w.passengers={people:[{serviceId:r.services[0].id,kind:'departure',phase:'wait'}]};
 denied('schedule');
 delete w.passengers;
 r.away[f.id]=390;
 denied('fleet-busy');
 delete r.away[f.id];
 assert.ok(startCoupling(w,f.id,op));
 tickRail(w,384);
 assert.equal(startCoupling(w,f.id,{...op,unit:f.unitIds![1]}),false);
});
test('no room to release a car when storage is full',()=>{
 const {w,r,f,op}=yard();
 for(let i=0;i<10;i++)assert.ok(buyUnit(w,'economy','green_gold'));
 tickRail(w,480);
 assert.deepEqual(planCoupling(w,f.id,op),{issue:{code:'storage'}});
});

test('middle insertion stages the rear section and keeps every car visible on both legs',()=>{
 const {w,r,f,d}=yard();
 assert.ok(buyUnit(w,'executive','green_gold'));
 tickRail(w,372);
 const unit=r.units!.at(-1)!.id;
 const op={kind:'attach' as const,unit,slot:1};
 const original=[...f.unitIds!];
 const berth=layoutDepot(r).berths.find(b=>b.fleetId===f.id)!;
 assert.ok(startCoupling(w,f.id,op));
 assert.equal(d.job!.total,24);
 for(let i=0;i<24;i++){
  const poses=couplingPoses(r,berth,r.lastTick+.5);
  assert.equal(poses.size,4);
  assert.equal(poses.get(original[0])!.y,berth.row);
  const a=poses.get(original[1])!,b=poses.get(original[2])!;
  if(i>=8&&i<16)assert.ok(a.y<berth.row);
  assert.ok(Math.hypot(b.x-a.x,b.y-a.y)>6);
  tickRail(w,r.lastTick+1);
 }
 assert.deepEqual(f.unitIds,[original[0],unit,...original.slice(1)]);
 assert.deepEqual(r.services[0].cars,['executive','economy','business']);
 assert.equal(r.units!.length,4);
});
