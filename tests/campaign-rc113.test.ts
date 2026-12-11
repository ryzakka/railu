import test from 'node:test';
import assert from 'node:assert/strict';
import {freshGame,advance,migrate} from '../src/state.ts';
import {acceptOffer,addContractService,refreshOffers} from '../src/regional.ts';
import {campaignStatus,syncCampaignProgress} from '../src/progression.ts';
import {qualifyTier2} from '../scripts/campaign-fixtures.mjs';
import {qualifyLevel2} from '../scripts/campaign-fixtures.mjs';

function draft(s:ReturnType<typeof freshGame>,contractId:number,windowId:string){
 const c=s.regional.contracts.find(x=>x.id===contractId)!,w=c.windows!.find(x=>x.id===windowId)!;
 return {name:`${c.operatorName} · ${w.label}`,owner:'external' as const,usage:'passenger' as const,cars:[...c.cars!],livery:c.livery!,from:c.origin!,to:c.destination!,direction:c.direction!,minute:Math.round((w.startMinute+w.endMinute)/2),days:[...w.days],dwell:w.minDwell,travel:120,preferred:1,trackPolicy:'fixed' as const,pass:false,fare:0,fee:c.fee,enabled:false};
}

test('RC11.3 new-game station opens with limited shelf stock and no premature specialist payroll',()=>{
 const s=freshGame();
 assert.equal(s.rail.services.length,0);assert.equal(s.rail.fleet.length,0);
 assert.deepEqual(s.commerce.shops[2].stock,{beans:12,tea_leaf:12,flour:12,water:12});
 assert.deepEqual(s.commerce.shops[3].stock,{water:12,snack:12,milk:12});
 assert.equal(s.staff.employees.length,9);
 assert.equal(s.staff.employees.some(e=>e.role==='driver'||e.role==='workshop'||e.role==='information'),false);
 assert.equal(s.staff.employees.some(e=>e.role==='porter'),true);
 assert.equal(s.regional.offers.find(o=>o.kind==='feeder')?.durationDays,21);
});

test('RC11.3 opening shop stock attracts visitors and produces real sales before any train schedule exists',()=>{
 const s=freshGame();advance(s,300,1);
 assert.equal(s.rail.services.length,0);
 assert.ok(s.commerce.shops[2].sales+s.commerce.shops[3].sales>0);
 assert.ok(s.money>12000);
});

test('RC11.3 ordinary two-window local contract appears after the first renovation, not as an event dependency',()=>{
 const s=freshGame();qualifyLevel2(s);s.progress.level=2;syncCampaignProgress(s);
 assert.equal(campaignStatus(s).completedStages,2);
 assert.equal(s.regional.offers.some(o=>o.operatorId==='local_network'),false);
 refreshOffers(s,s.minute);
 const offer=s.regional.offers.find(o=>o.operatorId==='local_network');
 assert.ok(offer);assert.equal(offer!.tier,1);assert.equal(offer!.category,'passenger');
 assert.deepEqual(offer!.windows.map(w=>w.id),['afternoon','evening']);
});

test('RC11.3 the unlocked local contract can complete the Local Station multi-window objective',()=>{
 const s=freshGame();qualifyLevel2(s);s.progress.level=2;s.passengers.boarded=500;s.rail.completed=20;
 s.regional.contracts.push({id:901,kind:'regional',category:'passenger',status:'completed',operatorId:'prior_partner',origin:'Lembah',destination:'Savana',serviceIds:[2],windows:[{id:'day',label:'Siang',startMinute:600,endMinute:840,days:[0,1,2,3,4,5,6],minDwell:10,maxDwell:24}],windowServiceIds:{day:2},performance:{completedTrips:15,onTimeTrips:15,delayedTrips:0,missedTrips:0},fee:200,end:99999});
 s.rail.services.push({...s.rail.services[0],id:2,to:'Savana',minute:720,enabled:false});
 syncCampaignProgress(s);assert.equal(campaignStatus(s).completedStages,2);
 refreshOffers(s,s.minute);const offer=s.regional.offers.find(o=>o.operatorId==='local_network');assert.ok(offer);
 assert.ok(acceptOffer(s,offer!.id));const c=s.regional.contracts.find(x=>x.operatorId==='local_network')!;
 for(const w of c.windows!)assert.ok(addContractService(s,c.id,w.id,draft(s,c.id,w.id)));
 syncCampaignProgress(s);
 assert.equal(campaignStatus(s).completedStages,3);
 assert.equal(campaignStatus(s).current?.id,'bisnis');
});


test('RC11.3 an existing v11 save at the Reliable Service milestone receives the local offer on load',()=>{
 const s=freshGame();qualifyLevel2(s);s.progress.level=2;syncCampaignProgress(s);
 const loaded=migrate(structuredClone(s))!;
 assert.equal(loaded.version,11);
 assert.ok(loaded.regional.offers.some(o=>o.operatorId==='local_network'));
});

test('RC11.3 the local-only offer leaves the catalogue after the Local Station chapter is complete',()=>{
 const s=freshGame();qualifyTier2(s);refreshOffers(s,s.minute);
 assert.equal(campaignStatus(s).completedStages,3);
 assert.equal(s.regional.offers.some(o=>o.operatorId==='local_network'),false);
});

test('RC11.3 one-minute fog hold is on time while a material delay in fog is still penalized',()=>{
 const run=(late:boolean)=>{const s=freshGame();s.progress.weather='fog';const offer=s.regional.offers[0];
  assert.ok(acceptOffer(s,offer.id));const c=s.regional.contracts.find(x=>x.offerId===offer.id)!;const w=c.windows![0];
  assert.ok(addContractService(s,c.id,w.id,draft(s,c.id,w.id)));
  const service=s.rail.services.find(v=>v.contractId===c.id)!;
  advance(s,(service.minute-18-s.minute)/2,1);advance(s,9,1);if(late)s.rail.trips[0].scheduled-=20;advance(s,(service.dwell+19)/2,1);
  return {s,c};};
 const onTime=run(false);assert.equal(onTime.c.performance?.completedTrips,1);assert.equal(onTime.c.performance?.onTimeTrips,1);assert.equal(onTime.c.performance?.delayedTrips,0);assert.equal(onTime.s.rail.delayed,0);assert.ok((onTime.c.finance?.qualityAdjustment??0)>0);
 const delayed=run(true);assert.equal(delayed.c.performance?.completedTrips,1);assert.equal(delayed.c.performance?.onTimeTrips,0);assert.equal(delayed.c.performance?.delayedTrips,1);assert.equal(delayed.s.rail.delayed,1);assert.ok((delayed.c.finance?.qualityAdjustment??0)<0);
});
