import test from 'node:test';
import assert from 'node:assert/strict';
import {fresh,freshGame,advance} from '../src/state.ts';
import {acceptOffer,addContractService} from '../src/regional.ts';
import {alerts} from '../src/experience.ts';
import {openingMission,openingArrivalTime,recommendedOpeningOffer} from '../src/opening-mission.ts';
import {movement} from '../src/railway.ts';
import {stationDialogueQueue} from '../src/station-dialogue.ts';

test('opening mission follows the contract, real timetable and completed trip',()=>{
  const state=freshGame();
  const conversations=stationDialogueQueue(state);
  assert.equal(conversations.next(),undefined);

  assert.equal(openingMission(state)?.step,'contract');
  const offer=recommendedOpeningOffer(state)!;
  assert.equal(offer.kind,'feeder');
  assert.ok(acceptOffer(state,offer.id));
  conversations.observe(state);
  assert.equal(conversations.next(),undefined);

  const contract=state.regional.contracts[0];
  const window=contract.windows![0];
  assert.deepEqual(openingMission(state),{step:'schedule',route:`region:contract:${contract.id}:${window.id}:opening`,operator:contract.operatorName,window:window.label});
  const arrival=openingArrivalTime(window,state.minute,movement);
  assert.ok(arrival>=state.minute+movement);
  assert.ok(addContractService(state,contract.id,window.id,{
    name:'Feeder',owner:'external',usage:'passenger',cars:offer.cars,livery:offer.livery,from:offer.origin,
    to:offer.destination,direction:offer.direction,minute:arrival,days:window.days,dwell:window.minDwell,
    travel:120,preferred:1,trackPolicy:'fixed',pass:false,fare:0,fee:offer.fee,enabled:false,
  }));
  conversations.observe(state);
  assert.equal(conversations.next(),undefined);
  const timetable=openingMission(state);
  assert.equal(timetable?.step,'run');
  assert.equal(timetable?.step==='run'&&timetable.at,arrival);
  assert.equal(openingMission(structuredClone(state))?.step,'run');

  advance(state,(arrival-movement-state.minute)/2,1);
  const live=openingMission(state);
  assert.equal(live?.step==='run'&&live.phase,'entering');

  advance(state,(arrival+window.minDwell+20-state.minute)/2,1);
  assert.equal(contract.performance?.completedTrips,1);
  assert.equal(openingMission(state),undefined);
  conversations.observe(state);
  assert.equal(conversations.next()?.id,'first-trip');
  conversations.observe(state);
  assert.equal(conversations.next(),undefined);

  const restored=stationDialogueQueue(structuredClone(state));
  restored.observe(state);
  assert.equal(restored.next(),undefined);
});

test('routine issues appear in Information without interrupting the opening mission',()=>{
  const state=freshGame();
  const conversations=stationDialogueQueue(state);
  state.progress.weather='fog';
  state.rail.departures=[{serviceId:21,name:'Lokal',to:'Kirana',scheduled:state.minute-22,at:state.minute-2,
    boarded:12,misses:{},passengerService:true,delay:2}];
  state.commerce.warehouse={};
  for(const shop of Object.values(state.commerce.shops))shop.stock={};
  conversations.observe(state);
  assert.equal(conversations.next(),undefined);
  assert.ok(alerts(state).some(item=>item.id==='fog'));
  assert.ok(alerts(state).some(item=>item.id==='disruption'&&item.route?.startsWith('departures:21:')));
  assert.ok(alerts(state).some(item=>item.id==='stock'));
});

test('too-late arrivals move to the next valid scheduled day',()=>{
  const state=freshGame();
  const offer=recommendedOpeningOffer(state)!;
  assert.ok(acceptOffer(state,offer.id));
  const contract=state.regional.contracts[0];
  const window=contract.windows![0];
  state.minute=window.endMinute-1;
  const time=openingArrivalTime(window,state.minute,movement);
  assert.equal(time,window.startMinute);
  assert.ok(addContractService(state,contract.id,window.id,{
    name:'Feeder',owner:'external',usage:'passenger',cars:offer.cars,livery:offer.livery,from:offer.origin,
    to:offer.destination,direction:offer.direction,minute:time,days:window.days,dwell:window.minDwell,
    travel:120,preferred:1,trackPolicy:'fixed',pass:false,fare:0,fee:offer.fee,enabled:false,
  }));
  const mission=openingMission(state);
  assert.equal(mission?.step==='run'&&mission.at,1440+window.startMinute);
});

test('the live ticket queue becomes an actionable advisory after the first trip',()=>{
  const state=fresh();
  advance(state,20,1);
  const ticket=state.items.find(item=>item.kind==='ticket')!;
  const people=state.passengers.people.slice(0,3);
  assert.equal(people.length,3);
  state.passengers.people=people;
  for(const passenger of people){
    passenger.phase='ticket';
    passenger.counter=ticket.id;
  }
  assert.ok(!alerts(state).some(item=>item.id==='queue'));
  state.progress.campaign={completedStages:1};
  assert.deepEqual(alerts(state).find(item=>item.id==='queue'),{id:'queue',count:3,route:`queue:${ticket.id}`});
});
