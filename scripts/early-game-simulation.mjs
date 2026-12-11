import assert from 'node:assert/strict';
import {freshGame,advance} from '../src/state.ts';
import {acceptOffer,addContractService,acceptRenewal,refreshOffers} from '../src/regional.ts';
import {claim,campaignStatus,renovate,renovationReady} from '../src/progression.ts';
import {order} from '../src/commercial.ts';

const s=freshGame();
const schedule=(contract,win)=>addContractService(s,contract.id,win.id,{
 name:`${contract.operatorName} · ${win.label}`,owner:'external',usage:'passenger',cars:[...contract.cars],livery:contract.livery,
 from:contract.origin,to:contract.destination,direction:contract.direction,minute:Math.round((win.startMinute+win.endMinute)/2),
 days:[...win.days],dwell:win.minDwell,travel:120,preferred:1,trackPolicy:'fixed',pass:false,fare:0,fee:contract.fee,enabled:false,
});

for(const offer of s.regional.offers.slice(0,2)){
 assert.ok(acceptOffer(s,offer.id));
 const contract=s.regional.contracts.find(c=>c.offerId===offer.id);
 for(const win of contract.windows)assert.ok(schedule(contract,win));
}
const replenish=()=>{
 const orders=[['wana','beans'],['wana','tea_leaf'],['savana','flour'],['sentana','water'],['sentana','snack'],['wana','milk']];
 for(const [supplier,sku] of orders)assert.ok(order(s,supplier,sku,20),`Unable to order ${sku} on day ${Math.floor(s.minute/1440)+1}`);
};

let renovationDay=0,localContractReady=false;
for(let day=1;day<=30;day++){
 advance(s,720,1);
 if(s.passengers.boarded+s.passengers.alighted>=100&&!s.progress.claimed.includes('first'))claim(s,'first');
 for(const c of s.regional.contracts)if(c.renewalOffer?.status==='pending')acceptRenewal(s,c.id);
 if(day===4||day===14||day===24)replenish();
 if(s.progress.level===1&&renovationReady(s)){
  assert.ok(renovate(s));renovationDay=day+1;refreshOffers(s,s.minute);
 }
 if(s.progress.level>=2&&!localContractReady){
  const offer=s.regional.offers.find(o=>o.operatorId==='local_network');
  if(offer){assert.ok(acceptOffer(s,offer.id));const c=s.regional.contracts.find(x=>x.offerId===offer.id);for(const win of c.windows)assert.ok(schedule(c,win));localContractReady=true;}
 }
}
const status=campaignStatus(s);
const summary={
 days:Math.floor(s.minute/1440)+1,renovationDay,money:Math.round(s.money),level:s.progress.level,
 contractTrips:s.regional.contracts.reduce((n,c)=>n+(c.performance?.completedTrips??0),0),
 punctuality:Math.round(100*s.regional.contracts.reduce((n,c)=>n+(c.performance?.onTimeTrips??0),0)/Math.max(1,s.regional.contracts.reduce((n,c)=>n+(c.performance?.completedTrips??0),0))),
 passengerActivity:s.passengers.boarded+s.passengers.alighted,shopSales:Object.values(s.commerce.shops).reduce((n,sh)=>n+sh.sales,0),
 campaignStages:status.completedStages,currentChapter:status.current?.id??'complete',localContractReady,
};
assert.ok(renovationDay>0,'First renovation should be achievable in the opening playthrough');
assert.ok(localContractReady,'Local multi-window contract should be offered after the first renovation');
assert.ok(status.completedStages>=2,'Reliable Service chapter should be recorded permanently');
console.log(JSON.stringify(summary));
