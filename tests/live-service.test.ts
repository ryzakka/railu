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
