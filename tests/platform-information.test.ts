import test from 'node:test';
import assert from 'node:assert/strict';
import {build,fresh} from '../src/state.ts';
import {addLane,setPlatform,movement} from '../src/railway.ts';
import {tickPassengers,type Passenger} from '../src/passengers.ts';
import {platformNotices,platformNoticeTime} from '../src/platform-information.ts';

const rider=():Passenger=>{
 const pos={x:34,y:16};
 return {id:901,appearance:'casual_man',kind:'departure',personality:'thrifty',destination:'Kirana',
  serviceId:1,scheduled:420,phase:'wait',pos,prev:pos,dir:'north',path:[],routeVersion:'',
  ticket:true,paid:10,serviceProgress:0,satisfaction:85,hunger:0,fatigue:20,budget:100,thirst:0,
  emotion:'waiting',seated:false,walked:false,spawned:360};
};

test('a listed passenger reads the physical board, heads to the platform early and follows a real reassignment',()=>{
 const s=fresh();
 const svc={...s.rail.services[0],id:1,minute:420,days:[0],pass:false};
 s.rail.services=[svc];
 assert.ok(addLane(s));
 assert.ok(setPlatform(s,2,44));
 assert.ok(build(s,'platformBoard',33,14));
 const p=rider();
 s.passengers.people=[p];
 tickPassengers(s,361);
 assert.deepEqual(p.pos,{x:34,y:15});
 assert.equal(p.platformAdvice?.boardId,s.items.at(-1)?.id);
 assert.equal(p.platformAdvice?.platform,1);
 assert.ok(p.events?.some(e=>e.reason==='platform_board_read'));
 tickPassengers(s,375);
 assert.equal(p.goal?.y,23);
 s.rail.trips=[{id:731,service:svc,scheduled:420,lane:2,phase:'entering',since:376}];
 tickPassengers(s,376);
 assert.equal(p.platformAdvice?.platform,2);
 assert.equal(p.goal?.y,28);
 assert.ok(p.events?.some(e=>e.reason==='platform_board_changed'));
 assert.equal(platformNotices(s.rail,376)[0].arrival,376+movement);
});

test('the board omits through trains and does not repeat a listed journey or lose tomorrow’s schedule',()=>{
 const s=fresh();
 const base=s.rail.services[0];
 s.rail.services=[
  {...base,id:1,minute:10,days:[1],pass:false},
  {...base,id:2,minute:1435,days:[0],pass:true},
 ];
 const rows=platformNotices(s.rail,1430);
 assert.deepEqual(rows.map(row=>row.serviceId),[1]);
 assert.equal(platformNoticeTime(rows[0].arrival,1430),'00:10 +1');
 s.rail.trips=[{id:732,service:s.rail.services[0],scheduled:1450,lane:1,phase:'waiting',since:1440}];
 assert.equal(platformNotices(s.rail,1441).length,1);
 assert.equal(platformNotices(s.rail,1441)[0].phase,'waiting');
});
