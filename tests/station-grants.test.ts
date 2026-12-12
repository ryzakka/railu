import test from 'node:test';
import assert from 'node:assert/strict';
import {advance,freshGame,migrate,type State} from '../src/state.ts';
import {acceptOffer,addContractService,type Contract} from '../src/regional.ts';
import {awardStationGrants,dailyPassengerContracts,secondDailyContractRoute,stationGrantProgress} from '../src/station-grants.ts';
import {sale} from '../src/commercial.ts';
import type {StationIncome} from '../src/station-income.ts';

function accept(s:State,index:number){
 const offer=s.regional.offers[index];
 assert.ok(acceptOffer(s,offer.id));
 return s.regional.contracts.find(c=>c.offerId===offer.id)!;
}

function schedule(s:State,c:Contract){
 for(const w of c.windows!)assert.ok(addContractService(s,c.id,w.id,{
  name:c.operatorName!,owner:'external',usage:'passenger',cars:c.cars!,livery:c.livery!,
  from:c.origin!,to:c.destination!,direction:c.direction!,minute:Math.round((w.startMinute+w.endMinute)/2),
  days:w.days,dwell:w.minDwell,travel:120,preferred:1,trackPolicy:'fixed',pass:false,fare:0,fee:c.fee,enabled:false,
 }));
}

test('daily contract shortcut recommends a real offer and resumes pending setup',()=>{
 const s=freshGame();
 schedule(s,accept(s,0));
 assert.equal(secondDailyContractRoute(s),`region:offer:${s.regional.offers[0].id}`);
 const second=accept(s,0);
 assert.equal(secondDailyContractRoute(s),`region:contract:${second.id}:${second.windows![0].id}`);
 schedule(s,second);
 assert.equal(secondDailyContractRoute(s),'progress:0');
});

test('first grant pays once on a simulation tick and does not count as taxable sales',()=>{
 const s=freshGame();
 const first=accept(s,0),second=accept(s,0);
 schedule(s,first);
 schedule(s,second);
 first.performance!.onTimeTrips=1;
 s.passengers.boarded=99;
 assert.equal(awardStationGrants(s),0);
 s.passengers.alighted=1;
 assert.equal(awardStationGrants(s),0);
 second.performance!.onTimeTrips=1;
 s.rail.services[1].enabled=false;
 assert.equal(awardStationGrants(s),0);
 s.rail.services[1].enabled=true;
 const cash=s.money;
 const events:StationIncome[]=[];
 advance(s,1,1,undefined,undefined,e=>events.push(e));
 assert.equal(s.money,cash+3000);
 assert.deepEqual(events.filter(e=>e.kind==='grant'),[{kind:'grant',amount:3000}]);
 assert.deepEqual(s.progress.ledger,[{day:0,income:3000,expense:0,tax:0,taxable:0}]);
 const restored=migrate(structuredClone(s))!;
 assert.equal(awardStationGrants(restored),0);
 assert.equal(restored.money,cash+3000);
 assert.ok(stationGrantProgress(restored)[0].paid);
});

test('a weekend service cannot earn the daily grant',()=>{
 const s=freshGame();
 const first=accept(s,0),weekend=accept(s,s.regional.offers.findIndex(o=>o.operatorId==='wisata_rail'));
 schedule(s,first);
 schedule(s,weekend);
 first.performance!.onTimeTrips=weekend.performance!.onTimeTrips=1;
 s.passengers.alighted=120;
 assert.equal(dailyPassengerContracts(s).length,1);
 assert.equal(awardStationGrants(s),0);
});

test('shop grants track both operational milestones and can be awarded independently',()=>{
 const s=freshGame();
 s.progress.level=2;
 s.commerce.ledger.push({day:0,sales:100,procurement:20,upgrade:0,units:100,missed:0});
 s.commerce.sold.water=100;
 assert.equal(awardStationGrants(s),4500);
 assert.deepEqual(s.progress.claimed,['grant-supply']);
 s.commerce.shops[99]={...s.commerce.shops[3],id:99};
 assert.equal(awardStationGrants(s),4500);
 assert.deepEqual(s.progress.claimed,['grant-supply','grant-shops']);
 assert.equal(awardStationGrants(s),0);
});

test('income events distinguish the advertised fee, the settled payment and actual shop margin',()=>{
 const s=freshGame();
 const first=accept(s,0);
 schedule(s,first);
 const events:StationIncome[]=[];
 advance(s,480,1,undefined,undefined,e=>events.push(e));
 const train=events.filter(e=>e.kind==='arrival'||e.kind==='contract');
 assert.deepEqual(train,[
  {kind:'arrival',lane:1,amount:first.fee},
  {kind:'contract',lane:1,amount:Math.round(first.fee*1.05)},
 ]);
 assert.equal(s.rail.fees,Math.round(first.fee*1.05));
 const shop=s.commerce.shops[3];
 shop.stock.water=2;
 shop.unitCosts={...shop.unitCosts,water:5};
 const shopEvents:StationIncome[]=[];
 assert.equal(sale(s,3,'water',100,480,undefined,e=>shopEvents.push(e)),shop.prices.water);
 assert.equal(sale(s,3,'water',0,480,undefined,e=>shopEvents.push(e)),0);
 assert.deepEqual(shopEvents,[{kind:'shop',shopId:3,amount:shop.prices.water,margin:shop.prices.water-5}]);
});
