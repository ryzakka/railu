import {qualifyTier2} from '../scripts/campaign-fixtures.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {fresh,freshGame,advance,migrate} from '../src/state.ts';
import {acceptOffer,addContractService,acceptRenewal,declineRenewal,cancelContract,canAcceptOffer,refreshOffers,activeContractCount,contractCapacity,catalogCapacity} from '../src/regional.ts';
import {editSchedule,contractLocked,tickRail} from '../src/railway.ts';
import {activateDepot} from '../src/depot.ts';

function scheduleFor(s:ReturnType<typeof freshGame>,contractId:number,windowId:string){
 const c=s.regional.contracts.find(x=>x.id===contractId)!;
 const w=c.windows!.find(x=>x.id===windowId)!;
 return {name:`${c.operatorName} · ${w.label}`,owner:'external' as const,usage:c.category==='freight'?'cargo' as const:'passenger' as const,cars:[...c.cars!],livery:c.livery!,from:c.origin!,to:c.destination!,direction:c.direction!,minute:Math.round((w.startMinute+w.endMinute)/2),days:[...w.days],dwell:w.minDwell,travel:120,preferred:1,trackPolicy:'fixed' as const,pass:false,fare:0,fee:c.fee,enabled:false};
}

test('RC10.8 new game starts without timetables, trips or owned rolling stock',()=>{
 const s=freshGame();
 assert.equal(s.rail.services.length,0);
 assert.equal(s.rail.trips.length,0);
 assert.equal(s.rail.fleet.length,0);
 assert.equal(s.rail.units?.length,0);
 assert.equal(s.regional.offers.length,3);
 assert.ok(s.regional.offers.every(o=>o.expiresAt-o.issuedAt===3*1440));
 assert.ok(s.regional.offers.every(o=>canAcceptOffer(s,o.id)));
 assert.equal(activeContractCount(s.regional),0);
 assert.equal(contractCapacity(s.progress.level),2);
 assert.equal(catalogCapacity(s.progress.level),3);
});

test('RC10.8 accepting an offer occupies a slot but does not create a train service',()=>{
 const s=freshGame(),offer=s.regional.offers[0];
 assert.ok(canAcceptOffer(s,offer.id));
 assert.ok(acceptOffer(s,offer.id));
 const c=s.regional.contracts[0];
 assert.equal(c.status,'setup');
 assert.equal(c.serviceIds?.length,0);
 assert.equal(s.rail.services.length,0);
 assert.equal(activeContractCount(s.regional),1);
 assert.equal(s.regional.offers.length,3); // accepted offer is replaced by a new catalogue entry
});

test('RC10.8 two initial slots are enforced even when the catalogue is replenished',()=>{
 const s=freshGame();
 const first=s.regional.offers[0].id,second=s.regional.offers[1].id,third=s.regional.offers[2].id;
 assert.ok(acceptOffer(s,first));
 assert.ok(acceptOffer(s,second));
 assert.equal(activeContractCount(s.regional),2);
 assert.equal(acceptOffer(s,third),false);
});

test('RC10.8 a multi-window contract remains in setup until every required timetable is entered',()=>{
 const s=freshGame(),offer=s.regional.offers[1];
 offer.windows.push({...offer.windows[0],id:'evening',label:'Sore',startMinute:960,endMinute:1140});
 assert.ok(acceptOffer(s,offer.id));
 const c=s.regional.contracts[0],morning=c.windows![0],evening=c.windows![1];
 assert.ok(addContractService(s,c.id,morning.id,scheduleFor(s,c.id,morning.id)));
 assert.equal(c.status,'setup');
 assert.equal(s.rail.services.length,1);
 assert.equal(s.rail.services[0].enabled,false);
 assert.ok(addContractService(s,c.id,evening.id,scheduleFor(s,c.id,evening.id)));
 assert.equal(c.status,'active');
 assert.equal(c.serviceIds?.length,2);
 assert.ok(c.serviceIds!.every(id=>s.rail.services.find(v=>v.id===id)?.enabled));
});

test('RC10.8 scheduled time means the exact platform arrival time',()=>{
 const s=freshGame(),offer=s.regional.offers[0];
 assert.ok(acceptOffer(s,offer.id));
 const c=s.regional.contracts[0],w=c.windows![0];
 assert.ok(addContractService(s,c.id,w.id,scheduleFor(s,c.id,w.id)));
 const service=s.rail.services[0],arrival=service.minute;
 tickRail(s,arrival-18);
 assert.equal(s.rail.trips[0].phase,'entering');
 assert.equal(s.rail.trips[0].scheduled,arrival);
 tickRail(s,arrival-1);
 assert.equal(s.rail.trips[0].phase,'entering');
 tickRail(s,arrival);
 assert.equal(s.rail.trips[0].phase,'stopped');
});

test('RC10.8 contract timetable edits stay within the operator terms',()=>{
 const s=freshGame(),offer=s.regional.offers[0];
 assert.ok(acceptOffer(s,offer.id));
 const c=s.regional.contracts[0],w=c.windows![0];
 assert.ok(addContractService(s,c.id,w.id,scheduleFor(s,c.id,w.id)));
 const id=s.rail.services[0].id;
 assert.ok(editSchedule(s,id,{minute:500,dwell:w.minDwell+2}));
 assert.equal(editSchedule(s,id,{minute:w.endMinute+1}),false);
 assert.equal(editSchedule(s,id,{from:'Savana'}),false);
 assert.equal(editSchedule(s,id,{dwell:w.maxDwell+1}),false);
 assert.equal(editSchedule(s,id,{days:[0]}),false);
});

test('RC10.8 unfinished setup expires and releases its slot without leaving a ghost timetable',()=>{
 const s=freshGame(),offer=s.regional.offers[1];
 offer.windows.push({...offer.windows[0],id:'evening',label:'Sore',startMinute:960,endMinute:1140});
 assert.ok(acceptOffer(s,offer.id));
 const c=s.regional.contracts[0],w=c.windows![0];
 assert.ok(addContractService(s,c.id,w.id,scheduleFor(s,c.id,w.id)));
 c.setupDeadlineAt=s.minute+1;c.end=c.setupDeadlineAt;
 advance(s,.5,1);
 assert.equal(c.status,'expired');
 assert.equal(s.rail.services.length,0);
 assert.equal(activeContractCount(s.regional),0);
});

test('RC10.8 renewal is offered three days before expiry and only extends after acceptance',()=>{
 const s=freshGame(),offer=s.regional.offers[0];
 assert.ok(acceptOffer(s,offer.id));
 const c=s.regional.contracts[0],w=c.windows![0];
 assert.ok(addContractService(s,c.id,w.id,scheduleFor(s,c.id,w.id)));
 c.endAt=s.minute+4*1440;c.end=c.endAt;
 const oldEnd=c.endAt;
 advance(s,720,1);
 assert.equal(c.status,'active');
 assert.equal(c.renewalOffer?.status,'pending');
 assert.equal(c.endAt,oldEnd);
 assert.ok(acceptRenewal(s,c.id));
 assert.equal(c.renewalOffer,undefined);
 assert.equal(c.renewalHistory?.at(-1)?.status,'accepted');
 assert.equal(c.endAt,oldEnd+(c.durationDays??14)*1440);
});

test('RC10.8 renewal can be declined without prematurely ending the current contract',()=>{
 const s=freshGame(),offer=s.regional.offers[0];
 assert.ok(acceptOffer(s,offer.id));
 const c=s.regional.contracts[0],w=c.windows![0];
 assert.ok(addContractService(s,c.id,w.id,scheduleFor(s,c.id,w.id)));
 c.endAt=s.minute+4*1440;c.end=c.endAt;
 advance(s,720,1);
 assert.ok(declineRenewal(s,c.id));
 assert.equal(c.renewalOffer,undefined);
 assert.equal(c.renewalHistory?.at(-1)?.status,'declined');
 assert.equal(c.status,'active');
});

test('RC10.8 catalogue replaces expired offers at the 06:00 refresh',()=>{
 const s=freshGame(),expired=s.regional.offers[0].id;
 s.regional.offers[0].expiresAt=s.minute+1440;
 advance(s,720,1);
 assert.equal(s.minute,1800);
 assert.equal(s.regional.offers.some(o=>o.id===expired),false);
 assert.equal(s.regional.offers.length,4); // three regular offers plus the festival special
 assert.ok(s.regional.offers.every(o=>o.issuedAt===1800||o.expiresAt>1800));
});

test('RC11.1 contract tiers follow campaign milestones, not elapsed game days alone',()=>{
 const s=freshGame();
 refreshOffers(s,150*1440+360);
 assert.ok(s.regional.offers.every(o=>o.tier<=1));
 s.progress.level=2;s.regional.offers=[];
 refreshOffers(s,150*1440+360);
 assert.ok(s.regional.offers.every(o=>o.tier<=1));
 qualifyTier2(s);s.regional.offers=[];
 refreshOffers(s,3*1440+360);
 assert.ok(s.regional.offers.every(o=>o.tier<=2));
 assert.ok(s.regional.offers.some(o=>o.tier===2));
});

test('RC10.8 v8 migration preserves legacy services and maps old contract IDs without double-shifting',()=>{
 const old=fresh();old.version=8;
 for(const v of old.rail.services){delete v.timeMode;}
 activateDepot(old.rail);old.rail.services[1].owner='owned';old.rail.services[1].fleetId=77;
 old.regional.contracts.push({id:900,serviceId:1,city:'Kirana',start:360,end:99999,fee:360,kind:'passenger'});
 const before=old.rail.services[0].minute;
 const migrated=migrate(structuredClone(old))!;
 assert.equal(migrated.version,11);
 assert.equal(migrated.rail.services[0].minute,(before+18)%1440);
 assert.equal(migrated.rail.services[0].timeMode,'arrival');
 const ownedBefore=old.rail.services[1].minute;assert.equal(migrated.rail.services[1].minute,(ownedBefore+30)%1440);
 const legacy=migrated.regional.contracts.find(c=>c.id===900)!;
 assert.equal(legacy.legacy,true);
 assert.deepEqual(legacy.serviceIds,[1]);
 assert.equal(migrated.rail.services[0].contractId,900);
 assert.equal(contractLocked(migrated,1),true);
 const again=migrate(structuredClone(migrated))!;
 assert.equal(again.rail.services[0].minute,migrated.rail.services[0].minute);
});

test('RC10.8 contract slot remains occupied until a trip already in progress finishes',()=>{
 const s=freshGame(),offer=s.regional.offers[0];
 assert.ok(acceptOffer(s,offer.id));
 const c=s.regional.contracts[0],w=c.windows![0];
 assert.ok(addContractService(s,c.id,w.id,scheduleFor(s,c.id,w.id)));
 const arrival=s.rail.services[0].minute;
 advance(s,(arrival-18-s.minute)/2,1);
 assert.equal(s.rail.trips[0].phase,'entering');
 c.endAt=s.minute+3;c.end=c.endAt;
 advance(s,1.5,1);
 assert.equal(c.status,'active');
 assert.equal(activeContractCount(s.regional),1);
 advance(s,30,1);
 assert.equal(c.status,'completed');
 assert.equal(activeContractCount(s.regional),0);
 assert.ok((c.performance?.completedTrips??0)>=1);
});

test('RC10.8 cancelling an active contract disables future trips and applies a penalty',()=>{
 const s=freshGame(),offer=s.regional.offers[0];
 assert.ok(acceptOffer(s,offer.id));
 const c=s.regional.contracts[0],w=c.windows![0];
 assert.ok(addContractService(s,c.id,w.id,scheduleFor(s,c.id,w.id)));
 const money=s.money,service=s.rail.services[0];
 assert.ok(cancelContract(s,c.id));
 assert.equal(c.status,'cancelled');
 assert.equal(service.enabled,false);
 assert.ok(s.money<money);
 assert.equal(activeContractCount(s.regional),0);
});
