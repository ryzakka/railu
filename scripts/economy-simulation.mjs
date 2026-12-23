import {fresh,advance,build} from '../src/state.ts';
import {order,purchaseNeeds,quote,suppliers,setPrice,assortment,products,warehouseUsed} from '../src/commercial.ts';
import {addLane,setPlatform,buyFleet,addService} from '../src/railway.ts';
import {activateDepot} from '../src/depot.ts';
import {hire} from '../src/employees.ts';
import {operatingReport} from '../src/finance.ts';
const run=(strategy)=>{const s=fresh();activateDepot(s.rail);if(strategy==='expansive'){addLane(s);setPlatform(s,2,32);const v=s.rail.services[0];if(buyFleet(s,'Test',['economy'],'green_gold'))addService(s,{...v,name:'Test owned',owner:'owned',fleetId:s.rail.fleet.at(-1).id,cars:['economy'],minute:810,preferred:2,fare:25,fee:0});}const byService={};
 let min=s.money;for(let d=0;d<30;d++){if(strategy!=='conservative')for(const [k,n] of Object.entries(purchaseNeeds(s.commerce,s.regional.cargoOrders))){const best=[...suppliers].sort((a,b)=>quote(a.id,k,s.minute)-quote(b.id,k,s.minute))[0];const q=Math.min(n,Math.max(0,s.commerce.capacity-warehouseUsed(s.commerce)));if(q&&s.money>=q*quote(best.id,k,s.minute)+500)order(s,best.id,k,q);}const start=s.minute;
 advance(s,720,1);
 for(const trip of s.rail.departures??[]){
  if(trip.at<start||!trip.passengerService)continue;
  const row=byService[trip.serviceId]??={name:trip.name,boarded:0,misses:{}};
  row.boarded+=trip.boarded;
  for(const [cause,n] of Object.entries(trip.misses))row.misses[cause]=(row.misses[cause]??0)+n;
 }
 min=Math.min(min,s.money);}const r=operatingReport(s,30);return {strategy,days:30,cash:s.money,minCash:min,boarded:s.passengers.boarded,missed:s.passengers.missed,shopSales:s.commerce.ledger.reduce((n,r)=>n+r.sales,0),operating:r.reduce((n,r)=>n+r.net,0),fleet:s.rail.fleet.length,byService};};for(const k of ['conservative','balanced','expansive'])console.log(JSON.stringify(run(k)));
