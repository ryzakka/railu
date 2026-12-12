import assert from 'node:assert/strict';
import test from 'node:test';
import {alerts} from '../src/experience.ts';
import {missedCount,recentDepartures} from '../src/departure-report.ts';
import {advance,fresh,remove,migrate} from '../src/state.ts';
import {stationDialogueQueue} from '../src/station-dialogue.ts';

function singleService(){
 const state=fresh();
 state.rail.services=state.rail.services.slice(1,2);
 return state;
}

test('departure reports retain boarded and missed passengers by occurrence across saves',()=>{
 const state=singleService();
 advance(state,240,1);
 const [first]=recentDepartures(state.rail,state.minute);
 assert.ok(first.boarded>0);
 assert.equal(first.platform,1);
 assert.equal(first.boarded+missedCount(first),state.passengers.boarded+state.passengers.missed);

 const saved=migrate(structuredClone(state))!;
 assert.deepEqual(saved.rail.departures,state.rail.departures);
 assert.ok(remove(saved,1));
 advance(saved,720,1);
 const [next]=recentDepartures(saved.rail,saved.minute);
 assert.equal(next.serviceId,first.serviceId);
 assert.equal(next.scheduled-first.scheduled,1440);
 assert.equal(next.boarded,0);
 assert.ok((next.misses.ticket_unavailable??0)>0);
 assert.equal(alerts(saved).find(item=>item.id==='missed')?.route,`departures:${next.serviceId}:${next.scheduled}`);
 saved.minute=next.at+1441;
 assert.ok(!alerts(saved).some(item=>item.id==='missed'));
});

test('a cancelled train retains its affected passengers and links to its report',()=>{
 const state=singleService();
 state.rail.lanes[0].hold=true;
 advance(state,180,1);
 const [report]=recentDepartures(state.rail,state.minute);
 assert.equal(report.delay,undefined);
 assert.ok((report.misses.cancelled??0)>0);
 assert.equal(alerts(state).find(item=>item.id==='disruption')?.count,1);
});

test('Nisa suggests relief once an early station actually has a ticket queue',()=>{
 const state=singleService();
 state.progress.campaign={completedStages:1};
 const scripts=stationDialogueQueue(state);
 advance(state,240,1);
 const last=state.rail.departures!.at(-1)!;
 last.misses.ticket_queue=3;
 scripts.observe(state);
 assert.equal(scripts.next()?.action?.route,'build:ticket-machine');
 scripts.observe(state);
 assert.equal(scripts.next(),undefined);
});
