import {standings,networkDemand} from './league.ts';
import {activeEvent} from './season.ts';
import {benefit,type Outpost} from './network.ts';
import {identityDemand} from './station-identity.ts';
import {settlement,districtDemand} from './districts.ts';
import {saveDeparture} from './departure-report.ts';
import {
  allowsCargo, allowsPassengers, addService, cities, isCargoCar, length,
  platformFits, platformUsage, routeDay, scheduleConflicts, servicePlatform,
  type Car, type Livery, type Rail, type Service,
} from './railway.ts';
import {eventMultiplier, regionalEvent} from './balancing.ts';
import {products, quote, warehouseUsed, stageFreight, recordProcurement, unitCost, type Commerce} from './commercial.ts';
import {campaignContractTier,campaignStatus,type CampaignWorld} from './progression.ts';

export type City={outpost?:Outpost,name:string,population:number,economy:number,industry:number,tourism:number,served:number};
export type ContractKind='feeder'|'regional'|'commuter'|'intercity'|'express'|'night'|'tourism'|'postal'|'national'|'passenger'|'freight'|'container'|'bulk'|'industrial'|'highspeed';
export type FreightManifestKind='parcel'|'container'|'bulk'|'mail'|'liquid'|'industrial';
export type FreightTerms={manifest:FreightManifestKind,operation:'unload'|'load',sku?:string,unitsPerTrip:number,handlingFeePerUnit:number,handlingCostPerUnit:number,cargoCostPerUnit?:number,handlingMinutes:number};
export type ContractWindow={id:string,label:string,startMinute:number,endMinute:number,days:number[],minDwell:number,maxDwell:number};
export type ContractRequirements={minLevel:number,minReputation:number,minPlatformLength:number,platformUsage?:'mixed'|'cargo'};
export type ContractSpecial={eventId:'festival'|'trade'|'holiday'|'league',title:string,bonusMultiplier:number,expiresAt:number};
export type ContractOffer={id:number,operatorId:string,operatorName:string,kind:ContractKind,category:'passenger'|'freight',tier:number,origin:string,destination:string,direction:'east'|'west',cars:Car[],livery:Livery,issuedAt:number,expiresAt:number,durationDays:number,setupDays:number,fee:number,windows:ContractWindow[],requirements:ContractRequirements,demand:number,description:string,freight?:FreightTerms,specialEvent?:ContractSpecial,missedPenaltyRate?:number};
export type ContractStatus='setup'|'active'|'completed'|'cancelled'|'expired'|'failed';
export type ContractPerformance={completedTrips:number,onTimeTrips:number,delayedTrips:number,missedTrips:number,freightTrips?:number,handledCargoUnits?:number,missedCargoUnits?:number,missedCargoTrips?:number};
export type ContractFinance={serviceIncome:number,qualityAdjustment:number,handlingIncome:number,handlingCost:number,cargoCost:number,penalties:number,settledTrips:number,handledUnits:number};
export type ContractFinanceTotals={income:number,cost:number,net:number};
export type RenewalOffer={offeredAt:number,expiresAt:number,durationDays:number,fee:number,status:'pending'|'accepted'|'declined'};
export type Contract={id:number,offerId?:number,operatorId?:string,operatorName?:string,kind:ContractKind,category?:'passenger'|'freight',tier?:number,origin?:string,destination?:string,direction?:'east'|'west',cars?:Car[],livery?:Livery,status?:ContractStatus,acceptedAt?:number,setupDeadlineAt?:number,startAt?:number,endAt?:number,durationDays?:number,fee:number,windows?:ContractWindow[],serviceIds?:number[],windowServiceIds?:Record<string,number>,performance?:ContractPerformance,finance?:ContractFinance,freight?:FreightTerms,requirements?:ContractRequirements,specialEvent?:ContractSpecial,missedPenaltyRate?:number,renewalOffer?:RenewalOffer,renewalHistory?:RenewalOffer[],renewalForEnd?:number,legacy?:boolean,serviceId?:number,city?:string,start?:number,end:number};
export type CargoManifest={id:number,tripId:number,contractId:number,serviceId:number,kind:FreightManifestKind,operation:'unload'|'load',sku?:string,units:number,cargoCost:number,startedAt:number,completesAt:number,status:'unloading'|'loading'|'handled'|'missed'};
export type Regional={cities:City[],offers:ContractOffer[],contracts:Contract[],nextId:number,nextOfferId:number,offerSeed:number,operatorTrust:Record<string,number>,lastTick:number,completedCargo:number,cargoRevenue:number,cargoOrders:{id:number,city:string,sku:string,qty:number,cost:number,recorded?:boolean}[],cargoSeen:number[],manifests:CargoManifest[],nextManifestId:number};
export type RegionWorld=CampaignWorld & {money:number,regional?:Regional,commerce?:Commerce};

const EVERY_DAY=[0,1,2,3,4,5,6];
const PAIRS:[string,string][]=[['Lembah','Kirana'],['Arunika','Savana'],['Pesisir','Samudra'],['Cakrawala','Nirmala'],['Wana','Hayuna'],['Adikara','Sentana'],['Kirana','Pesisir'],['Samudra','Arunika'],['Nirmala','Lembah'],['Hayuna','Cakrawala']];
type Template={kind:ContractKind,tier:number,minCampaignStage?:number,maxCampaignStage?:number,operatorId:string,operatorName:string,category?:'passenger'|'freight',cars:Car[],livery:Livery,fee:number,durationDays:number,windows:ContractWindow[],demand:number,description:string,freight?:FreightTerms};
const window=(id:string,label:string,start:number,end:number,days=EVERY_DAY,minDwell=10,maxDwell=24):ContractWindow=>({id,label,startMinute:start,endMinute:end,days:[...days],minDwell,maxDwell});
const freight=(manifest:FreightManifestKind,unitsPerTrip:number,handlingFeePerUnit:number,handlingCostPerUnit:number,handlingMinutes:number,operation:'unload'|'load'='unload',sku?:string,cargoCostPerUnit?:number):FreightTerms=>({manifest,unitsPerTrip,handlingFeePerUnit,handlingCostPerUnit,handlingMinutes,operation,...(sku?{sku}:{}),...(cargoCostPerUnit===undefined?{}:{cargoCostPerUnit})});
const TEMPLATES:Template[]=[
 {kind:'feeder',tier:1,operatorId:'lembah_local',operatorName:'Lembah Lokal',cars:['economy','economy'],livery:'green_gold',fee:220,durationDays:21,windows:[window('morning','Pagi',390,600)],demand:.8,description:'Layanan pengumpan antarkota dengan satu kedatangan setiap hari.'},
 {kind:'regional',tier:1,operatorId:'regional_transit',operatorName:'Rail Regional',cars:['economy','economy'],livery:'blue_cream',fee:280,durationDays:21,windows:[window('midday','Siang',600,840)],demand:1,description:'Layanan regional reguler dengan permintaan stabil.'},
 {kind:'tourism',tier:1,operatorId:'wisata_rail',operatorName:'Jelajah Wisata',cars:['heritage_wood','heritage_wood'],livery:'red_cream',fee:300,durationDays:14,windows:[window('weekend','Akhir pekan',480,660,[5,6],15,30)],demand:1.2,description:'Layanan wisata yang beroperasi pada akhir pekan.'},
 {kind:'commuter',tier:1,minCampaignStage:2,maxCampaignStage:2,operatorId:'local_network',operatorName:'Komuter Lokal',cars:['commuter','commuter'],livery:'green_gold',fee:230,durationDays:21,windows:[window('afternoon','Siang',840,960),window('evening','Sore',1080,1200)],demand:1,description:'Layanan komuter dua kali sehari, siang dan sore. Tersedia setelah renovasi pertama.'},
 {kind:'commuter',tier:2,operatorId:'regional_transit',operatorName:'Rail Regional',cars:['commuter','commuter'],livery:'blue_cream',fee:340,durationDays:30,windows:[window('morning','Pagi',360,600,EVERY_DAY,10,25),window('evening','Sore',900,1140,EVERY_DAY,10,25)],demand:1.35,description:'Layanan komuter dengan kedatangan pagi dan sore.'},
 {kind:'postal',tier:2,operatorId:'lembah_local',operatorName:'Lembah Lokal',cars:['economy','baggage'],livery:'green_gold',fee:320,durationDays:30,windows:[window('morning','Pagi',420,660)],demand:.9,description:'Layanan penumpang dan bagasi antarkota.'},
 {kind:'freight',tier:2,operatorId:'sentana_logistics',operatorName:'Sentana Logistik',category:'freight',cars:['box_van','freight'],livery:'green_gold',fee:185,durationDays:21,windows:[window('parcel','Paket siang',660,840,EVERY_DAY,20,34)],demand:1.05,freight:freight('parcel',18,5,2,8),description:'Kontrak penanganan paket. Manifest dibongkar di peron barang dan dibayar per unit yang berhasil ditangani.'},
 {kind:'intercity',tier:3,operatorId:'nusantara_rail',operatorName:'Nusantara Rail',cars:['business','economy','business'],livery:'red_cream',fee:460,durationDays:45,windows:[window('morning','Pagi',420,660,EVERY_DAY,12,30),window('evening','Malam',960,1200,EVERY_DAY,12,30)],demand:1.5,description:'Layanan antarkota dengan rangkaian lebih panjang.'},
 {kind:'container',tier:3,operatorId:'samudra_cargo',operatorName:'Samudra Cargo',category:'freight',cars:['container_flat','box_van'],livery:'blue_cream',fee:250,durationDays:30,windows:[window('morning','Pagi',420,660,EVERY_DAY,22,38),window('night','Malam',1080,1260,[0,2,4,6],22,38)],demand:1.25,freight:freight('container',28,6,2.5,10),description:'Angkutan peti kemas dan paket antarkota dengan dua gelombang layanan.'},
 {kind:'postal',tier:3,operatorId:'lembah_postal',operatorName:'Pos Antarkota',category:'freight',cars:['box_van','freight'],livery:'green_gold',fee:230,durationDays:30,windows:[window('mail','Paket keluar pagi',420,600,EVERY_DAY,20,34)],demand:1.1,freight:freight('mail',16,6,2,8,'load','postcard'),description:'Kontrak muat paket keluar. Stok kartu pos di gudang akan diambil sebagai manifest sebelum kereta berangkat.'},
 {kind:'express',tier:4,operatorId:'cakrawala_express',operatorName:'Cakrawala Express',cars:['highspeed_middle','highspeed_middle'],livery:'blue_cream',fee:620,durationDays:60,windows:[window('day','Siang',540,720,EVERY_DAY,8,18)],demand:1.65,description:'Layanan ekspres dengan waktu berhenti singkat.'},
 {kind:'night',tier:4,operatorId:'nusantara_rail',operatorName:'Nusantara Rail',cars:['sleeper','business'],livery:'red_cream',fee:580,durationDays:60,windows:[window('night','Malam',1200,1380,EVERY_DAY,15,30)],demand:1.2,description:'Layanan malam untuk perjalanan jarak jauh.'},
 {kind:'bulk',tier:4,operatorId:'wana_industri',operatorName:'Wana Industri',category:'freight',cars:['open_hopper','open_hopper','box_van'],livery:'green_gold',fee:330,durationDays:45,windows:[window('bulk','Angkutan siang',600,780,EVERY_DAY,25,45)],demand:1.4,freight:freight('bulk',40,5,2.8,14),description:'Kontrak angkutan material curah dengan volume manifest besar.'},
 {kind:'national',tier:5,operatorId:'national_rail',operatorName:'Nusantara Antar Kota',cars:['highspeed_middle','business','business'],livery:'blue_cream',fee:780,durationDays:90,windows:[window('morning','Pagi',420,660,EVERY_DAY,12,24),window('evening','Sore',960,1200,EVERY_DAY,12,24)],demand:1.8,description:'Kemitraan antarkota nasional dengan rangkaian berkapasitas besar.'},
 {kind:'industrial',tier:5,operatorId:'adikara_freight',operatorName:'Adikara Freight',category:'freight',cars:['tank_wagon','box_van','container_flat'],livery:'red_cream',fee:430,durationDays:60,windows:[window('industrial','Industri malam',1020,1260,EVERY_DAY,28,50)],demand:1.55,freight:freight('liquid',48,7,3.5,18),description:'Angkutan cairan dan barang industri dengan manifest berkapasitas tinggi.'},
 {kind:'highspeed',tier:6,operatorId:'national_rail',operatorName:'Nusantara Antar Kota',cars:['highspeed_middle','highspeed_middle','business'],livery:'blue_cream',fee:980,durationDays:90,windows:[window('morning','Pagi',390,570,EVERY_DAY,8,18),window('evening','Sore',930,1110,EVERY_DAY,8,18)],demand:2,description:'Layanan cepat antarkota dengan frekuensi tinggi dan standar ketepatan waktu ketat.'},
 {kind:'industrial',tier:6,operatorId:'samudra_cargo',operatorName:'Samudra Cargo',category:'freight',cars:['container_flat','container_flat','box_van'],livery:'blue_cream',fee:520,durationDays:90,windows:[window('day','Kontainer siang',540,720,EVERY_DAY,30,55),window('night','Kontainer malam',1080,1260,[0,2,4,6],30,55)],demand:1.8,freight:freight('industrial',60,8,4,22),description:'Kemitraan logistik regional berskala besar dengan dua manifest harian.'},
];

export function contractCapacity(level:number){return level>=6?7:level>=5?6:level>=4?5:level>=3?4:level>=2?3:2;}
export function catalogCapacity(level:number){return level>=6?6:level>=4?5:level>=2?4:3;}
export function activeContractCount(r:Regional){return r.contracts.filter(c=>c.status==='setup'||c.status==='active').length;}
function maxTier(w:RegionWorld){return Math.max(1,Math.min(6,w.progress?.level??1,campaignContractTier(w)));}
function routeDirection(from:string,to:string):'east'|'west'{return cities.indexOf(from)<=cities.indexOf(to)?'east':'west';}
function buildOffer(r:Regional,minute:number,t:Template,pair:[string,string],specialEvent?:ContractSpecial):ContractOffer{
 const day=Math.floor(minute/1440),city=r.cities.find(x=>x.name===pair[1]),trust=r.operatorTrust[t.operatorId]??50;
 const baseDemand=t.category==='freight'?(city?.industry??50)/50:t.demand*(city?.tourism?(.85+city.tourism/300):1);
 const demand=Math.max(.65,Math.min(2.2,baseDemand));
 const fee=Math.round(t.fee*demand*(.9+trust/500)*(specialEvent?.bonusMultiplier??1)),freightTerms=t.freight?{...t.freight,...(t.freight.operation==='load'&&t.freight.sku?{cargoCostPerUnit:t.freight.cargoCostPerUnit??products[t.freight.sku]?.cost??0}:{})}:undefined;
 return {id:r.nextOfferId++,operatorId:t.operatorId,operatorName:t.operatorName,kind:t.kind,category:t.category??'passenger',tier:t.tier,origin:pair[0],destination:pair[1],direction:routeDirection(pair[0],pair[1]),cars:[...t.cars],livery:t.livery,issuedAt:minute,expiresAt:specialEvent?.expiresAt??minute+3*1440,durationDays:t.durationDays,setupDays:specialEvent?2:3,fee,windows:t.windows.map(w=>({...w,days:[...w.days]})),requirements:{minLevel:t.tier,minReputation:t.tier>=6?70:t.tier>=5?60:t.tier>=3?35:0,minPlatformLength:length(t.cars)+2,...(t.category==='freight'?{platformUsage:t.tier>=4?'cargo' as const:'mixed' as const}:{})},demand,description:t.description,...(freightTerms?{freight:freightTerms}:{}),...(specialEvent?{specialEvent:{...specialEvent}}:{}),missedPenaltyRate:.25};
}
function makeOffer(r:Regional,minute:number,templateIndex:number,pairIndex:number){return buildOffer(r,minute,TEMPLATES[templateIndex],PAIRS[pairIndex%PAIRS.length]);}
function seeded(r:Regional){r.offerSeed=(Math.imul(r.offerSeed||1,1664525)+1013904223)>>>0;return r.offerSeed;}
function templateCandidates(w:RegionWorld){const tier=maxTier(w),stage=campaignStatus(w).completedStages;return TEMPLATES.map((t,i)=>({t,i})).filter(x=>x.t.tier<=tier&&(x.t.minCampaignStage??0)<=stage&&(x.t.maxCampaignStage===undefined||x.t.maxCampaignStage>=stage));}
function offerDuplicate(r:Regional,o:ContractOffer){return r.offers.some(x=>!x.specialEvent&&x.kind===o.kind&&x.category===o.category&&x.origin===o.origin&&x.destination===o.destination)||r.contracts.some(c=>(c.status==='setup'||c.status==='active')&&c.kind===o.kind&&c.category===o.category&&c.origin===o.origin&&c.destination===o.destination);}
function addRegularOffer(r:Regional,o:ContractOffer,capacity:number){if(offerDuplicate(r,o))return false;const regular=r.offers.filter(x=>!x.specialEvent);if(regular.length>=capacity){let index=-1;for(let i=r.offers.length-1;i>=0;i--)if(!r.offers[i].specialEvent){index=i;break;}if(index>=0)r.offers.splice(index,1);}r.offers.push(o);return true;}
function makeSpecialOffer(w:RegionWorld,now:number):ContractOffer|undefined{
 const r=w.regional;if(!r)return;const day=Math.floor(now/1440)+1,event=regionalEvent(day);if(!event)return;
 if(r.offers.some(o=>o.specialEvent?.eventId===event.id&&o.expiresAt>now)||r.contracts.some(c=>c.specialEvent?.eventId===event.id&&c.specialEvent.expiresAt>now))return;
 let t:Template,special:ContractSpecial;
 let lastDay=day;while(regionalEvent(lastDay+1)?.id===event.id)lastDay++;
 const expiresAt=lastDay*1440;
 if(event.id==='trade'){
  if(campaignContractTier(w)<2)return;
  t={kind:'container',tier:2,operatorId:'event_trade_logistics',operatorName:'Konsorsium Niaga',category:'freight',cars:['container_flat','box_van'],livery:'blue_cream',fee:285,durationDays:7,windows:[window('trade','Bongkar muat niaga',540,780,EVERY_DAY,24,40)],demand:1.35,freight:freight('container',32,7,2.5,12),description:'Penawaran terbatas pekan niaga. Tangani manifest peti kemas sebelum kereta berangkat untuk menerima imbalan per unit.'};
  special={eventId:'trade',title:'Pekan niaga regional',bonusMultiplier:1.25,expiresAt};
 }else if(event.id==='festival'){
  t={kind:'tourism',tier:1,operatorId:'event_festival_rail',operatorName:'Kereta Festival',cars:['heritage_wood','heritage_wood'],livery:'red_cream',fee:380,durationDays:7,windows:[window('festival_day','Festival siang',480,660,EVERY_DAY,18,32),window('festival_evening','Festival sore',960,1140,[0,2,4,5,6],18,32)],demand:1.5,description:'Layanan tambahan untuk mengangkut pengunjung festival. Penawaran berakhir bersama kalender festival.'};
  special={eventId:'festival',title:'Festival kota',bonusMultiplier:1.2,expiresAt};
 }else{
  t={kind:'tourism',tier:1,operatorId:'event_holiday_rail',operatorName:'Jelajah Liburan',cars:['heritage_wood','economy'],livery:'green_gold',fee:350,durationDays:7,windows:[window('holiday','Liburan',480,720,[4,5,6],18,34)],demand:1.4,description:'Layanan wisata tambahan untuk periode liburan regional.'};
  special={eventId:'holiday',title:'Musim liburan',bonusMultiplier:1.15,expiresAt};
 }
 const pair=PAIRS.find(p=>p.some(city=>event.cities.includes(city)))??PAIRS[0];
 return buildOffer(r,now,t,pair,special);
}
function invitation(w:RegionWorld,r:Regional,now:number){
 if(!w.progress?.book||w.progress.level<2)return;
 const {won,week}=standings(w,now);
 if(!won||w.progress.book.invitedWeek===week)return;
 const template:Template={...TEMPLATES[1],operatorId:'league_rail',operatorName:'Lintas Juara',
  description:'Undangan eksklusif pemuncak liga. Imbalan perjalanan sudah termasuk bonus 25%.'};
 const pair=PAIRS.find(([from,to])=>![...r.offers,...r.contracts].some(o=>o.kind===template.kind&&
  o.origin===from&&o.destination===to&&(!('status' in o)||o.status==='active'||o.status==='setup')));
 if(!pair)return;
 const offer=buildOffer(r,now,template,pair,{eventId:'league',title:'Liga stasiun',bonusMultiplier:1.25,expiresAt:(week+1)*10080});
 if(offerEligibility(w,offer).length)return;
 r.offers.push(offer);
 w.progress.book.invitedWeek=week;
}
export function refreshOffers(w:RegionWorld,now=w.minute){
 const r=w.regional;if(!r)return;r.offers=(r.offers??[]).filter(o=>o.expiresAt>now);
 const level=w.progress?.level??1,capacity=catalogCapacity(level),tier=campaignContractTier(w);let attempts=0;
 while(r.offers.filter(o=>!o.specialEvent).length<capacity&&attempts++<64){const options=templateCandidates(w);if(!options.length)break;const pick=options[seeded(r)%options.length],pairIndex=seeded(r)%PAIRS.length,candidate=makeOffer(r,now,pick.i,pairIndex);if(!offerDuplicate(r,candidate))r.offers.push(candidate);}
 // From tier 2 onward, keep at least one freight opportunity visible in the regular catalogue.
 if(tier>=2&&!r.offers.some(o=>o.category==='freight')&&!r.contracts.some(c=>(c.status==='setup'||c.status==='active')&&c.category==='freight')){
  const candidate=templateCandidates(w).find(x=>x.t.category==='freight');
  if(candidate){const offer=makeOffer(r,now,candidate.i,seeded(r)%PAIRS.length);addRegularOffer(r,offer,capacity);}
 }
 if(tier>=3&&!r.offers.some(o=>o.freight?.operation==='load')&&!r.contracts.some(c=>(c.status==='setup'||c.status==='active')&&c.freight?.operation==='load')){
  const candidate=templateCandidates(w).find(x=>x.t.freight?.operation==='load');
  if(candidate){const offer=makeOffer(r,now,candidate.i,seeded(r)%PAIRS.length);addRegularOffer(r,offer,capacity);}
 }
 // The Local Station chapter needs a normal, repeatable two-window passenger
 // contract. Do not make that milestone depend on catching a festival offer.
 if(campaignStatus(w).completedStages===2){
  const existsOffer=r.offers.some(o=>o.operatorId==='local_network');
  const existsContract=r.contracts.some(c=>c.operatorId==='local_network'&&c.status!=='cancelled'&&c.status!=='failed'&&c.status!=='expired');
  if(!existsOffer&&!existsContract){
   const template=TEMPLATES.find(t=>t.operatorId==='local_network');
   if(template){for(const pair of PAIRS){const offer=buildOffer(r,now,template,pair);if(!offerDuplicate(r,offer)){addRegularOffer(r,offer,capacity);break;}}}
  }
 }
 const special=makeSpecialOffer(w,now);if(special)r.offers.push(special);
 invitation(w,r,now);
 return r.offers;
}
function starterOffers(r:Regional,minute:number){r.offers=[makeOffer(r,minute,0,0),makeOffer(r,minute,1,1),makeOffer(r,minute,2,2)];}
export function initialRegional(minute:number):Regional{
 const r:Regional={cities:cities.map((name,i)=>({name,population:18000+(i*13729)%84000,economy:35+(i*13)%45,industry:25+(i*17)%65,tourism:20+(i*23)%70,served:0})),offers:[],contracts:[],nextId:1,nextOfferId:1,offerSeed:0x5241494c,operatorTrust:{},lastTick:Math.floor(minute),completedCargo:0,cargoRevenue:0,cargoOrders:[],cargoSeen:[],manifests:[],nextManifestId:1};
 starterOffers(r,minute);return r;
}
export function migrateRegional(r:Regional,rail:Rail,minute:number,level=1,world?:RegionWorld){
 r.offers??=[];r.nextOfferId??=Math.max(1,...r.offers.map(o=>o.id+1));r.offerSeed??=0x5241494c;r.operatorTrust??={};r.contracts??=[];r.cargoOrders??=[];r.cargoSeen??=[];r.manifests??=[];r.nextManifestId??=Math.max(1,...r.manifests.map(m=>m.id+1));
 for(const c of r.contracts){
  if(!c.status){c.legacy=true;c.status=(c.end??0)>minute?'active':'completed';c.serviceIds=c.serviceIds??(c.serviceId!==undefined?[c.serviceId]:[]);c.startAt=c.startAt??c.start;c.endAt=c.endAt??c.end;c.windows??=[];}
  c.category??='passenger';c.performance??={completedTrips:0,onTimeTrips:0,delayedTrips:0,missedTrips:0};c.performance.freightTrips??=0;c.performance.handledCargoUnits??=0;c.performance.missedCargoUnits??=0;c.performance.missedCargoTrips??=0;if(!c.finance){const ids=new Set(c.serviceIds??(c.serviceId!==undefined?[c.serviceId]:[])),rows=(rail.routeDays??[]).filter(row=>ids.has(row.serviceId));c.finance={...emptyFinance(),serviceIncome:rows.reduce((n,row)=>n+row.fees,0),settledTrips:rows.reduce((n,row)=>n+row.completed,0)};}c.finance.cargoCost??=0;
  if(!c.legacy)c.missedPenaltyRate??=.25;
  for(const id of c.serviceIds??(c.serviceId!==undefined?[c.serviceId]:[])){const service=rail.services.find(v=>v.id===id);if(service&&c.legacy)service.contractId??=c.id;}
 }
 if(!r.offers.length)refreshOffers(world?{...world,regional:r}:{money:0,minute,rail,regional:r,progress:{level} as import('./progression.ts').Progress},minute);
 else if(world&&campaignStatus(world).completedStages===2)refreshOffers({...world,regional:r},minute);
 r.lastTick=Math.min(r.lastTick??minute,Math.floor(minute));return r;
}
export function demand(w:RegionWorld,city:string){const c=w.regional?.cities.find(c=>c.name===city),day=Math.floor(w.minute/1440),weekend=day%7>=5,seasonal=day===0?1:1+(weekend?(c?.tourism??50)-50:((c?.industry??50)-50))/250+((day+cities.indexOf(city))%5-2)*.035;return c?Math.max(.5,Math.min(2.5,(1+.8*c.served/(350+c.served)+(c.economy-50)/250)*seasonal*networkDemand(w,city)*(1+(activeEvent(w.progress,w.minute)?.extra??0)/100)*eventMultiplier(day,city)*(districtDemand(w.progress?.book?.city?.districts,w.minute)+.03*settlement(w.progress?.book?.city?.districts).tier)*identityDemand(w.progress?.book?.city,day)*(1+benefit(c,'visitors')*.05))):1;}
function emptyFinance():ContractFinance{return {serviceIncome:0,qualityAdjustment:0,handlingIncome:0,handlingCost:0,cargoCost:0,penalties:0,settledTrips:0,handledUnits:0};}
export function contractFinanceTotals(c:Pick<Contract,'finance'>):ContractFinanceTotals{const f=c.finance??emptyFinance(),income=f.serviceIncome+f.qualityAdjustment+f.handlingIncome,cost=f.handlingCost+(f.cargoCost??0)+f.penalties;return {income,cost,net:income-cost};}
export function contractEconomics(o:Pick<ContractOffer,'fee'|'windows'|'durationDays'|'category'|'freight'>){
 const tripsPerWeek=o.windows.reduce((n,w)=>n+w.days.length,0),scheduledTrips=tripsPerWeek*o.durationDays/7,expectedTrips=Math.max(0,Math.round(scheduledTrips*.95));
 const serviceIncome=Math.round(o.fee*expectedTrips),units=o.category==='freight'?(o.freight?.unitsPerTrip??0)*expectedTrips:0;
 const handlingIncome=units*(o.freight?.handlingFeePerUnit??0),handlingCost=units*(o.freight?.handlingCostPerUnit??0),goodsCost=o.freight?.operation==='load'?units*(o.freight.cargoCostPerUnit??0):0,missedPenalty=Math.round(o.fee*scheduledTrips*.05*.25);
 const gross=serviceIncome+handlingIncome,tax=Math.floor(gross*.05),net=gross-handlingCost-goodsCost-missedPenalty-tax;
 return {tripsPerWeek,scheduledTrips:Math.round(scheduledTrips),expectedTrips,serviceIncome,units,handlingIncome,handlingCost,goodsCost,missedPenalty,tax,gross,net};
}
export function offerEligibility(w:RegionWorld,o:ContractOffer):string[]{
 const r=w.regional;if(!r)return ['regional'];const level=w.progress?.level??1,days=(w.passengers?.reputationDays??[]).filter(d=>d.day>=Math.floor(w.minute/1440)-6),count=days.reduce((n,d)=>n+d.count,0),reputation=count?days.reduce((n,d)=>n+d.sum,0)/count:85,reason:string[]=[];
 if(o.expiresAt<=w.minute)reason.push('expired');if(o.requirements.minLevel>level)reason.push('level');if(o.tier>campaignContractTier(w))reason.push('campaign');if(o.requirements.minReputation>reputation)reason.push('reputation');if(activeContractCount(r)>=contractCapacity(level))reason.push('slots');
 const compatible=w.rail.lanes.filter(l=>platformFits(l,o.cars));
 if(!compatible.length)reason.push('platform');
 else if(o.category==='freight'&&compatible.every(l=>platformUsage(l)==='passenger'))reason.push('freight-platform');
 else if(o.category==='passenger'&&compatible.every(l=>platformUsage(l)==='cargo'))reason.push('passenger-platform');
 else if(o.requirements.platformUsage==='cargo'&&compatible.every(l=>platformUsage(l)!=='cargo'))reason.push('dedicated-cargo-platform');
 return reason;
}
export function canAcceptOffer(w:RegionWorld,offerId:number){const o=w.regional?.offers.find(x=>x.id===offerId);return !!o&&offerEligibility(w,o).length===0;}
export function acceptOffer(w:RegionWorld,offerId:number){
 const r=w.regional,o=r?.offers.find(x=>x.id===offerId);if(!r||!o||!canAcceptOffer(w,offerId))return false;
 const contract:Contract={id:r.nextId++,offerId:o.id,operatorId:o.operatorId,operatorName:o.operatorName,kind:o.kind,category:o.category,tier:o.tier,origin:o.origin,destination:o.destination,direction:o.direction,cars:[...o.cars],livery:o.livery,status:'setup',acceptedAt:w.minute,setupDeadlineAt:w.minute+o.setupDays*1440,end:w.minute+o.setupDays*1440,durationDays:o.durationDays,fee:o.fee,windows:o.windows.map(x=>({...x,days:[...x.days]})),serviceIds:[],windowServiceIds:{},performance:{completedTrips:0,onTimeTrips:0,delayedTrips:0,missedTrips:0,freightTrips:0,handledCargoUnits:0},finance:emptyFinance(),requirements:{...o.requirements},...(o.freight?{freight:{...o.freight}}:{}),...(o.specialEvent?{specialEvent:{...o.specialEvent}}:{}),missedPenaltyRate:o.missedPenaltyRate??.25,city:o.destination,start:w.minute};
 r.contracts.push(contract);r.operatorTrust[o.operatorId]??=50;r.offers=r.offers.filter(x=>x.id!==offerId);refreshOffers(w,w.minute);return true;
}
export function addContractService(w:RegionWorld,contractId:number,windowId:string,draft:Omit<Service,'id'|'contractId'|'contractWindowId'|'contractRule'>){
 const r=w.regional,c=r?.contracts.find(x=>x.id===contractId),win=c?.windows?.find(x=>x.id===windowId);if(!r||!c||c.status!=='setup'||!win||w.minute>=(c.setupDeadlineAt??0)||(c.windowServiceIds??{})[windowId]!==undefined)return false;
 const freightContract=c.category==='freight',expectedUsage:Service['usage']=freightContract?'cargo':'passenger',sameDays=[...draft.days].sort((a,b)=>a-b).join(',')===[...win.days].sort((a,b)=>a-b).join(',');
 if(draft.owner!=='external'||draft.usage!==expectedUsage||draft.from!==c.origin||draft.to!==c.destination||draft.direction!==c.direction||draft.minute<win.startMinute||draft.minute>win.endMinute||!sameDays||draft.dwell<win.minDwell||draft.dwell>win.maxDwell||draft.pass||draft.trackPolicy!=='fixed'||draft.preferred<1||draft.cars.join(',')!==c.cars?.join(',')||draft.livery!==c.livery)return false;
 if(freightContract&&(!allowsCargo(draft)||allowsPassengers(draft)||draft.cars.some(car=>!isCargoCar(car))))return false;
 if(!freightContract&&(!allowsPassengers(draft)||draft.cars.some(isCargoCar)))return false;
 const lane=w.rail.lanes.find(l=>l.id===draft.preferred);if(!lane||freightContract&&platformUsage(lane)==='passenger'||c.requirements?.platformUsage==='cargo'&&platformUsage(lane)!=='cargo')return false;
 const rule={startMinute:win.startMinute,endMinute:win.endMinute,days:[...win.days],minDwell:win.minDwell,maxDwell:win.maxDwell,origin:c.origin!,destination:c.destination!,direction:c.direction!,cars:[...(c.cars??[])],livery:c.livery!,usage:expectedUsage};
 const planned={...draft,enabled:true};const allServices=w.rail.services.map(v=>({...v,enabled:v.enabled||!!(v.contractId!==undefined&&r.contracts.some(x=>x.id===v.contractId&&x.status==='setup'))}));
 if(scheduleConflicts({...w.rail,services:allServices},planned).length)return false;
 if(!addService(w,{...draft,contractId:c.id,contractWindowId:win.id,contractRule:rule,enabled:false,fee:c.fee,fare:0}))return false;
 const service=w.rail.services.at(-1)!;c.serviceIds??=[];c.serviceIds.push(service.id);c.windowServiceIds??={};c.windowServiceIds[win.id]=service.id;
 const complete=c.windows!.every(x=>c.windowServiceIds?.[x.id]!==undefined);if(complete){c.status='active';c.startAt=w.minute;c.endAt=w.minute+(c.durationDays??14)*1440;c.end=c.endAt;for(const id of c.serviceIds){const v=w.rail.services.find(x=>x.id===id);if(v)v.enabled=true;}}
 return true;
}
export function acceptRenewal(w:RegionWorld,id:number){const c=w.regional?.contracts.find(x=>x.id===id),offer=c?.renewalOffer;if(!c||c.status!=='active'||!offer||offer.status!=='pending'||w.minute>=offer.expiresAt)return false;c.endAt=(c.endAt??c.end??w.minute)+offer.durationDays*1440;c.end=c.endAt;c.durationDays=offer.durationDays;c.fee=offer.fee;c.renewalHistory??=[];c.renewalHistory.push({...offer,status:'accepted'});c.renewalOffer=undefined;for(const sid of c.serviceIds??[]){const v=w.rail.services.find(x=>x.id===sid);if(v)v.fee=c.fee;}return true;}
export function declineRenewal(w:RegionWorld,id:number){const c=w.regional?.contracts.find(x=>x.id===id),offer=c?.renewalOffer;if(!c||!offer||offer.status!=='pending')return false;c.renewalHistory??=[];c.renewalHistory.push({...offer,status:'declined'});c.renewalOffer=undefined;return true;}
function recordImmediateExpense(w:RegionWorld,amount:number){if(!w.progress||amount<=0)return;const day=Math.floor(w.minute/1440);let row=w.progress.ledger.find(x=>x.day===day);if(!row){row={day,income:0,expense:0,tax:0,taxable:0};w.progress.ledger.push(row);}row.expense+=amount;}
export function cancelContract(w:RegionWorld,id:number){const r=w.regional,c=r?.contracts.find(x=>x.id===id);if(!r||!c||c.status!=='setup'&&c.status!=='active')return false;const remaining=Math.max(0,(c.endAt??w.minute)-w.minute),penalty=c.status==='setup'?0:Math.max(c.fee*2,Math.round(c.fee*remaining/1440*.1));w.money-=penalty;if(c.finance)c.finance.penalties+=penalty;c.status='cancelled';for(const sid of c.serviceIds??[]){const v=w.rail.services.find(x=>x.id===sid);if(v)v.enabled=false;}if(c.operatorId)r.operatorTrust[c.operatorId]=Math.max(0,(r.operatorTrust[c.operatorId]??50)-10);const service=w.rail.services.find(v=>(c.serviceIds??[]).includes(v.id));if(service&&penalty){routeDay(w.rail,service,w.minute).cost+=penalty;w.rail.operating+=penalty;}recordImmediateExpense(w,penalty);return true;}
function applyTickPenalty(w:RegionWorld,c:Contract,service:Service,amount:number,now:number){if(amount<=0)return;w.money-=amount;w.rail.operating+=amount;routeDay(w.rail,service,now).cost+=amount;if(c.finance)c.finance.penalties+=amount;}
export function tickRegion(w:RegionWorld,now:number){
 const r=w.regional;if(!r)return;r.lastTick=now;
 for(const c of r.contracts){
  if(c.renewalOffer?.status==='pending'&&now>=c.renewalOffer.expiresAt){c.renewalHistory??=[];c.renewalHistory.push({...c.renewalOffer,status:'declined'});c.renewalOffer=undefined;}
  if(c.status==='setup'&&now>=(c.setupDeadlineAt??Infinity)){c.status='expired';for(const id of c.serviceIds??[])w.rail.services=w.rail.services.filter(v=>v.id!==id);}
  else if(c.status==='active'){
   const end=c.endAt??c.end??Infinity;
   if(end<=now){
    for(const id of c.serviceIds??[]){const v=w.rail.services.find(v=>v.id===id);if(v)v.enabled=false;}
    const abandoned=w.rail.trips.filter(t=>t.service.contractId===c.id&&t.phase==='waiting'&&t.scheduled>=end);
    for(const t of abandoned){saveDeparture(w.rail,t,now,0,undefined,undefined,!t.service.pass&&allowsPassengers(t.service));w.rail.trips=w.rail.trips.filter(x=>x.id!==t.id);if(c.performance)c.performance.missedTrips++;if(!c.legacy)applyTickPenalty(w,c,t.service,Math.round(t.service.fee*(c.missedPenaltyRate??.25)),now);}
    if(w.rail.trips.some(t=>t.service.contractId===c.id))continue;
    c.status='completed';const p=c.performance??{completedTrips:0,onTimeTrips:0,delayedTrips:0,missedTrips:0};if(c.operatorId){const failedCargo=p.missedCargoTrips??0,total=p.completedTrips+p.missedTrips+failedCargo,score=total?Math.max(0,p.onTimeTrips-failedCargo)/total:0,delta=total?Math.round((score-.7)*20):-3;r.operatorTrust[c.operatorId]=Math.max(0,Math.min(100,(r.operatorTrust[c.operatorId]??50)+delta));}
   }else if(end-now<=3*1440&&c.renewalForEnd!==end){c.renewalForEnd=end;const trust=c.operatorId?(r.operatorTrust[c.operatorId]??50):50;c.renewalOffer={offeredAt:now,expiresAt:end,durationDays:c.durationDays??14,fee:Math.round(c.fee*(trust>=75?1.08:trust<35?.9:1)),status:'pending'};}
  }
 }
 if(now%1440===360)refreshOffers(w,now);
 if(now%1440===0){for(const c of r.cities){const n=w.rail.services.filter(v=>v.enabled&&(v.from===c.name||v.to===c.name)&&v.days.includes((Math.floor(now/1440)-1)%7)).length;c.served+=n;c.population=Math.min(2500000,c.population+Math.round(c.population*(.0003+Math.min(n,10)*.00015)));c.economy=Math.min(100,c.economy+Math.min(n,10)*.03);}}
}

// Internal cargo is reserved in warehouse capacity until an owned freight train arrives.
export function cargoOrder(w:RegionWorld,city:string,sku:string,qty:number){const r=w.regional,c=w.commerce;if(!r||!c||!Number.isInteger(qty)||qty<=0||qty>120||!r.cities.some(x=>x.name===city)||!Object.hasOwn(products,sku)||products[sku].recipe||!w.rail.services.some(v=>v.enabled&&v.owner==='owned'&&v.from===city&&!v.pass&&allowsCargo(v)))return false;const cost=Math.max(1,Math.round(quote('sentana',sku,w.minute)*.85))*qty;if(w.money<cost||warehouseUsed(c)+qty>c.capacity)return false;w.money-=cost;const id=r.nextId++;r.cargoOrders.push({id,city,sku,qty,cost,recorded:true});recordProcurement(c,w.minute,cost);c.cargoReserved=(c.cargoReserved??0)+qty;return true;}
export function scheduleSupply(w:RegionWorld,now:number){const c=w.commerce;if(!c)return;for(const o of c.orders){if(o.trip!==undefined&&!w.rail.trips.some(t=>t.id===o.trip)){delete o.trip;o.due=(Math.floor((now-360)/1440)+1)*1440+360;}}const ready=c.orders.filter(o=>!o.road&&o.due<=now&&o.trip===undefined);if(!ready.length)return;while(ready.length){const id=w.rail.nextId++;let room=360;while(room&&ready.length){const o=ready[0];if(o.qty<=room){o.trip=id;room-=o.qty;ready.shift();}else{const qty=room,total=Math.floor(o.total*qty/o.qty);o.qty-=qty;o.total-=total;c.orders.push({...o,id:c.nextId++,qty,total,trip:id});room=0;}}const cars=Array.from({length:Math.ceil((360-room)/120)},()=> 'freight' as const);w.rail.trips.push({id,scheduled:now,lane:0,phase:'waiting',since:now,service:{id:-100,supply:true,name:'Supply Cargo',owner:'external',cars,livery:'blue_cream',from:'Sentana',to:'Kirana',direction:'east',minute:360,days:[0,1,2,3,4,5,6],dwell:24,travel:120,preferred:0,pass:false,fare:0,fee:0,enabled:true,usage:'cargo'}});}}
export function tickCargo(w:RegionWorld){
 const r=w.regional,c=w.commerce;if(!r)return;
 for(const t of w.rail.trips){
  if(t.phase!=='stopped'||t.service.pass||!allowsCargo(t.service)||r.cargoSeen.includes(t.id))continue;
  const lane=w.rail.lanes.find(l=>l.id===t.lane),platform=servicePlatform(w.rail,t.service,t.lane);if(!platform)continue;
  const source={x:42,y:platform.row-2};r.cargoSeen.push(t.id);r.completedCargo++;
  const contract=r.contracts.find(x=>x.id===t.service.contractId);
  if(contract?.category==='freight'&&contract.freight){
   const terms=contract.freight,operation=terms.operation??'unload';let status:'unloading'|'loading'|'missed'=operation==='load'?'loading':'unloading',cargoCost=0;
   if(operation==='load'){
    const sku=terms.sku??'',available=c?.warehouse[sku]??0;
    if(!c||!sku||available<terms.unitsPerTrip){status='missed';contract.performance??={completedTrips:0,onTimeTrips:0,delayedTrips:0,missedTrips:0};contract.performance.missedCargoUnits=(contract.performance.missedCargoUnits??0)+terms.unitsPerTrip;contract.performance.missedCargoTrips=(contract.performance.missedCargoTrips??0)+1;const penalty=Math.round(t.service.fee*(contract.missedPenaltyRate??.25));w.money-=penalty;w.rail.operating+=penalty;routeDay(w.rail,t.service,w.minute).cost+=penalty;contract.finance??=emptyFinance();contract.finance.penalties+=penalty;}
    else{const costPerUnit=unitCost(c.warehouse,c.warehouseCosts,sku);cargoCost=costPerUnit*terms.unitsPerTrip;c.warehouse[sku]-=terms.unitsPerTrip;if(!c.warehouse[sku]){delete c.warehouse[sku];if(c.warehouseCosts)delete c.warehouseCosts[sku];}}
   }
   r.manifests.push({id:r.nextManifestId++,tripId:t.id,contractId:contract.id,serviceId:t.service.id,kind:terms.manifest,operation,...(terms.sku?{sku:terms.sku}:{}),units:terms.unitsPerTrip,cargoCost,startedAt:w.minute,completesAt:w.minute+terms.handlingMinutes,status});
  }
  else if(c&&t.service.supply){for(const o of c.orders.filter(o=>o.trip===t.id))stageFreight(c,o.sku,o.qty,source,!!platform.freight,o.total/o.qty);c.orders=c.orders.filter(o=>o.trip!==t.id);}
  else if(c&&t.service.owner==='owned'){let cap=t.service.cars.filter(isCargoCar).length*120;for(const o of [...r.cargoOrders]){if(o.city!==t.service.from||o.qty>cap)continue;cap-=o.qty;stageFreight(c,o.sku,o.qty,source,!!platform.freight,o.cost/o.qty);c.cargoReserved=Math.max(0,(c.cargoReserved??0)-o.qty);r.cargoOrders=r.cargoOrders.filter(x=>x.id!==o.id);}}
 }
 for(const manifest of r.manifests){
  if(manifest.status!=='unloading'&&manifest.status!=='loading'||w.minute<manifest.completesAt)continue;
  const contract=r.contracts.find(x=>x.id===manifest.contractId),service=w.rail.services.find(x=>x.id===manifest.serviceId);if(!contract?.freight||!service){manifest.status='missed';continue;}
  const income=Math.round(manifest.units*contract.freight.handlingFeePerUnit*(1+.05*benefit(r.cities.find(c=>c.name===service.from),'parcels'))*(w.progress?.book?.city?.identities?.includes('freight')?1.1:1)),handlingCost=manifest.units*contract.freight.handlingCostPerUnit,goodsCost=manifest.cargoCost??0,cashCost=handlingCost;manifest.status='handled';
  w.money+=income-cashCost;w.rail.fees+=income;w.rail.operating+=cashCost;r.cargoRevenue+=income;
  const row=routeDay(w.rail,service,w.minute);row.fees+=income;row.cost+=handlingCost+goodsCost;
  contract.performance??={completedTrips:0,onTimeTrips:0,delayedTrips:0,missedTrips:0};contract.performance.freightTrips=(contract.performance.freightTrips??0)+1;contract.performance.handledCargoUnits=(contract.performance.handledCargoUnits??0)+manifest.units;
  contract.finance??=emptyFinance();contract.finance.handlingIncome+=income;contract.finance.handlingCost+=handlingCost;contract.finance.cargoCost=(contract.finance.cargoCost??0)+goodsCost;contract.finance.handledUnits+=manifest.units;
 }
 r.manifests=r.manifests.filter((m,i)=>m.status==='unloading'||i>=Math.max(0,r.manifests.length-100));
 r.cargoSeen=r.cargoSeen.filter(id=>w.rail.trips.some(t=>t.id===id));
}
export function cancelCargo(w:RegionWorld,id:number){const r=w.regional,c=w.commerce,o=r?.cargoOrders.find(o=>o.id===id);if(!r||!c||!o)return false;w.money+=o.cost;if(o.recorded)recordProcurement(c,w.minute,-o.cost);c.cargoReserved=Math.max(0,(c.cargoReserved??0)-o.qty);r.cargoOrders=r.cargoOrders.filter(x=>x.id!==id);return true;}
