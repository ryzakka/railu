import test from 'node:test';
import assert from 'node:assert/strict';
import {initialRail,buyFleet,tickRail,type Wallet} from '../src/railway.ts';
import {activateDepot,cancelAssembly,queueCare} from '../src/depot.ts';
import {wear,condition,careOffer} from '../src/unit-care.ts';

function garage(){
 const w:Wallet={money:100000,rail:initialRail(360)};
 w.rail.services=[];
 buyFleet(w,'Kenanga',['economy'],'green_gold');
 const d=activateDepot(w.rail),f=w.rail.fleet[0],u=w.rail.units![0];
 return {w,d,f,u};
}
test('maintenance follows the actual unit, cancels without charge and completes once after reload',()=>{
 const {w,f,d,u}=garage();
 const cash=w.money;
 assert.equal(queueCare(w,f.id,u.id),false);
 for(let i=0;i<16;i++)wear(w.rail,f.id,120);
 assert.equal(careOffer(u)?.kind,'service');
 assert.ok(queueCare(w,f.id,u.id));
 assert.ok(cancelAssembly(w.rail));
 assert.equal(w.money,cash);
 assert.ok(queueCare(w,f.id,u.id));
 tickRail(w,372);
 assert.ok(d.job?.care);
 const save=JSON.parse(JSON.stringify(w));
 tickRail(save,420);
 assert.equal(save.money,cash-85);
 assert.equal(condition(save.rail.units[0]).engine,100);
 assert.equal(condition(save.rail.units[1]).clean,36);
 assert.equal(condition(save.rail.units[0]).runs,16);
});
test('auto care preserves cash and never schedules an unattended job',()=>{
 const {w,d,f,u}=garage();
 for(let i=0;i<36;i++)wear(w.rail,f.id,120);
 assert.equal(careOffer(u)?.kind,'overhaul');
 d.automatic={[f.id]:true};
 w.money=1100;tickRail(w,420);assert.equal(d.job,undefined);
 w.money=2000;tickRail(w,480);assert.ok(d.job?.care);
 w.staff={employees:[]} as unknown as Wallet['staff'];
 tickRail(w,540);assert.equal(d.job,undefined);assert.equal(w.money,2000);
});
import {fresh,advance} from '../src/state.ts';
import {beginTasks,checkLetters} from '../src/task-book.ts';
import {shiftChoice,shiftHelp} from '../src/shift-stories.ts';
test('optional shift work charges once, expires, and never pays twice',()=>{
 const s=fresh();s.progress.level=2;
 const book=beginTasks(s);checkLetters(s);
 const cash=s.money;
 assert.ok(shiftChoice(s,0,'help'));
 assert.ok(shiftHelp(s,s.minute));
 assert.equal(shiftChoice(s,0,'solo'),false);
 assert.equal(cash-s.money,35);
 s.passengers.tickets+=12;advance(s,1,1);
 const bank=book.bank;
 checkLetters(s);assert.equal(book.bank,bank);
 assert.equal(bank,120);
 assert.equal(shiftHelp(s,s.minute),false);
 s.minute=1440;checkLetters(s);assert.equal(shiftChoice(s,0,'help'),false);
});
import {chapter} from '../src/regulars.ts';
test('a regular returns on the next day with the same profile and a new story after three rides',()=>{
 const s=fresh();s.progress.level=2;
 s.rail.services=[{...s.rail.services[0],minute:480}];
 beginTasks(s);
 advance(s,85,1);
 const person=s.progress.book!.regulars![0];
 assert.equal(person.rides,1);
 const save=structuredClone(s);
 advance(save,1440,1);
 const riders=save.progress.book!.regulars!;
 assert.equal(riders.length,1);
 assert.equal(riders[0].rides,3);
 assert.equal(chapter(riders[0]),2);
});
