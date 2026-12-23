import test from 'node:test';
import assert from 'node:assert/strict';
import {fresh,migrate,advance} from '../src/state.ts';
import {beginTasks,checkLetters} from '../src/task-book.ts';
import {startProject} from '../src/city-projects.ts';
import {districtDemand,marketVisit,developDistrict,settleDistricts} from '../src/districts.ts';

function town(){
 const s=fresh();
 s.progress.level=2;
 beginTasks(s);
 assert.ok(startProject(s,'commuter'));
 return s;
}
function day(s:ReturnType<typeof town>,day:number,missed=6){
 (s.progress.performance??=[]).push({day,boarded:20,missed,alighted:0,completed:4,delayed:1,cancelled:0,peakPeople:0,peakQueue:0,blockedSpawns:0,staffGapMinutes:0,minutes:1440});
 s.commerce.ledger.push({day,sales:200,units:10,missed:0,procurement:0,upgrade:0});
 s.minute=day*1440;
 checkLetters(s);
}
test('stamps settle once per day, missed goals preserve progress and purchases are atomic',()=>{
 const s=town(),plan=s.progress.book!.city!.districts!;
 day(s,1,7);
 assert.deepEqual(plan.stamps,{homes:0,market:1,junction:1});
 day(s,2);
 s.money=449;
 assert.equal(developDistrict(s,'homes',0),false);
 s.money=1500;
 assert.ok(developDistrict(s,'homes',0));
 checkLetters(s);
 assert.equal(plan.stamps.homes,0);
 assert.equal(s.money,1050);
 day(s,3);
 day(s,4,10);
 assert.equal(plan.stamps.homes,1);
 day(s,5);
 assert.equal(developDistrict(s,'homes',0),false);
 assert.ok(developDistrict(s,'homes',1));
 assert.equal(s.money,150);
 assert.equal(districtDemand(plan,480),1.12);
 assert.equal(districtDemand(plan,600),1);
});
test('three stages cap benefits, distinct market visits, seven days retained across saves',()=>{
 const s=town();
 s.money=10000;
 let n=0;
 for(let i=0;i<3;i++){
  for(let j=0;j<=i;j++)day(s,++n);
  assert.ok(developDistrict(s,'market',i));
  assert.ok(developDistrict(s,'junction',i));
 }
 for(let d=7;d<=10;d++)day(s,d);
 const plan=migrate(JSON.parse(JSON.stringify(s)))!.progress.book!.city!.districts!;
 assert.equal(plan.history.length,7);
 assert.equal(plan.history[0].day,4);
 assert.equal(developDistrict(s,'market',3),false);
 assert.equal(districtDemand(plan,1140),1.18);
 const visits=Array.from({length:1440},(_,i)=>i).filter(i=>marketVisit(plan,i));
 assert.equal(visits.length,6);
 assert.ok(visits.every(i=>i%40!==0));
});
test('legacy town starts today without backdated stamps and settles on the next midnight',()=>{
 const s=town();
 day(s,1);
 const city=s.progress.book!.city!;
 delete city.districts;
 settleDistricts(s,city);
 assert.equal(s.progress.book!.city!.districts!.history.length,0);
 s.minute=2879;
 advance(s,1,1);
 assert.equal(s.progress.book!.city!.districts!.history.at(-1)?.day,2);
});

test('the same district bonuses reach the weekly forecast and actual peak passenger demand',async()=>{
 const {demandForecast}=await import('../src/finance.ts');
 const s=town();
 s.rail.services=[{...s.rail.services[0],minute:480,days:[0,1,2,3,4,5,6]}];
 const grown=structuredClone(s);
 grown.progress.book!.city!.districts!.levels.homes=3;
 assert.ok(demandForecast(grown)[0].total>demandForecast(s)[0].total);
 advance(grown,26,1);
 advance(s,26,1);
 const key=s.rail.services[0].id+':480';
 assert.ok(grown.passengers.demandTargets![key]>s.passengers.demandTargets![key]);
});
