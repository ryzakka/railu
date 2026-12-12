import test from 'node:test';
import assert from 'node:assert/strict';
import {build,fresh,valid} from '../src/state.ts';
import {tickPassengers,type Passenger} from '../src/passengers.ts';

function rider(id:number,position:{x:number;y:number}):Passenger{
 return {id,appearance:'casual_man',kind:'departure',personality:'thrifty',destination:'Kirana',
  serviceId:1,scheduled:430,phase:'wait',pos:position,prev:position,dir:'north',path:[],routeVersion:'',
  ticket:true,paid:10,serviceProgress:0,satisfaction:85,hunger:0,fatigue:20,thirst:0,budget:100,
  emotion:'waiting',seated:false,walked:false,spawned:360};
}

test('a kiosk gives two waiting passengers platform guidance in separate visits without a fare',()=>{
 const s=fresh();
 const service={...s.rail.services[0],id:1,minute:430,days:[0],pass:false};
 s.rail.services=[service];
 assert.equal(valid(s,'informationKiosk',40,19),false);
 assert.ok(build(s,'informationKiosk',34,14));
 const kiosk=s.items.at(-1)!;
 const a=rider(901,{x:34,y:16}),b=rider(902,{x:34,y:16});
 s.passengers.people=[a,b];
 const money=s.money;
 tickPassengers(s,361);
 assert.equal(a.platformAdvice?.boardId,kiosk.id);
 assert.equal(a.platformAdvice?.platform,1);
 assert.equal(b.platformAdvice,undefined);
 tickPassengers(s,368);
 for(const p of [a,b])assert.ok(p.events?.some(e=>e.reason==='information_kiosk_used'));
 assert.equal(s.money,money);
});
