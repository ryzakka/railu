import {maxCars,maxPlatformLength} from './rail-dimensions.ts';
import {warehouseFits} from './architecture.ts';
import {platformFits,platformUsage,length} from './railway.ts';
import type {DayPerformance} from './balancing.ts';
import type {State} from './state.ts';
export const themes=['Rural Heritage','Classic Metropolitan','Art Deco Regional','Grand Central','Modern Transit','Future Terminal'];
export const levels=[{cost:0,people:0},{cost:18000,people:100},{cost:45000,people:500},{cost:90000,people:1500},{cost:180000,people:4000},{cost:350000,people:10000}];
export const techs={ticket:{name:'Loket efisien / Efficient tickets',cost:1800},retail:{name:'Kasir efisien / Efficient checkout',cost:2200},warehouse:{name:'Gudang efisien / Efficient storage',cost:3000},logistics:{name:'Distribusi cepat / Fast logistics',cost:2500},rail:{name:'Operasional hemat / Efficient railway',cost:4000}} as const;
export type Tech=keyof typeof techs;
export type Weather='clear'|'rain'|'fog';
export type Progress={book?:import("./task-book.ts").TaskBook,architecture?:import("./architecture.ts").Architecture,performance?:DayPerformance[],loanInstallment?:number,campaign?:{completedStages:number},level:number,land:number[],research:Tech[],claimed:string[],weather:Weather,rainEnded?:number,notices:{day:number,id:string}[],lastDay:number,ledger:{day:number,income:number,expense:number,tax:number,taxable:number}[],loan:number};
export function initialProgress(minute:number):Progress{return {level:1,land:[],research:[],claimed:[],campaign:{completedStages:0},weather:'clear',notices:[],lastDay:Math.floor(minute/1440),ledger:[],loan:0};}
export const served=(s:State)=>s.passengers.boarded+s.passengers.alighted;

// Campaign progress combines live objective metrics with permanent completed-stage milestones.
// Older stations reconstruct their highest sequentially earned chapter during save migration.
export type CampaignWorld={
 minute:number;
 progress?:Progress;
 rail:State['rail'];
 passengers?:State['passengers'];
 regional?:State['regional'];
 items?:{id:number;kind:string;x:number;y:number}[];
 commerce?:State['commerce'];
 staff?:State['staff'];
};
export type CampaignObjective={id:string,labelId:string,labelEn:string,value:number,target:number,unit?:'%'};
export type CampaignChapter={id:string,titleId:string,titleEn:string,summaryId:string,summaryEn:string,objectives:CampaignObjective[]};
export type CampaignMetrics={
 level:number;passengerActivity:number;acceptedPassengerContracts:number;completedContractTrips:number;contractPunctuality:number;
 passengerContractsWithTrips:number;multiWindowTimetable:number;destinations:number;completedTrips:number;activePassengerServices:number;
 activeShops:number;hasSupplyOrder:number;shopSales:number;staffedShops:number;completeTrainSets:number;hasDepot:number;hasDriver:number;ownedTrips:number;
 punctuality:number;reputation:number;highSpeedPlatform:number;
};
const chapter=(id:string,titleId:string,titleEn:string,summaryId:string,summaryEn:string,objectives:CampaignObjective[]):CampaignChapter=>({id,titleId,titleEn,summaryId,summaryEn,objectives});
const objective=(id:string,labelId:string,labelEn:string,target:number,unit?:'%'):CampaignObjective=>({id,labelId,labelEn,value:0,target,...(unit?{unit}:{})});
export const campaignChapters:CampaignChapter[]=[
 chapter('perintis','Stasiun Perintis','Pioneer Station','Mulai tanpa jadwal dan armada pribadi. Terima satu kontrak penumpang, siapkan jadwalnya, lalu buktikan bahwa kereta operator dapat dilayani.','Begin without a timetable or owned fleet. Accept a passenger contract, schedule it, and prove that partner trains can be served.',[
  objective('contract','Terima kontrak penumpang pertama','Accept the first passenger contract',1),
  objective('first-trip','Selesaikan perjalanan kontrak pertama','Complete the first contract trip',1),
 ]),
 chapter('terpercaya','Layanan Terpercaya','Reliable Service','Bangun rekam jejak layanan yang baik. Ketepatan waktu dan aktivitas penumpang membuka renovasi tingkat berikutnya.','Build a dependable service record. Punctuality and passenger activity qualify the station for its next renovation.',[
  objective('contract-trips','Perjalanan kontrak selesai','Completed contract trips',5),
  objective('contract-punctuality','Ketepatan waktu kontrak','Contract punctuality',80,'%'),
  objective('passengers','Aktivitas penumpang','Passenger activity',100),
  objective('level-2','Renovasi ke tingkat 2','Renovate to level 2',1),
 ]),
 chapter('lokal','Stasiun Lokal','Local Station','Kembangkan layanan lokal menjadi jaringan kecil: lebih dari satu mitra, jadwal beberapa gelombang, dan beberapa kota tujuan.','Grow local service into a small network with multiple partners, timetable windows, and destinations.',[
  objective('two-contracts','Kontrak penumpang yang pernah dilayani','Passenger contracts served',2),
  objective('multi-window','Satu kontrak dengan jadwal multi-gelombang','One multi-window contract timetable',1),
  objective('two-destinations','Kota tujuan yang dilayani','Destinations served',2),
  objective('twenty-trips','Perjalanan selesai','Completed trips',20),
 ]),
 chapter('bisnis','Bisnis Stasiun','Station Business','Stasiun mulai hidup di luar peron. Bangun pertokoan, pasok barang, layani pelanggan, dan siapkan pengelolaan usaha sebelum naik tingkat.','The station grows beyond the platforms. Build shops, order stock, serve customers, and establish shop staffing before upgrading.',[
  objective('three-shops','Pertokoan aktif','Active shops',3),
  objective('supply-order','Pesanan pasokan pertama','First supply order',1),
  objective('sales','Penjualan toko','Shop sales',100),
  objective('staffed-shops','Toko dengan petugas kasir','Shops staffed with cashiers',2),
  objective('level-3','Renovasi ke tingkat 3','Renovate to level 3',1),
 ]),
 chapter('operator','Operator Mandiri','Independent Operator','Beli dan rakit satu rangkaian sendiri. Setelah memiliki depo, lokomotif, gerbong, dan masinis, jalankan layanan milik stasiun.','Buy and assemble your own train set. With a suitable depot, locomotive, carriages, and driver, operate a station-owned service.',[
  objective('train-set','Rangkaian dengan lokomotif dan 2 gerbong','Train set with a locomotive and 2 carriages',1),
  objective('depot','Depo dengan kapasitas penyimpanan dan parkir','Depot with storage and parking capacity',1),
  objective('driver','Memiliki masinis','Have a driver',1),
  objective('owned-trips','Perjalanan kereta milik sendiri','Owned-train trips completed',5),
 ]),
 chapter('regional','Simpul Regional','Regional Hub','Perluas cakupan layanan, tambah jadwal dan kota tujuan, lalu jaga ketepatan waktu saat arus kereta semakin padat.','Expand service coverage, add timetables and destinations, and maintain punctuality as railway traffic grows.',[
  objective('three-destinations','Kota tujuan yang dilayani','Destinations served',3),
  objective('three-services','Jadwal penumpang aktif','Active passenger services',3),
  objective('passengers-1500','Aktivitas penumpang','Passenger activity',1500),
  objective('punctuality-85','Ketepatan waktu operasional','Operational punctuality',85,'%'),
  objective('level-4','Renovasi ke tingkat 4','Renovate to level 4',1),
 ]),
 chapter('intercity','Antarkota','Intercity Terminal','Naikkan standar menjadi stasiun antarkota. Reputasi, jangkauan jaringan, dan volume penumpang menjadi syarat kemitraan yang lebih besar.','Raise the station to intercity standards. Reputation, network reach, and passenger volume qualify it for larger partnerships.',[
  objective('four-destinations','Kota tujuan yang dilayani','Destinations served',4),
  objective('passengers-4000','Aktivitas penumpang','Passenger activity',4000),
  objective('reputation-60','Reputasi stasiun','Station reputation',60,'%'),
  objective('level-5','Renovasi ke tingkat 5','Renovate to level 5',1),
 ]),
 chapter('national','Terminal Nasional','National Terminal','Capai standar terminal nasional: volume penumpang tinggi, reputasi terjaga, dan peron yang sanggup melayani rangkaian ekspres berkecepatan tinggi.','Reach national-terminal standards with high passenger volume, strong reputation, and platforms that can handle high-speed consists.',[
  objective('passengers-10000','Aktivitas penumpang','Passenger activity',10000),
  objective('reputation-70','Reputasi stasiun','Station reputation',70,'%'),
  objective('highspeed-platform','Peron sesuai rangkaian nasional','Platform fits a national high-speed consist',1),
  objective('level-6','Renovasi ke tingkat 6','Renovate to level 6',1),
 ]),
];

export function campaignMetrics(s:CampaignWorld):CampaignMetrics{
 const contracts=s.regional?.contracts??[],routeDays=s.rail.routeDays??[],services=s.rail.services??[],level=s.progress?.level??1;
 const passengerContracts=contracts.filter(c=>(c.category??'passenger')==='passenger'&&c.status!=='cancelled'&&c.status!=='failed');
 const contractStats=passengerContracts.map(c=>{
  const ids=new Set(c.serviceIds??(c.serviceId!==undefined?[c.serviceId]:[]));
  const rows=routeDays.filter(r=>r.contractId===c.id||ids.has(r.serviceId));
  const completed=Math.max(c.performance?.completedTrips??0,rows.reduce((n,r)=>n+r.completed,0));
  return {contract:c,completed,onTime:c.performance?.onTimeTrips??0,delayed:c.performance?.delayedTrips??0,missed:c.performance?.missedTrips??0};
 });
 const completedContractTrips=contractStats.reduce((n,r)=>n+r.completed,0);
 const observed=contractStats.reduce((n,r)=>n+r.onTime+r.delayed+r.missed,0);
 const globalTotal=(s.rail.completed??0)+(s.rail.missed??0);
 const globalPunctuality=globalTotal?Math.max(0,Math.round(100*((s.rail.completed??0)-(s.rail.delayed??0))/globalTotal)):0;
 const contractPunctuality=observed?Math.max(0,Math.round(100*contractStats.reduce((n,r)=>n+r.onTime,0)/observed)):completedContractTrips?globalPunctuality:0;
 const destinations=new Set<string>();
 for(const v of services)if(v.enabled&&v.to)destinations.add(v.to);
 for(const r of routeDays)if(r.completed>0&&r.to)destinations.add(r.to);
 const shops=Object.values(s.commerce?.shops??{}),activeShops=shops.filter(sh=>sh.open!==sh.close).length;
 const shopSales=Math.max(shops.reduce((n,sh)=>n+sh.sales,0),Object.values(s.commerce?.sold??{}).reduce((n,v)=>n+v,0));
 const staffedShopIds=new Set(shops.filter(sh=>sh.open!==sh.close&&sh.kind!=='vendingDecor').map(sh=>sh.id));
 const staffedShops=new Set((s.staff?.employees??[]).filter(e=>e.active&&e.role==='cashier'&&staffedShopIds.has(e.facility)).map(e=>e.facility)).size;
 const completeTrainSets=(s.rail.fleet??[]).filter(f=>{
  if(f.cars.length<2)return false;
  const units=s.rail.units??[],ids=f.unitIds??[];
  if(!ids.length||!units.length)return true;
  const owned=ids.map(id=>units.find(u=>u.id===id)).filter(Boolean);
  return owned.some(u=>u?.kind==='loco')&&owned.filter(u=>u?.kind==='car').length>=2;
 }).length;
 const ownedServiceIds=new Set(services.filter(v=>v.owner==='owned').map(v=>v.id));
 const ownedTrips=routeDays.filter(r=>r.fleetId!==undefined||ownedServiceIds.has(r.serviceId)).reduce((n,r)=>n+r.completed,0);
 const recentDay=Math.floor(s.minute/1440)-6;
 const reputationRows=(s.passengers?.reputationDays??[]).filter(r=>r.day>=recentDay);
 const reputationCount=reputationRows.reduce((n,r)=>n+r.count,0);
 const history=(s.passengers?.history??[]).filter(r=>Math.floor(r.at/1440)>=recentDay);
 const reputation=reputationCount?Math.round(reputationRows.reduce((n,r)=>n+r.sum,0)/reputationCount):history.length?Math.round(history.reduce((n,r)=>n+r.satisfaction,0)/history.length):80;
 const highSpeedCars=['highspeed_middle','highspeed_middle','business'] as const;
 const highSpeedPlatform=s.rail.lanes.some(l=>platformUsage(l)!=='cargo'&&platformFits(l,[...highSpeedCars])&&l.platform>=length([...highSpeedCars])+2+2*Math.abs(l.offset??0));
 const contractsWithTrips=contractStats.filter(r=>r.completed>0);
 const multiWindow=passengerContracts.some(c=>(c.windows?.length??0)>=2&&Math.max(c.serviceIds?.length??0,Object.keys(c.windowServiceIds??{}).length)>=2);
 const supplyOrder=(s.commerce?.orders?.length??0)>0||(s.commerce?.ledger??[]).some(r=>(r.procurement??0)>0);
 return {
  level,passengerActivity:(s.passengers?.boarded??0)+(s.passengers?.alighted??0),acceptedPassengerContracts:passengerContracts.length,
  completedContractTrips,contractPunctuality,passengerContractsWithTrips:contractsWithTrips.length,multiWindowTimetable:Number(multiWindow),
  destinations:destinations.size,completedTrips:s.rail.completed??0,activePassengerServices:services.filter(v=>v.enabled&&v.usage!=='cargo').length,
  activeShops,hasSupplyOrder:Number(supplyOrder),shopSales,staffedShops,completeTrainSets,hasDepot:Number(!!s.rail.depot&&s.rail.depot.storage>0&&s.rail.depot.parking>0),
  hasDriver:Number((s.staff?.employees??[]).some(e=>e.role==='driver'&&e.active)),ownedTrips,punctuality:globalPunctuality,reputation,highSpeedPlatform:Number(highSpeedPlatform),
 };
}
const stageObjectiveValues=(m:CampaignMetrics):Record<string,number>=>({
 contract:m.acceptedPassengerContracts, 'first-trip':Math.min(m.completedContractTrips,1),
 'contract-trips':m.completedContractTrips,'contract-punctuality':m.contractPunctuality,passengers:m.passengerActivity,'level-2':Number(m.level>=2),
 'two-contracts':m.passengerContractsWithTrips,'multi-window':m.multiWindowTimetable,'two-destinations':m.destinations,'twenty-trips':m.completedTrips,
 'three-shops':m.activeShops,'supply-order':m.hasSupplyOrder,sales:m.shopSales,'staffed-shops':m.staffedShops,'level-3':Number(m.level>=3),
 'train-set':m.completeTrainSets,depot:m.hasDepot,driver:m.hasDriver,'owned-trips':m.ownedTrips,
 'three-destinations':m.destinations,'three-services':m.activePassengerServices,'passengers-1500':m.passengerActivity,'punctuality-85':m.punctuality,'level-4':Number(m.level>=4),
 'four-destinations':m.destinations,'passengers-4000':m.passengerActivity,'reputation-60':m.reputation,'level-5':Number(m.level>=5),
 'passengers-10000':m.passengerActivity,'reputation-70':m.reputation,'highspeed-platform':m.highSpeedPlatform,'level-6':Number(m.level>=6),
});
function derivedCampaignStages(metrics:CampaignMetrics){
 const values=stageObjectiveValues(metrics);let completed=0;
 for(const chapter of campaignChapters){if(chapter.objectives.every(o=>(values[o.id]??0)>=o.target))completed++;else break;}
 return completed;
}
export function campaignStatus(s:CampaignWorld,m=campaignMetrics(s)){
 const values=stageObjectiveValues(m);
 const recorded=Math.max(0,Math.min(campaignChapters.length,Math.floor(s.progress?.campaign?.completedStages??0)));
 const completedStages=Math.max(recorded,derivedCampaignStages(m));
 const stages=campaignChapters.map(c=>({...c,objectives:c.objectives.map(o=>({...o,value:values[o.id]??0}))}));
 const current=stages[completedStages];
 return {metrics:m,completedStages,chapterIndex:Math.min(completedStages,campaignChapters.length),complete:completedStages>=campaignChapters.length,current,next:stages[completedStages+1]};
}
// Record milestones once earned. Later staffing, timetable, reputation or construction changes
// must not move a station backwards through the main campaign.
export function syncCampaignProgress(s:CampaignWorld,metrics?:CampaignMetrics){
 if(!s.progress)return 0;
 const previous=Math.max(0,Math.min(campaignChapters.length,Math.floor(s.progress.campaign?.completedStages??0)));
 const completed=Math.max(previous,campaignStatus(s,metrics).completedStages);
 s.progress.campaign={completedStages:completed};
 return completed;
}
export function campaignContractTier(s:CampaignWorld){
 const completed=campaignStatus(s).completedStages;
 return completed>=8?6:completed>=7?5:completed>=6?4:completed>=5?3:completed>=3?2:1;
}
function renovationGate(s:State,target:number){
 const m=campaignMetrics(s);
 if(target===2)return m.completedContractTrips>=5&&m.contractPunctuality>=80;
 if(target===3)return m.activeShops>=3&&m.hasSupplyOrder===1&&m.shopSales>=100&&m.staffedShops>=2;
 if(target===4)return m.destinations>=3&&m.activePassengerServices>=3&&m.punctuality>=85;
 if(target===5)return m.destinations>=4&&m.reputation>=60;
 if(target===6)return m.reputation>=70&&m.highSpeedPlatform===1;
 return true;
}
export function renovationReady(s:State){const req=levels[s.progress.level];return !!req&&s.money>=req.cost&&served(s)>=req.people&&renovationGate(s,s.progress.level+1);}
export function renovate(s:State){const req=levels[s.progress.level];if(!req||!renovationReady(s))return false;s.money-=req.cost;s.progress.level++;
 if(s.progress.level===2&&s.progress.book){
  s.progress.book.reopening={lastDay:-1,onTime:s.rail.completed-s.rail.delayed,days:0,bonus:0};
 }
 syncCampaignProgress(s);return true;}
export function research(s:State,k:Tech){if(!Object.hasOwn(techs,k)||s.progress.research.includes(k)||s.money<techs[k].cost||k==='warehouse'&&!warehouseFits(s,s.commerce.capacity+150))return false;s.money-=techs[k].cost;s.progress.research.push(k);if(k==='warehouse')s.commerce.capacity+=150;return true;}
export const parcels=[{x:12,y:10,w:6,h:10},{x:6,y:10,w:6,h:10},{x:66,y:10,w:6,h:10},{x:72,y:10,w:6,h:10},{x:18,y:7,w:22,h:2},{x:42,y:7,w:24,h:2}];
export function landPrice(p:Progress){return 2500+1500*p.land.length;}
export function buyLand(s:State,i:number){if(!Number.isInteger(i)||!parcels[i]||s.progress.land.includes(i)||i===1&&!s.progress.land.includes(0)||i===3&&!s.progress.land.includes(2)||s.money<landPrice(s.progress))return false;s.money-=landPrice(s.progress);s.progress.land.push(i);return true;}
export function inLand(p:Progress|undefined,x:number,y:number){return x>=18&&x<66&&y>=9&&y<25||!!p?.land.some(i=>{const a=parcels[i];return !!a&&x>=a.x&&x<a.x+a.w&&y>=a.y&&y<a.y+a.h;});}
export type MissionCategory='rail'|'commerce'|'station';
type Mission={id:string;name:string;category:MissionCategory;target:number;reward:number;metric:(s:State)=>number};
export const goodsSold=(s:State)=>Object.values(s.commerce.sold).reduce((n,count)=>n+count,0);
const platformsAtFullLength=(s:State)=>s.rail.lanes.filter(l=>l.platform>=maxPlatformLength&&!l.offset).length;
const handledFreight=(s:State)=>s.regional.contracts.reduce((n,c)=>n+(c.performance?.handledCargoUnits??0),0);
export const missions:Mission[]=[
 {id:'passengers25',name:'Layani 25 penumpang / Serve 25 passengers',category:'rail',target:25,reward:200,metric:served},
 {id:'first',name:'Awal perjalanan / First journey',category:'rail',target:100,reward:1200,metric:served},
 {id:'passengers500',name:'Layani 500 penumpang / Serve 500 passengers',category:'rail',target:500,reward:1800,metric:served},
 {id:'passengers2000',name:'Layani 2.000 penumpang / Serve 2,000 passengers',category:'rail',target:2000,reward:4500,metric:served},
 {id:'tickets100',name:'Terbitkan 100 tiket / Issue 100 tickets',category:'rail',target:100,reward:500,metric:s=>s.passengers.tickets},
 {id:'network',name:'Jangkau 4 tujuan aktif / Serve 4 active destinations',category:'rail',target:4,reward:2000,metric:s=>new Set(s.rail.services.filter(v=>v.enabled).map(v=>v.to)).size},
 {id:'reliable',name:'Selesaikan 50 perjalanan tepat waktu / Complete 50 on-time trips',category:'rail',target:50,reward:2500,metric:s=>Math.max(0,s.rail.completed-s.rail.delayed)},
 {id:'fleet1',name:'Miliki rangkaian pertama / Own your first train',category:'rail',target:1,reward:600,metric:s=>s.rail.fleet.length},
 {id:'fleet5cars',name:'Miliki rangkaian dengan 5 gerbong / Own a train with 5 cars',category:'rail',target:maxCars,reward:1600,metric:s=>Math.max(0,...s.rail.fleet.map(f=>f.cars.length))},
 {id:'platform68',name:'Miliki peron tengah 68 petak / Build a centered 68-tile platform',category:'rail',target:1,reward:350,metric:platformsAtFullLength},
 {id:'contract1',name:'Selesaikan satu kontrak / Complete one contract',category:'rail',target:1,reward:1100,metric:s=>s.regional.contracts.filter(c=>c.status==='completed').length},
 {id:'freight120',name:'Tangani 120 unit kargo kontrak / Handle 120 contracted cargo units',category:'rail',target:120,reward:1000,metric:handledFreight},
 {id:'retail25',name:'Jual 25 produk / Sell 25 products',category:'commerce',target:25,reward:250,metric:goodsSold},
 {id:'retail100',name:'Jual 100 produk / Sell 100 products',category:'commerce',target:100,reward:1200,metric:goodsSold},
 {id:'retail500',name:'Jual 500 produk / Sell 500 products',category:'commerce',target:500,reward:2400,metric:goodsSold},
 {id:'shops',name:'Miliki 5 toko / Own 5 shops',category:'commerce',target:5,reward:1500,metric:s=>Object.keys(s.commerce.shops).length},
 {id:'locker20',name:'Layani 20 penggunaan loker / Serve 20 locker visits',category:'commerce',target:20,reward:500,metric:s=>s.staff.facilityUses?.lockerDecor??0},
 {id:'lounge15',name:'Layani 15 kunjungan ruang tunggu premium / Serve 15 lounge visits',category:'commerce',target:15,reward:600,metric:s=>s.staff.facilityUses?.lounge??0},
 {id:'clean15',name:'Bersihkan 15 sampah / Clean up 15 pieces of litter',category:'station',target:15,reward:200,metric:s=>s.staff.cleaned},
 {id:'clean50',name:'Bersihkan 50 sampah / Clean up 50 pieces of litter',category:'station',target:50,reward:800,metric:s=>s.staff.cleaned},
 {id:'clean200',name:'Bersihkan 200 sampah / Clean up 200 pieces of litter',category:'station',target:200,reward:1600,metric:s=>s.staff.cleaned},
 {id:'research1',name:'Selesaikan satu riset / Complete one research project',category:'station',target:1,reward:350,metric:s=>s.progress.research.length},
 {id:'research5',name:'Selesaikan 5 riset / Complete 5 research projects',category:'station',target:5,reward:2000,metric:s=>s.progress.research.length},
 {id:'land1',name:'Beli satu petak lahan / Buy one land parcel',category:'station',target:1,reward:400,metric:s=>s.progress.land.length},
 {id:'level3',name:'Capai stasiun tingkat 3 / Reach station level 3',category:'station',target:3,reward:2200,metric:s=>s.progress.level},
 {id:'master',name:'Capai terminal masa depan / Reach Future Terminal',category:'station',target:6,reward:10000,metric:s=>s.progress.level},
];
export function claim(s:State,id:string){const m=missions.find(m=>m.id===id);if(!m||s.progress.claimed.includes(id)||m.metric(s)<m.target)return false;s.progress.claimed.push(id);s.money+=m.reward;return true;}
export function recordCash(s:State,delta:number,minute=s.minute,taxable=0){if(!delta&&!taxable)return;const day=Math.floor(minute/1440);let row=s.progress.ledger.find(r=>r.day===day);if(!row){row={day,income:0,expense:0,tax:0,taxable:0};s.progress.ledger.push(row);}row.taxable=(row.taxable??0)+taxable;if(delta>=0)row.income+=delta;else row.expense-=delta;}
export function tickProgress(s:State,now:number){const p=s.progress;const day=Math.floor(now/1440);if(day<=p.lastDay)return;const prev=p.ledger.find(r=>r.day===day-1);if(prev){const tax=Math.floor((prev.taxable??0)*.05);prev.tax=tax;s.money-=tax;}p.lastDay=day;if(p.weather==='rain')p.rainEnded=now;p.weather=(['clear','rain','clear','fog','clear'] as const)[day%5];p.notices.push({day,id:p.weather==='rain'?'rain':p.weather==='fog'?'fog':'daily'});p.notices=p.notices.slice(-30);if(p.loan){const payment=Math.min(p.loan,p.loanInstallment??500,Math.max(0,s.money));s.money-=payment;p.loan-=payment;recordCash(s,-payment,now);}}
export const loanPlans=[{principal:5000,total:5500,installment:500},{principal:10000,total:11400,installment:800},{principal:20000,total:23600,installment:1500},{principal:15000,total:17400,installment:1100},{principal:25000,total:29500,installment:1800},{principal:30000,total:35400,installment:2200},{principal:35000,total:41300,installment:2500}];
export function loanLimit(s:State){return 10000+Math.max(0,s.progress.level-1)*5000;}
export function borrow(s:State,plan=0){const p=loanPlans[plan];if(s.progress.loan||!p||p.principal>loanLimit(s))return false;s.progress.loan=p.total;s.progress.loanInstallment=p.installment;s.money+=p.principal;return true;}
export function repay(s:State,amount:number){if(!Number.isSafeInteger(amount)||amount<=0||amount>s.money||amount>s.progress.loan)return false;s.money-=amount;s.progress.loan-=amount;return true;}

// Side doors connect purchased adjacent plots to the original concourse.
export function sideDoor(p:Progress|undefined,x:number,y:number){return y>=14&&y<=15&&((x===18&&!!p?.land.includes(0))||(x===65&&!!p?.land.includes(2)));}
