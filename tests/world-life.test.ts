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
 assert.equal(d.lastCare?.cancelled,true);
 assert.ok(queueCare(w,f.id,u.id));
 tickRail(w,372);
 assert.ok(d.job?.care);
 const save=JSON.parse(JSON.stringify(w));
 tickRail(save,420);
 assert.equal(save.money,cash-85);
 assert.equal(save.rail.depot.lastCare.cost,85);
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
import {startProject} from '../src/city-projects.ts';
import {chooseIdentity,identityCost,identityDemand,identityTicket} from '../src/station-identity.ts';
test('specialisations depend on completed projects, support two slots, and stack once',()=>{
 const s=fresh();s.progress.level=2;
 const book=beginTasks(s);startProject(s,'express');
 const city=book.city!;
 assert.equal(chooseIdentity(s,'express'),false);
 city.progress={express:10,tourism:90};
 assert.ok(chooseIdentity(s,'express'));
 assert.equal(chooseIdentity(s,'tourism'),false);
 city.progress.commuter=80;
 assert.ok(chooseIdentity(s,'heritage'));
 const trip={...s.rail.services[0],locoModel:'steam_heritage' as const,travel:220};
 assert.equal(identityCost(city,trip,100),75);
 assert.ok(chooseIdentity(s,'heritage'));
 assert.ok(chooseIdentity(s,'tourism'));
 assert.equal(identityDemand(city,5),1.12);
 assert.equal(identityTicket(city,480),1);
});
import {edition} from '../src/day-paper.ts';
test('yesterday uses closed one-based traffic days and zero-based satisfaction, includes maintenance',()=>{
 const s=fresh();
 const d=activateDepot(s.rail);
 assert.equal(edition(s),undefined);
 s.minute=1440;
 s.commerce.reportingSince=0;
 d.serviceCosts={1:24};
 s.passengers.reputationDays=[{day:0,count:2,sum:155}];
 s.progress.performance=[{day:1,boarded:22,missed:3,completed:4,delayed:1,alighted:8,cancelled:0,peakPeople:0,peakQueue:4,blockedSpawns:0,staffGapMinutes:0,minutes:1000}];
 const news=edition(s)!;
 assert.equal(news.punctual,3);
 assert.equal(news.satisfaction,78);
 assert.equal(news.net,-24);
 assert.equal(edition(s,2),undefined);
});

test('the sixth boarding completes the regular story and a saved profile is not duplicated',()=>{
 const s=fresh();s.progress.level=2;
 s.rail.services=[{...s.rail.services[0],minute:480}];
 beginTasks(s);
 advance(s,85,1);
 const save=structuredClone(s);
 for(let day=1;day<=5;day++)advance(save,720,1);
 const list=save.progress.book!.regulars!;
 assert.equal(list.length,1);
 assert.equal(list[0].rides,6);
 assert.equal(chapter(list[0]),3);
});

test('a skipped shift changes neither the balance nor ticket speed and expires at midnight',()=>{
 const s=fresh();s.progress.level=2;
 const book=beginTasks(s);checkLetters(s);
 const cash=s.money;
 assert.equal(shiftChoice(s,0,'skip'),true);
 assert.equal(shiftChoice(s,0,'help'),false);
 assert.equal(shiftHelp(s,s.minute),false);
 assert.equal(cash,s.money);
 s.minute=1440;checkLetters(s);
 assert.equal(book.shift?.day,1);
 assert.equal(book.shift?.status,'open');
});
