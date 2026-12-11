import {freshGame,advance} from '../src/state.ts';
import {acceptOffer,addContractService,contractFinanceTotals,refreshOffers} from '../src/regional.ts';
import {qualifyTier3} from './campaign-fixtures.mjs';

function addContractWindow(s,contract,window){
 const minute=Math.round((window.startMinute+window.endMinute)/2);
 return addContractService(s,contract.id,window.id,{name:`${contract.operatorName} · ${window.label}`,owner:'external',usage:contract.category==='freight'?'cargo':'passenger',cars:[...contract.cars],livery:contract.livery,from:contract.origin,to:contract.destination,direction:contract.direction,minute,days:[...window.days],dwell:window.minDwell,travel:120,preferred:1,trackPolicy:'fixed',pass:false,fare:0,fee:contract.fee,enabled:false});
}

function passengerScenario(){
 const s=freshGame();for(const shop of Object.values(s.commerce.shops))shop.stock={};const offer=s.regional.offers[0];if(!acceptOffer(s,offer.id))throw new Error('Could not accept starter passenger offer');
 const contract=s.regional.contracts.find(c=>c.offerId===offer.id);if(!addContractWindow(s,contract,contract.windows[0]))throw new Error('Could not configure passenger timetable');
 let minCash=s.money;for(let day=0;day<14;day++){advance(s,720,1);minCash=Math.min(minCash,s.money);}
 return {scenario:'starter-passenger-contract',days:14,cash:s.money,minCash,status:contract.status,completed:contract.performance.completedTrips,onTime:contract.performance.onTimeTrips,delayed:contract.performance.delayedTrips,missed:contract.performance.missedTrips,contractFinance:contractFinanceTotals(contract),operatorTrust:s.regional.operatorTrust[contract.operatorId]};
}

function outboundFreightScenario(){
 const s=freshGame();s.money=100000;qualifyTier3(s);let minCash=s.money;
 refreshOffers(s,s.minute);const offer=s.regional.offers.find(o=>o.freight?.operation==='load');if(!offer)throw new Error('No tier-3 outbound freight offer was generated');
 s.commerce.warehouse[offer.freight.sku]=100;s.commerce.warehouseCosts??={};s.commerce.warehouseCosts[offer.freight.sku]=4;
 if(!acceptOffer(s,offer.id))throw new Error('Could not accept outbound freight offer');const contract=s.regional.contracts.find(c=>c.offerId===offer.id);if(!addContractWindow(s,contract,contract.windows[0]))throw new Error('Could not configure outbound freight timetable');
 const service=s.rail.services.find(v=>v.contractId===contract.id),arrival=Math.floor(s.minute/1440)*1440+service.minute;
 advance(s,Math.max(0,(arrival-18-s.minute)/2),1);advance(s,30,1);minCash=Math.min(minCash,s.money);
 return {scenario:'tier-3-outbound-postal-freight',days:1,cash:s.money,minCash,status:contract.status,completed:contract.performance.completedTrips,missedCargoUnits:contract.performance.missedCargoUnits,handledCargoUnits:contract.performance.handledCargoUnits,manifest:s.regional.manifests.at(-1)?.status,warehouseRemaining:s.commerce.warehouse[offer.freight.sku]??0,contractFinance:contractFinanceTotals(contract)};
}

for(const result of [passengerScenario(),outboundFreightScenario()])console.log(JSON.stringify(result));
