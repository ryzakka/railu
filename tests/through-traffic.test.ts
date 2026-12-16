import test from 'node:test';
import assert from 'node:assert/strict';
import {activateDepot} from '../src/depot.ts';
import {freshGame,advance,migrate,type State} from '../src/state.ts';
import {addLane,available,holdLane,initialRail,laneSignal,trackOrder,type Trip} from '../src/railway.ts';
import {trafficPlan,patterns,windowFor,prepareTraffic,visibleTrips,trafficTracks,trackBlock} from '../src/through-traffic.ts';
import {trainMotion,doorFrame} from '../src/train-motion.ts';
import {operatingReport} from '../src/finance.ts';

function station(){
 const s=freshGame();
 s.progress.level=2;
 return s;
}
function until(s:State,time:number){
 advance(s,(time-s.minute)/2,1);
}

test('traffic plan is stable, covers both directions and reserves scenic trains for weekends',()=>{
 const kinds=new Set<string>();
 for(let d=0;d<7;d++)for(let level=1;level<=6;level++){
  const normal=trafficPlan(d,level,'normal');
  assert.deepEqual(trafficPlan(d,level,'normal'),normal);
  const busy=trafficPlan(d,level,'busy'),quiet=trafficPlan(d,level,'quiet');
  assert.deepEqual([quiet.length,busy.length],[[3,5],[5,8],[8,12],[12,18],[18,24],[24,32]][level-1]);
  assert.ok(normal.length>quiet.length&&normal.length<busy.length);
  assert.equal(new Set(busy.map(x=>x.at)).size,busy.length);
  assert.equal(new Set(normal.map(x=>x.east)).size,2);
  for(const slot of busy){
   const w=windowFor(slot);
   assert.ok(w.start>=d*1440&&w.deadline+w.duration<(d+1)*1440);
   if(slot.kind==='heritage')assert.ok(d>=5);
   kinds.add(slot.kind);
  }
 }
 assert.deepEqual(kinds,new Set(Object.keys(patterns)));
 assert.equal(patterns.engine.cars.length,0);
 assert.ok(patterns.express.speed>patterns.goods.speed);
});

test('tutorial has no visiting trains or unearned fees, including after opening traffic settings',()=>{
 const s=freshGame();
 prepareTraffic(s,'busy');
 until(s,800);
 assert.equal(s.rail.traffic?.income,0);
 assert.equal(s.rail.traffic?.slots.length,0);
 assert.equal(visibleTrips(s.rail).length,0);
 s.progress.campaign={completedStages:1};
 until(s,801);
 assert.ok(s.rail.traffic!.slots.every(slot=>windowFor(slot).start>=801));
 assert.ok(s.rail.traffic!.slots.length);
});

test('automatic train reserves a bare track then releases it without boarding, cargo or mission credit',()=>{
 const s=station();
 assert.ok(addLane(s));
 const traffic=prepareTraffic(s);
 const slot=traffic.slots[0],w=windowFor(slot);
 until(s,w.start);
 const trip=traffic.active[0];
 assert.equal(trip.lane,2);
 assert.equal(laneSignal(s.rail,2),false);
 assert.equal(laneSignal(s.rail,1),true);
 assert.equal(s.rail.trips.length,0);
 assert.equal(visibleTrips(s.rail)[0],trip);
 const other:Trip={...trip,id:99,lane:0,phase:'waiting'};
 assert.equal(available(s,other,2),false);
 const at=trip.through.at;
 assert.equal(at,slot.at);
 assert.equal(trainMotion(trip,at).center,42);
 assert.equal(trainMotion(trip,at-1).velocity,trainMotion(trip,at+1).velocity);
 until(s,at+1);
 assert.equal(trip.phase,'leaving');
 assert.equal(doorFrame(trip,at+1),0);
 assert.deepEqual(Object.keys(s.passengers.tripBoarded),[]);
 assert.ok(!s.commerce.unloads?.length);
 const resumed=migrate(JSON.parse(JSON.stringify(s)))!;
 const events:number[]=[];
 advance(resumed,(trip.through.clear+1-resumed.minute)/2,1,undefined,undefined,e=>{if(e.kind==='transit')events.push(e.amount);});
 assert.deepEqual(events,[trip.service.fee]);
 assert.ok(laneSignal(resumed.rail,2));
 assert.equal(resumed.rail.traffic?.income,trip.service.fee);
 assert.equal(operatingReport(resumed)[0].transit,trip.service.fee);
 assert.equal(resumed.rail.completed,0);
 assert.equal(resumed.rail.fees,0);
 assert.equal(resumed.rail.missed,0);
 assert.equal(resumed.rail.traffic?.active.length,0);
});

test('manual permissions survive saves, obey red signals and fixed tracks, and expire without fines',()=>{
 const s=station();
 addLane(s);
 const a=prepareTraffic(s);
 a.mode='manual';
 const slot=a.slots[0],w=windowFor(slot);
 slot.track=1;
 assert.deepEqual(trafficTracks(s.rail,slot),[1]);
 until(s,slot.at);
 assert.equal(a.active.length,0);
 slot.permission='go';
 holdLane(s,1,true);
 until(s,slot.at+1);
 assert.equal(a.active.length,0);
 const next=migrate(structuredClone(s))!;
 const b=next.rail.traffic!;
 assert.equal(b.mode,'manual');
 holdLane(next,1,false);
 until(next,slot.at+2);
 assert.equal(b.active[0].lane,1);
 assert.equal(b.active[0].through.at,slot.at+2+w.lead);
 const other=b.slots[1];
 until(next,windowFor(other).deadline+1);
 assert.equal(other.result,'missed');
 assert.equal(next.rail.missed,0);
 assert.ok(b.income>0);
});

test('waiting and imminent station services take priority, including a depot approach',()=>{
 const s=station(),r=s.rail;
 const v={...initialRail(360).services[0],minute:476,preferred:1,trackPolicy:'fixed' as const};
 r.services=[v];
 assert.deepEqual(trackOrder(r,v),[1]);
 const w=windowFor(prepareTraffic(s).slots[0]);
 assert.equal(trackBlock(r,1,w.start,w.duration),'priority');
 v.minute=492;
 assert.equal(trackBlock(r,1,w.start,w.duration),undefined);
 activateDepot(r);
 v.owner='owned';
 assert.equal(trackBlock(r,1,w.start,w.duration),'priority');
 assert.equal(trackBlock(r,1,465,w.duration),'priority');
 v.owner='external';v.minute=476;
 r.mode='manual';
 until(s,w.start+12);
 assert.equal(r.trips[0].phase,'waiting');
 assert.equal(r.traffic?.active.length,0);
 assert.equal(trackBlock(r,1,r.lastTick,w.duration),'priority');
 addLane(s);
 until(s,w.start+13);
 assert.equal(r.traffic?.active[0].lane,2);
});

test('changing frequency retains a held slot, a train in motion and its single settlement',()=>{
 const s=station(),a=prepareTraffic(s);
 const first=a.slots[0];
 first.permission='hold';
 until(s,first.at);
 assert.equal(a.active.length,0);
 prepareTraffic(s,'quiet');
 assert.ok(a.slots.includes(first));
 first.permission='go';
 until(s,first.at+1);
 const trip=a.active[0];
 prepareTraffic(s,'busy');
 assert.equal(a.slots.filter(row=>row.at===first.at).length,1);
 until(s,trip.through.clear+1);
 assert.equal(a.income,trip.service.fee);
 assert.equal(first.result,'done');
});

test('a new day replaces the plan without losing earnings or replaying skipped departures',()=>{
 const s=station();
 const a=prepareTraffic(s);
 until(s,1439);
 assert.equal(a.active.length,0);
 const income=a.income;
 assert.ok(income>0);
 until(s,1441);
 assert.equal(a.day,1);
 assert.ok(a.slots.every(row=>row.at>=1440&&!row.used));
 assert.equal(a.income,income);
 assert.equal(a.daily[1],income);
});

test('preferred tracks allow fallback and overlapping trains never share a track',()=>{
 const s=station(),r=s.rail;
 s.progress.level=6;
 addLane(s);
 const a=prepareTraffic(s,'busy');
 a.preferred=1;
 assert.deepEqual(trafficTracks(r,a.slots[0]),[1,2]);
 holdLane(s,1,true);
 until(s,windowFor(a.slots[0]).start);
 assert.equal(a.active[0].lane,2);
 holdLane(s,1,false);
 let overlap=false;
 advance(s,(1439-s.minute)/2,1,()=>{
  assert.equal(new Set(a.active.map(t=>t.lane)).size,a.active.length);
  if(a.active.length>1)overlap=true;
  for(const t of a.active){
   const dir=t.service.direction==='east'?1:-1;
   assert.equal(trainMotion(t,t.through.at+1).center,42+dir*t.through.speed);
  }
 });
 assert.ok(overlap);
 assert.ok(a.slots.every(slot=>slot.result==='done'));
 assert.equal(r.completed,0);
});
