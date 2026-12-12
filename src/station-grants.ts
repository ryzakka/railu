import {campaignMetrics,recordCash,type CampaignMetrics} from './progression.ts';
import {activeContractCount,contractCapacity,offerEligibility} from './regional.ts';
import {allowsPassengers} from './railway.ts';
import type {State} from './state.ts';

const everyDay=(days:readonly number[])=>[0,1,2,3,4,5,6].every(day=>days.includes(day));

export function dailyPassengerContracts(s:State){
 return s.regional.contracts.filter(c=>c.category!=='freight'&&c.status==='active'&&s.rail.services.some(v=>
  v.enabled&&!v.pass&&allowsPassengers(v)&&everyDay(v.days)
  &&(v.contractId===c.id||c.serviceIds?.includes(v.id)||c.serviceId===v.id)));
}

export function recommendedSecondOffer(s:State){
 return s.regional.offers.filter(o=>o.category==='passenger'&&o.windows.some(w=>everyDay(w.days))&&!offerEligibility(s,o).length)
  .sort((a,b)=>Number(!!a.specialEvent)-Number(!!b.specialEvent)||b.fee-a.fee)[0];
}

export function secondDailyContractRoute(s:State){
 const daily=dailyPassengerContracts(s);
 if(s.progress.level!==1||daily.length>=2)return 'progress:0';
 for(const contract of s.regional.contracts){
  if(contract.category==='freight'||contract.status!=='setup'||!contract.windows?.some(w=>everyDay(w.days)))continue;
  const window=contract.windows.find(w=>contract.windowServiceIds?.[w.id]===undefined);
  if(window)return `region:contract:${contract.id}:${window.id}`;
 }
 if(activeContractCount(s.regional)>=contractCapacity(s.progress.level))return 'region:1:active';
 const offer=recommendedSecondOffer(s);
 return offer?`region:offer:${offer.id}`:'region:1:daily';
}

type GrantMetric=keyof CampaignMetrics|'reliableDailyContracts';
type GrantGoal=readonly [metric:GrantMetric,target:number,id:string,en:string];
type StationGrant={
 id:string;level:number;amount:number;title:readonly [string,string];goals:readonly GrantGoal[];
 action?:readonly [id:string,en:string,route:string];
};

const stationGrants:readonly StationGrant[]=[
 {id:'grant-daily',level:1,amount:3000,title:['Layanan harian andal','Reliable daily service'],goals:[
  ['reliableDailyContracts',2,'Kontrak harian dengan perjalanan tepat waktu','Daily contracts with an on-time trip'],
  ['passengerActivity',100,'Penumpang naik atau turun','Passenger boardings and alightings'],
 ]},
 {id:'grant-shops',level:2,amount:4500,title:['Pertokoan siap buka','Shops ready to open'],goals:[
  ['activeShops',3,'Toko dengan jam buka','Shops with opening hours'],['staffedShops',2,'Toko dengan kasir','Shops with cashiers'],
 ],action:['Kelola toko','Manage shops','commerce:shops']},
 {id:'grant-supply',level:2,amount:4500,title:['Rak terisi, toko ramai','Stocked shelves, busy shops'],goals:[
  ['hasSupplyOrder',1,'Pemesanan pasokan','Supply order'],['shopSales',100,'Barang terjual','Items sold'],
 ],action:['Pesan stok','Order supplies','commerce:needs']},
 {id:'grant-network',level:3,amount:9000,title:['Jaringan antarkota','Intercity network'],goals:[
  ['destinations',3,'Kota tujuan','Destinations'],['activePassengerServices',3,'Jadwal penumpang aktif','Active passenger schedules'],
 ],action:['Buka jadwal','Open timetable','rail:schedule']},
 {id:'grant-owned',level:3,amount:9000,title:['Armada sendiri beroperasi','Own fleet in service'],goals:[
  ['ownedTrips',5,'Perjalanan armada sendiri','Owned train trips'],['passengerActivity',1000,'Penumpang naik atau turun','Passenger boardings and alightings'],
 ],action:['Buka armada','Open fleet','rail:fleet']},
 {id:'grant-hub',level:4,amount:18000,title:['Stasiun penghubung','Connecting station'],goals:[
  ['destinations',4,'Kota tujuan','Destinations'],['activePassengerServices',4,'Jadwal penumpang aktif','Active passenger schedules'],
 ],action:['Buka jadwal','Open timetable','rail:schedule']},
 {id:'grant-reputation',level:4,amount:18000,title:['Pilihan penumpang','Passenger favourite'],goals:[
  ['reputation',60,'Reputasi','Reputation'],['passengerActivity',3000,'Penumpang naik atau turun','Passenger boardings and alightings'],
 ]},
 {id:'grant-platform',level:5,amount:35000,title:['Peron untuk kereta cepat','High-speed platform'],goals:[
  ['highSpeedPlatform',1,'Peron siap untuk kereta cepat','High-speed-ready platform'],
  ['activePassengerServices',5,'Jadwal penumpang aktif','Active passenger schedules'],
 ],action:['Kelola peron','Manage platforms','rail:infra']},
 {id:'grant-terminal',level:5,amount:35000,title:['Siap jadi terminal nasional','Ready for a national terminal'],goals:[
  ['reputation',70,'Reputasi','Reputation'],['passengerActivity',7500,'Penumpang naik atau turun','Passenger boardings and alightings'],
 ]},
];

export function stationGrantProgress(s:State,metrics=campaignMetrics(s)){
 const reliableDailyContracts=s.progress.level===1?dailyPassengerContracts(s).filter(c=>(c.performance?.onTimeTrips??0)>0).length:0;
 const values={...metrics,reliableDailyContracts};
 return stationGrants.filter(g=>g.level===s.progress.level).map(grant=>({
  grant,paid:s.progress.claimed.includes(grant.id),
  goals:grant.goals.map(([metric,target,id,en])=>({value:values[metric],target,id,en})),
 }));
}

export function awardStationGrants(s:State,metrics?:CampaignMetrics){
 if(!stationGrants.some(g=>g.level===s.progress.level&&!s.progress.claimed.includes(g.id)))return 0;
 let amount=0;
 for(const {grant,paid,goals} of stationGrantProgress(s,metrics)){
  if(paid||goals.some(g=>g.value<g.target))continue;
  s.progress.claimed.push(grant.id);
  amount+=grant.amount;
 }
 s.money+=amount;
 recordCash(s,amount);
 return amount;
}
