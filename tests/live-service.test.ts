import test from 'node:test';
import assert from 'node:assert/strict';
import {fresh,advance} from '../src/state.ts';
import {liveCounts} from '../src/live-service.ts';
test('boarding board scopes counts to one run, and ignores arrivals and past departures',()=>{
 const s=fresh(),v=s.rail.services[0];
 s.rail.services=[v];v.minute=480;advance(s,36,1);
 const n=liveCounts(s,v,480,1,s.minute+1);
 assert.ok(n.tickets>0&&n.risk>0&&n.counter);
 assert.equal(n.total,n.waiting+n.hall+n.tickets+n.boarded);
 assert.equal(liveCounts(s,v,1920,1).total,0);
 assert.equal(liveCounts(s,v,480,1,s.minute).risk,0);
});
test('school friends are linked without creating extra family members or demand',()=>{
 const s=fresh();s.progress.level=2;
 s.rail.services=[{...s.rail.services[0],minute:480}];
 advance(s,43,1);
 const pair=s.passengers.people.filter(p=>p.companion);
 assert.equal(pair.length,2);
 assert.ok(pair.every(p=>!p.family&&p.companion?.group==='school'));
 assert.equal(pair[0].companion?.friend,pair[1].id);
});
import {seatCoach} from '../src/coach-load.ts';
import type {Trip} from '../src/railway.ts';
test('coaches respect travel direction, class and freight capacity',()=>{
 const trip={service:{cars:['economy','freight','business','economy'],direction:'east'}} as Trip;
 assert.equal(seatCoach(trip,15),3);
 assert.equal(seatCoach(trip,15,'business'),2);
 trip.service.direction='west';
 assert.equal(seatCoach(trip,15),0);
 assert.deepEqual(trip.coachLoad,[1,0,1,1]);
});
import {beginTasks} from '../src/task-book.ts';
import {startProject} from '../src/city-projects.ts';
import {approachingBus} from '../src/feeder.ts';
test('minibus previews a real scheduled group and does not double-count the existing wave',()=>{
 const s=fresh();s.progress.level=2;beginTasks(s);startProject(s,'commuter');
 s.rail.services=[{...s.rail.services[0],minute:480}];
 const plan=s.progress.book!.city!.districts!;
 plan.levels.homes=2;
 assert.equal(approachingBus(plan,s.rail.services,415)?.route,'homes');
 const off=structuredClone(s);off.progress.book!.city!.districts!.feeder='off';
 advance(off,30,1);advance(s,30,1);
 assert.equal(s.passengers.people.length-off.passengers.people.length,2);
 assert.equal(plan.riders?.homes,2);
 assert.equal(s.passengers.people.filter(p=>p.feeder==='homes').length,2);
});
