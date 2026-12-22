import test from 'node:test';
import assert from 'node:assert/strict';
import {fresh,freshGame,advance,migrate} from '../src/state.ts';
import {acceptOffer,addContractService} from '../src/regional.ts';
import {openingPassengers,recommendedOpeningOffer,suggestedContractSlot} from '../src/opening-mission.ts';
import {stationDialogueQueue} from '../src/station-dialogue.ts';
import {topology} from '../src/passengers.ts';

function setup(){
 const s=freshGame();
 const offer=recommendedOpeningOffer(s)!;
 assert.ok(acceptOffer(s,offer.id));
 const c=s.regional.contracts[0],w=c.windows![0];
 return {s,c,w,offer};
}

function firstTrain(){
 const {s,c,w,offer}=setup();
 const slot=suggestedContractSlot(s,c,w);
 assert.ok(addContractService(s,c.id,w.id,{
  ...slot,name:'Feeder',owner:'external',usage:'passenger',cars:offer.cars,livery:offer.livery,from:offer.origin,
  to:offer.destination,direction:offer.direction,days:w.days,travel:120,preferred:1,trackPolicy:'fixed',
  pass:false,fare:0,fee:offer.fee,enabled:false,
 }));
 return {s,slot,service:s.rail.services[0]};
}

test('only new stations open with separate staff posts and a clear central aisle',()=>{
 const s=freshGame(),hall=topology(s,'allStaff'),publicHall=topology(s);
 const staff=s.staff.employees;
 assert.equal(new Set(staff.map(e=>JSON.stringify(e.pos))).size,staff.length);
 for(const e of staff){
  assert.ok(hall.walkable(e.pos),e.role);
  if(e.facility)assert.ok(e.ready&&e.activity==='service',e.role);
 }
 for(let y=9;y<=21;y++)assert.ok(publicHall.walkable({x:40,y}),String(y));
 const old=fresh();
 const loaded=migrate(structuredClone(old))!;
 assert.deepEqual(loaded.items,old.items);
 assert.deepEqual(loaded.staff.employees.map(e=>e.pos),old.staff.employees.map(e=>e.pos));
});

test('opening suggestion is stable during the first minutes and respects contract limits',()=>{
 const {s,c,w}=setup();
 for(const minute of [360,360.01,364.99]){
  s.minute=minute;
  assert.deepEqual(suggestedContractSlot(s,c,w),{minute:400,dwell:15});
 }
 assert.equal(suggestedContractSlot(s,c,{...w,maxDwell:12}).dwell,12);
 assert.equal(suggestedContractSlot(s,c,{...w,minDwell:18}).dwell,18);
 assert.equal(suggestedContractSlot(s,{...c,category:'freight'},w).dwell,w.minDwell);
 s.minute=w.endMinute-25;
 assert.equal(suggestedContractSlot(s,c,w).minute,w.endMinute);
 s.minute=w.endMinute-1;
 assert.equal(suggestedContractSlot(s,c,w).minute,w.startMinute);
});

test('boarding counts follow one departure through ticketing and boarding at both speeds',()=>{
 for(const speed of [1,5]){
  const {s,slot,service}=firstTrain(),queue=stationDialogueQueue(s);
  const counts=()=>openingPassengers(s,service.id,slot.minute);
  const until=(minute:number)=>advance(s,(minute-s.minute)/(2*speed),speed);
  until(382);
  assert.ok(counts().unticketed>0&&counts().ticketed>0);
  assert.equal(counts().boarded,0);
  until(slot.minute);
  assert.equal(counts().boarded,0);
  assert.ok(s.passengers.alighted>0);
  until(slot.minute+1);
  assert.ok(counts().boarded>0&&counts().ticketed>0);
  assert.deepEqual(openingPassengers(s,service.id,slot.minute+1440),{unticketed:0,ticketed:0,boarded:0});
  assert.deepEqual(openingPassengers(s,service.id+1,slot.minute),{unticketed:0,ticketed:0,boarded:0});
  until(slot.minute+slot.dwell+20);
  assert.deepEqual(counts(),{unticketed:0,ticketed:0,boarded:9});
  assert.equal(s.progress.performance[0].staffGapMinutes,0);
  assert.deepEqual(s.rail.departures![0].misses,{});
  queue.observe(s);
  const scene=queue.next()!;
  assert.match(scene.lines[0].copy[0],/9 naik, 0 tertinggal/);
  assert.match(scene.lines[1].copy[1],/Everyone made it/);
 }
});

test('first-trip advice follows actual misses and ignores later unrelated trains',()=>{
 for(const problem of ['distance','staff']){
  const {s,service}=firstTrain(),queue=stationDialogueQueue(s);
  if(problem==='staff')s.staff.employees.find(e=>e.role==='ticket')!.start=10;
  else service.dwell=10;
  advance(s,42,1);
  const report=s.rail.departures![0];
  assert.ok(report.misses[problem==='staff'?'ticket_unavailable':'boarding_time']);
  s.rail.departures!.push({...report,at:s.minute,serviceId:888,boarded:999,misses:{}});
  queue.observe(s);
  const scene=queue.next()!;
  assert.ok(scene.lines[0].copy[0].startsWith(report.boarded+' naik'));
  assert.match(scene.lines[1].copy[0],problem==='staff'?/jam kerja/:/waktu berhenti/);
 }
});
