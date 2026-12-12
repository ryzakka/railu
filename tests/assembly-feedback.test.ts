import test from 'node:test';
import assert from 'node:assert/strict';
import {assemblyIssueMessage} from '../src/assembly-feedback.ts';
import {activateDepot,queueAssembly,queueAssemblyIssue,assemblyJobIssue} from '../src/depot.ts';
import {initialRail,buyUnit,buyFleet,tickRail,fleetAssemblyPlan,type Wallet} from '../src/railway.ts';
import {freshGame} from '../src/state.ts';
import {hire} from '../src/employees.ts';

const wallet=():Wallet=>({money:100000,rail:initialRail(360)});

test('queued assembly reports the unit delivery time, then accepts the same ordered consist',()=>{
 const w=wallet();
 activateDepot(w.rail);
 assert.ok(buyUnit(w,'heritage_diesel','green_gold'));
 assert.ok(buyUnit(w,'economy','green_gold'));
 const ids=w.rail.units!.map(u=>u.id);
 const reason=queueAssemblyIssue(w,'Senja',ids)!;
 assert.equal(reason.code,'delivery');
 assert.equal(reason.unit,ids[0]);
 assert.match(assemblyIssueMessage(reason,'id'),/06:12/);
 assert.equal(queueAssembly(w,'Senja',ids),false);
 tickRail(w,384);
 assert.equal(queueAssemblyIssue(w,'Senja',ids),undefined);
 assert.ok(queueAssembly(w,'Senja',ids));
 assert.equal(queueAssemblyIssue(w,'Senja',ids)?.code,'job');
});

test('a full depot reports parking and a scheduled train reports an incompatible fixed platform',()=>{
 const w=wallet();
 activateDepot(w.rail);
 assert.ok(buyFleet(w,'Pagi',['economy'],'green_gold'));
 assert.ok(buyFleet(w,'Siang',['economy'],'green_gold'));
 assert.ok(buyUnit(w,'heritage_diesel','green_gold'));
 for(let i=0;i<3;i++)assert.ok(buyUnit(w,'economy','green_gold'));
 tickRail(w,440);
 const ids=w.rail.units!.filter(u=>u.id>w.rail.fleet[1].unitIds!.at(-1)!).map(u=>u.id);
 assert.equal(queueAssemblyIssue(w,'Sore',ids)?.code,'parking');
 const f=w.rail.fleet[0];
 w.rail.lanes[0].platform=32;
 const base=w.rail.services[0];
 w.rail.services=[{...base,name:'Lintas Pagi',id:123,owner:'owned',fleetId:f.id,cars:f.cars,trackPolicy:'fixed',preferred:1}];
 const result=fleetAssemblyPlan(w,'Pagi',ids,f.id);
 assert.ok('issue' in result);
 assert.deepEqual(result.issue,{code:'platform-length',name:'Lintas Pagi',platform:1,tiles:44,available:32});
});

test('the status of an assembly job explains why its technician cannot continue',()=>{
 const s=freshGame();
 s.staff.employees=s.staff.employees.filter(e=>e.role!=='workshop');
 assert.equal(queueAssemblyIssue(s,'Malam',[])?.code,'technician-missing');
 assert.ok(hire(s,'workshop'));
 const tech=s.staff.employees.at(-1)!;
 tech.start=8;tech.end=16;
 assert.equal(queueAssemblyIssue(s,'Malam',[])?.code,'technician-shift');
 tech.start=0;tech.end=24;
 tech.energy=10;
 assert.equal(queueAssemblyIssue(s,'Malam',[])?.code,'technician-rest');
 const depot=activateDepot(s.rail);
 depot.job={name:'Malam',ids:[],remaining:8,total:8};
 assert.equal(assemblyJobIssue(s)?.code,'technician-rest');
});
