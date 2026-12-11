import {qualifyTier2,qualifyTier3} from '../scripts/campaign-fixtures.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {freshGame,advance,migrate} from '../src/state.ts';
import {acceptOffer,addContractService,contractEconomics,contractFinanceTotals,refreshOffers,canAcceptOffer} from '../src/regional.ts';
import {contractReport} from '../src/finance.ts';

function scheduleFor(s:ReturnType<typeof freshGame>,contractId:number,windowId:string){
 const c=s.regional.contracts.find(x=>x.id===contractId)!;
 const w=c.windows!.find(x=>x.id===windowId)!;
 return {name:`${c.operatorName} · ${w.label}`,owner:'external' as const,usage:c.category==='freight'?'cargo' as const:'passenger' as const,cars:[...c.cars!],livery:c.livery!,from:c.origin!,to:c.destination!,direction:c.direction!,minute:Math.round((w.startMinute+w.endMinute)/2),days:[...w.days],dwell:w.minDwell,travel:120,preferred:1,trackPolicy:'fixed' as const,pass:false,fare:0,fee:c.fee,enabled:false};
}

test('RC11 contract economics estimate repeated windows, risk, handling cost and tax',()=>{
 const s=freshGame();qualifyTier2(s);refreshOffers(s,30*1440+360);
 const offer=s.regional.offers.find(o=>o.category==='freight');assert.ok(offer);
 const estimate=contractEconomics(offer!);
 assert.equal(estimate.tripsPerWeek,offer!.windows.reduce((n,w)=>n+w.days.length,0));
 assert.ok(estimate.expectedTrips>0);assert.ok(estimate.units>0);assert.ok(estimate.handlingCost>0);assert.ok(estimate.net<estimate.gross);
});

test('RC11 tier 2 catalogue exposes freight opportunities after both progression gates',()=>{
 const s=freshGame();qualifyTier2(s);refreshOffers(s,30*1440+360);
 const freight=s.regional.offers.find(o=>o.category==='freight');assert.ok(freight);assert.ok(freight!.tier<=2);assert.equal(canAcceptOffer(s,freight!.id),true);
});

test('RC11 special event offers are time-limited and trade events can offer freight contracts',()=>{
 const s=freshGame();qualifyTier2(s);refreshOffers(s,3*1440+360);
 const special=s.regional.offers.find(o=>o.specialEvent?.eventId==='trade');assert.ok(special);assert.equal(special!.category,'freight');assert.ok(special!.specialEvent!.expiresAt> s.minute);
 const festival=freshGame();refreshOffers(festival,1440+360);const festivalOffer=festival.regional.offers.find(o=>o.specialEvent?.eventId==='festival');assert.ok(festivalOffer);assert.equal(festivalOffer!.specialEvent!.bonusMultiplier,1.2);
});

test('RC11 freight contract creates and settles a manifest during dwell before paying the service fee',()=>{
 const s=freshGame();qualifyTier2(s);refreshOffers(s,30*1440+360);const offer=s.regional.offers.find(o=>o.category==='freight')!;
 assert.ok(acceptOffer(s,offer.id));const c=s.regional.contracts.find(x=>x.offerId===offer.id)!;const w=c.windows![0];assert.ok(addContractService(s,c.id,w.id,scheduleFor(s,c.id,w.id)));
 assert.equal(c.status,'active');const contractService=s.rail.services.find(v=>v.contractId===c.id)!;assert.equal(contractService.usage,'cargo');
 const arrival=contractService.minute;advance(s,(arrival-18-s.minute)/2,1);advance(s,9,1);
 assert.equal(s.rail.trips[0]?.phase,'stopped');assert.equal(s.regional.manifests.at(-1)?.status,'unloading');
 const before=s.money;advance(s,(c.freight!.handlingMinutes)/2,1);
 const manifest=s.regional.manifests.at(-1)!;assert.equal(manifest.status,'handled');assert.equal(c.performance?.handledCargoUnits,c.freight!.unitsPerTrip);assert.ok(s.money>before);
 advance(s,(c.windows![0].minDwell-c.freight!.handlingMinutes+18)/2,1);
 assert.ok((c.finance?.serviceIncome??0)>0);assert.ok((c.finance?.handlingIncome??0)>0);assert.ok((c.finance?.handlingCost??0)>0);assert.equal(c.finance?.settledTrips,1);
 const totals=contractFinanceTotals(c);assert.ok(totals.income>0);assert.ok(totals.net<totals.income);
 const report=contractReport(s,0).find(r=>r.id===c.id);assert.ok(report);assert.equal(report!.handledUnits,c.freight!.unitsPerTrip);
});

test('RC11 missed partner service incurs a visible contract penalty and lowers contribution',()=>{
 const s=freshGame(),offer=s.regional.offers[0];assert.ok(acceptOffer(s,offer.id));const c=s.regional.contracts.find(x=>x.offerId===offer.id)!;const w=c.windows![0];assert.ok(addContractService(s,c.id,w.id,scheduleFor(s,c.id,w.id)));
 s.rail.mode='manual';const before=s.money;const scheduled=s.rail.services[0].minute;advance(s,(scheduled-18-s.minute)/2,1);advance(s,100,1);
 assert.ok((c.performance?.missedTrips??0)>0);assert.ok((c.finance?.penalties??0)>0);assert.ok(s.money<before);
});

test('RC11 v9 saves migrate to v10 without shifting arrival time or losing contract records',()=>{
 const old=freshGame();old.version=9;old.rail.services.push({...freshGame().rail.services[0]??{id:0},id:77,minute:480,contractId:900});const minute=old.rail.services[0].minute;
 old.rail.routeDays=[{day:1,serviceId:77,contractId:900,name:'Legacy partner',from:'Lembah',to:'Kirana',tickets:0,boarded:0,revenue:0,fees:640,cost:0,completed:3}];
 old.regional.contracts.push({id:900,kind:'regional',category:'passenger',status:'completed',serviceIds:[77],fee:200,end:99999,performance:{completedTrips:3,onTimeTrips:2,delayedTrips:1,missedTrips:0}});delete old.regional.manifests;delete old.regional.nextManifestId;
 const migrated=migrate(structuredClone(old))!;assert.equal(migrated.version,11);assert.equal(migrated.rail.services[0]?.minute,minute);
 const c=migrated.regional.contracts.find(x=>x.id===900)!;assert.equal(c.performance?.completedTrips,3);assert.equal(c.finance?.serviceIncome,640);assert.ok(Array.isArray(migrated.regional.manifests));assert.equal(migrated.regional.nextManifestId,1);
});

test('RC11 outbound freight contract reserves warehouse goods and recognizes cargo cost once',()=>{
 const s=freshGame();qualifyTier3(s);refreshOffers(s,60*1440+360);const offer=s.regional.offers.find(o=>o.freight?.operation==='load');assert.ok(offer);
 const sku=offer!.freight!.sku!;s.commerce.warehouse[sku]=offer!.freight!.unitsPerTrip+4;s.commerce.warehouseCosts??={};s.commerce.warehouseCosts[sku]=7;
 assert.ok(acceptOffer(s,offer!.id));const c=s.regional.contracts.find(x=>x.offerId===offer!.id)!;const w=c.windows![0];assert.ok(addContractService(s,c.id,w.id,scheduleFor(s,c.id,w.id)));
 const contractService=s.rail.services.find(v=>v.contractId===c.id)!;const arrival=contractService.minute;advance(s,(arrival-18-s.minute)/2,1);advance(s,9,1);
 const manifest=s.regional.manifests.at(-1)!;assert.equal(manifest.status,'loading');assert.equal(s.commerce.warehouse[sku],4);
 advance(s,c.freight!.handlingMinutes/2,1);assert.equal(manifest.status,'handled');assert.equal(c.finance?.cargoCost,c.freight!.unitsPerTrip*7);assert.ok((c.finance?.handlingIncome??0)>0);
 const totals=contractFinanceTotals(c);assert.ok(totals.cost>=(c.freight!.unitsPerTrip*7));
});

test('RC11 catalogue prevents accepting a contract on an incompatible platform type',()=>{
 const s=freshGame(),passenger=s.regional.offers[0];s.rail.lanes[0].usage='cargo';s.rail.lanes[0].freight=true;assert.equal(canAcceptOffer(s,passenger.id),false);
 const freightGame=freshGame();qualifyTier2(freightGame);refreshOffers(freightGame,30*1440+360);const freightOffer=freightGame.regional.offers.find(o=>o.category==='freight')!;freightGame.rail.lanes[0].usage='passenger';assert.equal(canAcceptOffer(freightGame,freightOffer.id),false);
});

test('RC11 freight loading shortage creates a failed manifest and charges the operator penalty',()=>{
 const s=freshGame();qualifyTier3(s);refreshOffers(s,60*1440+360);const offer=s.regional.offers.find(o=>o.freight?.operation==='load')!;assert.ok(offer);
 assert.ok(acceptOffer(s,offer.id));const c=s.regional.contracts.find(x=>x.offerId===offer.id)!;const w=c.windows![0];assert.ok(addContractService(s,c.id,w.id,scheduleFor(s,c.id,w.id)));
 const contractService=s.rail.services.find(v=>v.contractId===c.id)!;const arrival=contractService.minute;advance(s,(arrival-18-s.minute)/2,1);advance(s,9,1);
 assert.equal(s.regional.manifests.at(-1)?.status,'missed');assert.equal(c.performance?.missedCargoUnits,c.freight!.unitsPerTrip);assert.ok((c.finance?.penalties??0)>0);
});

test('RC11 temporary special offers do not consume regular catalogue capacity',()=>{
 const s=freshGame();refreshOffers(s,1440+360);const regular=()=>s.regional.offers.filter(o=>!o.specialEvent);assert.equal(regular().length,3);assert.equal(s.regional.offers.filter(o=>o.specialEvent).length,1);
 const offer=regular()[0];assert.ok(acceptOffer(s,offer.id));assert.equal(regular().length,3);assert.equal(s.regional.offers.filter(o=>o.specialEvent).length,1);
});

test('RC11 on-time and delayed partner settlements apply the advertised quality adjustment',()=>{
 const run= (late:boolean)=>{const s=freshGame(),offer=s.regional.offers[0];assert.ok(acceptOffer(s,offer.id));const c=s.regional.contracts.find(x=>x.offerId===offer.id)!;const w=c.windows![0];assert.ok(addContractService(s,c.id,w.id,scheduleFor(s,c.id,w.id)));const service=s.rail.services[0],arrival=service.minute;advance(s,(arrival-18-s.minute)/2,1);advance(s,9,1);if(late){const trip=s.rail.trips[0];assert.ok(trip);trip.scheduled-=20;}advance(s,(service.dwell+18)/2,1);return {fee:c.fee,adjustment:c.finance!.qualityAdjustment,settled:c.finance!.settledTrips};};
 const onTime=run(false),delayed=run(true);assert.equal(onTime.settled,1);assert.equal(delayed.settled,1);assert.equal(onTime.adjustment,Math.round(onTime.fee*1.05)-onTime.fee);assert.equal(delayed.adjustment,Math.round(delayed.fee*.9)-delayed.fee);
});
