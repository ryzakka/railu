import assert from 'node:assert/strict';
import test from 'node:test';
import {advance,fresh,freshGame} from '../src/state.ts';
import {nextDepartureGoal,nextRenewalGoal,timeGoalResult} from '../src/event-time.ts';
import {acceptOffer,addContractService} from '../src/regional.ts';
import {renovationBudget} from '../src/renovation-budget.ts';

test('fast-forward stops exactly after a completed departure, preserving all simulation effects',()=>{
 const state=fresh();
 const goal=nextDepartureGoal(state)!;
 const reference=structuredClone(state);
 let result;
 advance(state,300,30,tick=>{
  result=timeGoalResult(tick,goal);
  if(result)return false;
 });
 assert.equal(result,'departure');
 assert.equal(state.rail.completed,1);
 advance(reference,(state.minute-reference.minute)/2,1);
 assert.deepEqual(state,reference);
});

test('fast-forward can stop at a real contract renewal offer',()=>{
 const state=freshGame();
 const offer=state.regional.offers[0];
 assert.ok(acceptOffer(state,offer.id));
 const contract=state.regional.contracts[0];
 const win=contract.windows![0];
 assert.ok(addContractService(state,contract.id,win.id,{
  name:contract.operatorName??'Operator',owner:'external',usage:'passenger',cars:offer.cars,livery:offer.livery,
  from:offer.origin,to:offer.destination,direction:offer.direction,minute:480,days:win.days,dwell:win.minDwell,
  travel:120,preferred:1,trackPolicy:'fixed',pass:false,fare:0,fee:offer.fee,enabled:false,
 }));
 contract.endAt=state.minute+3*1440+20;
 const goal=nextRenewalGoal(state)!;
 assert.equal(goal.at,state.minute+20);
 let result;
 advance(state,2,30,tick=>{
  result=timeGoalResult(tick,goal);
  if(result)return false;
 });
 assert.equal(state.minute,goal.at);
 assert.equal(result,'renewal');
 assert.equal(contract.renewalOffer?.status,'pending');
 assert.equal(nextRenewalGoal(state),undefined);
});

test('renovation estimate uses complete days and includes days without sales',()=>{
 const state=freshGame();
 assert.equal(renovationBudget(state)?.estimate,undefined);
 state.money=20_000;
 assert.equal(renovationBudget(state)?.remaining,0);
 state.money=14_000;
 state.minute=4*1440+360;
 state.rail.routeDays=[{day:4,serviceId:2,name:'Lokal',from:'Kirana',to:'Wana',tickets:0,boarded:0,revenue:0,fees:3000,cost:0,completed:1}];
 assert.deepEqual(renovationBudget(state),{remaining:4000,cost:18_000,days:3,net:3000,estimate:4});
});

import {watchService} from '../src/event-time.ts';
import {missCauses} from '../src/departure-report.ts';
test('watch waits for this service and aggregates the exact causes reported at departure',()=>{
 const s=fresh();
 const goal=watchService(s,2)!;
 assert.equal(goal.kind,'watch');
 advance(s,240,30,world=>timeGoalResult(world,goal)?false:undefined);
 assert.equal(timeGoalResult(s,goal),'watch');
 assert.equal(s.rail.departures!.at(-1)?.serviceId,2);
 for(const cause of missCauses){
  const total=s.rail.departures!.reduce((n,r)=>n+(r.misses[cause]??0),0);
  assert.equal(s.passengers.byReason[cause]??0,total);
 }
 s.rail.services[1].enabled=false;
 assert.equal(watchService(s,2),undefined);
});

import {operatorGoal} from '../src/event-time.ts';
import {jobPin,type DispatchJob} from '../src/dispatch.ts';
import {beginTasks} from '../src/task-book.ts';
test('only pinned offers interrupt a jump and an accepted assignment stops before the train',()=>{
 const s=fresh();
 const job:DispatchJob={kind:'tour',status:'offer',at:500,deadline:470,announced:360,operator:'wisata_rail',reward:100};
 s.rail.traffic={job} as typeof s.rail.traffic;
 const goal={kind:'occasion',at:600,deadline:600} as const;
 s.minute=460;
 assert.equal(timeGoalResult(s,goal),undefined);
 beginTasks(s).pin=jobPin(job);
 assert.equal(timeGoalResult(s,goal),'operator');
 assert.equal(operatorGoal(s),undefined);
 job.status='accepted';
 const before=operatorGoal(s)!;
 s.minute=482;
 assert.equal(timeGoalResult(s,before),'operator');
 assert.equal(operatorGoal(s),undefined);
});
