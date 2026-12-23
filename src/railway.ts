import {departed,type Journey} from './network.ts';
import {identityCost} from './station-identity.ts';
import {initialPlatformLength,maxCars,maxPlatformLength,trainLength} from './rail-dimensions.ts';
import {occurrenceKey,saveDeparture,type DepartureReport,type MissSummary} from './departure-report.ts';
import type {IncomeListener} from './station-income.ts';
import {canStore,markDelivery,unitReady,depotFleetBusy,tickDepot,layoutDepot,nextFleetArrival,parkingGap,parkedFleet,depotLeadBusy,shuntMinutes,type Depot} from './depot.ts';
import {wear,type Condition} from './unit-care.ts';
import {journeyCost} from './balancing.ts';
import {worker,work,presentWorker,credit,onShift,type Staff} from './employees.ts';
// Fictional station simulation. All coordinates and timings are game units.
export type Car='economy'|'business'|'executive'|'dining'|'freight'|'commuter'|'highspeed_middle'|'sleeper'|'baggage'|'airport_express'|'double_deck'|'heritage_wood'|'metro_middle'|'tram_middle'|'panorama_observation'|'dome_lounge'|'postal_express'|'box_van'|'container_flat'|'open_hopper'|'tank_wagon';
export type Livery='green_gold'|'blue_cream'|'red_cream';
export type LocoModel='heritage_diesel'|'diesel_hood'|'electric'|'commuter_cab'|'highspeed_cab'|'airport_cab'|'intercity_cab'|'metro_cab'|'steam_heritage'|'diesel_shunter';
export type Unit={condition?:Condition,id:number,livery:Livery}&({kind:'loco',model:LocoModel}|{kind:'car',car:Car});
export type Fleet={id:number,name:string,cars:Car[],livery:Livery,unitIds?:number[],locoModel?:LocoModel,carLiveries?:Livery[]};
export type Lane={bells?:import('./lane-bells.ts').LaneBells,bypass?:boolean,id:number,row:number,platform:number,offset?:number,hold?:boolean,freight?:boolean,usage?:PlatformUsage}; // platform length in tiles, centred at x=42
export type PlatformUsage='passenger'|'mixed'|'cargo';
export type ServiceUsage='passenger'|'cargo'|'both';
export type TicketClass='economy'|'business'|'executive';
export const ticketClasses:TicketClass[]=['economy','business','executive'];
export type RouteDay={fleetId?:number,contractId?:number,day:number,serviceId:number,name:string,from:string,to:string,tickets:number,boarded:number,revenue:number,fees:number,cost:number,completed:number};
export type ContractRule={startMinute:number,endMinute:number,days:number[],minDwell:number,maxDwell:number,origin:string,destination:string,direction:'east'|'west',cars:Car[],livery:Livery,usage?:ServiceUsage};
export type Service={usage?:ServiceUsage,supply?:boolean,fares?:Partial<Record<TicketClass,number>>,contractId?:number,contractWindowId?:string,contractRule?:ContractRule,timeMode?:'arrival',id:number,name:string,owner:'external'|'owned',fleetId?:number,cars:Car[],livery:Livery,locoModel?:LocoModel,carLiveries?:Livery[],from:string,to:string,direction:'east'|'west',minute:number,days:number[],dwell:number,travel:number,preferred:number,trackPolicy?:'preferred'|'fixed',pass:boolean,fare:number,fee:number,enabled:boolean};
export type Trip={held?:number;inspection?:{until:number;expedited?:boolean};coachLoad?:number[],meeting?:import('./dispatch.ts').Meeting,through?:import('./through-traffic.ts').Passage,passengerMisses?:MissSummary,ticketPoint?:number,arrivedAt?:number,shuntFrom?:number,driverId?:number,id:number,service:Service,scheduled:number,lane:number,phase:'waiting'|'entering'|'stopped'|'leaving',since:number};
export type Rail={enRoute?:Journey[],traffic?:import('./through-traffic.ts').Traffic,departures?:DepartureReport[],depot?:Depot,routeDays?:RouteDay[],units?:Unit[],lanes:Lane[],fleet:Fleet[],services:Service[],trips:Trip[],away:Record<number,number>,nextId:number,lastTick:number,mode:'auto'|'manual',completed:number,delayed:number,missed:number,fees:number,operating:number,history:{name:string,at:number,delay:number}[]};
export const cities=['Arunika','Cakrawala','Nirmala','Savana','Pesisir','Lembah','Kirana','Wana','Hayuna','Adikara','Sentana','Samudra'];
export const carPrice:Record<Car,number>={economy:900,business:1400,executive:2000,dining:1600,freight:1100,commuter:950,highspeed_middle:2400,sleeper:2200,baggage:850,airport_express:1700,double_deck:1800,heritage_wood:1000,metro_middle:1100,tram_middle:850,panorama_observation:2300,dome_lounge:2100,postal_express:1000,box_van:1100,container_flat:1300,open_hopper:1150,tank_wagon:1400};
export const carCapacity:Record<Car,number>={economy:80,business:56,executive:40,dining:0,freight:0,commuter:96,highspeed_middle:64,sleeper:32,baggage:0,airport_express:64,double_deck:112,heritage_wood:64,metro_middle:96,tram_middle:48,panorama_observation:36,dome_lounge:0,postal_express:0,box_van:0,container_flat:0,open_hopper:0,tank_wagon:0};
export const length=(cars:Car[])=>trainLength(cars.length);
export const requiresExtendedPlatform=(cars:Car[])=>length(cars)>initialPlatformLength;
export const capacity=(cars:Car[])=>cars.reduce((n,c)=>n+carCapacity[c],0);
export const price=(cars:Car[])=>2500+cars.reduce((n,c)=>n+carPrice[c],0);
export const laneCost=1800,platformTileCost=35, movement=18;
export function initialRail(minute:number):Rail {const base:Omit<Service,'id'|'name'|'minute'|'direction'|'from'|'to'>={timeMode:'arrival',owner:'external',cars:['economy','economy'],livery:'green_gold',days:[0,1,2,3,4,5,6],dwell:24,travel:120,preferred:0,pass:false,fare:0,fee:360,enabled:true};return {units:[],lanes:[{id:1,row:25,platform:initialPlatformLength}],fleet:[],services:[{...base,id:1,name:'Lokal 101',minute:390,direction:'east',from:'Lembah',to:'Kirana'},{...base,id:2,name:'Regional 204',minute:480,direction:'west',from:'Arunika',to:'Savana',livery:'blue_cream'},{...base,id:3,name:'Lokal 103',minute:720,direction:'east',from:'Lembah',to:'Kirana'},{...base,id:4,name:'Regional 206',minute:1020,direction:'west',from:'Kirana',to:'Lembah'}],trips:[],away:{},nextId:5,lastTick:Math.floor(minute),mode:'auto',completed:0,delayed:0,missed:0,fees:0,operating:0,history:[]};}
export type Wallet={commerce?:{unloads?:{source:{x:number,y:number}}[]},progress?:import("./progression.ts").Progress,money:number,rail:Rail,staff?:Staff,passengers?:{tripBoarded?:Record<string,number>,people:{pos:{x:number,y:number},serviceId?:number,scheduled?:number,phase?:string,kind?:string}[]},regional?:{cargoOrders:{city:string}[],contracts?:{id?:number,serviceId?:number,serviceIds?:number[],end?:number,endAt?:number,status?:string,legacy?:boolean,category?:'passenger'|'freight',missedPenaltyRate?:number,performance?:{completedTrips:number,onTimeTrips:number,delayedTrips:number,missedTrips:number},finance?:{serviceIncome:number,qualityAdjustment:number,handlingIncome:number,handlingCost:number,penalties:number,settledTrips:number,handledUnits:number}}[]},items?:{id:number,kind:string,x:number,y:number}[]};
export function addLane(s:Wallet){const r=s.rail;if(r.lanes.length>=3||s.money<laneCost)return false;s.money-=laneCost;r.lanes.push({id:r.lanes.length+1,row:25+5*r.lanes.length,platform:0});return true;}
export const platformStart=(l:Lane)=>42+(l.offset??0)-l.platform/2;
export function platformFits(l:Lane|undefined,cars:Car[]){return !!l&&l.platform>=length(cars)+2*Math.abs(l.offset??0);}
export const platformLengthLimit=(offset=0)=>maxPlatformLength-2*Math.abs(offset);
export function shiftPlatform(s:Wallet,id:number,offset:number){const l=s.rail.lanes.find(l=>l.id===id);if(!l||id===1||!l.platform||![-4,-2,0,2,4].includes(offset)||(l.offset??0)===offset||l.platform>platformLengthLimit(offset)||s.rail.trips.some(t=>t.phase!=='waiting')||s.passengers?.people.some(p=>p.pos.y===l.row-2)||s.commerce?.unloads?.some(d=>d.source.y===l.row-2))return false;if(!keepsExtendedServices(s.rail,{...l,offset}))return false;l.offset=offset;return true;}
export function setBypass(r:Rail,id:number,on:boolean){
 const lane=r.lanes.find(l=>l.id===id);
 if(!lane||id===1||lane.platform||!!lane.bypass===on||!laneSignal(r,id)
  ||on&&r.services.some(v=>v.enabled&&trackOrder(r,v).includes(id)&&trackOrder(r,v).length===1)
  ||r.trips.some(t=>t.phase==='waiting'&&trackOrder(r,t.service).includes(id)))return false;
 lane.bypass=on;
 return true;
}
export function setPlatform(s:Wallet,id:number,n:number){const l=s.rail.lanes.find(a=>a.id===id);if(!l||l.bypass||!Number.isInteger(n)||n<0||n%4||n<l.platform||n>platformLengthLimit(l.offset)||s.rail.trips.some(t=>t.lane===id)||s.money<(n-l.platform)*platformTileCost)return false;s.money-=(n-l.platform)*platformTileCost;l.platform=n;return true;}
// Shortening additional platforms is a separate irreversible action, without refund.
export function shortenPlatform(s:Wallet & {passengers?:{tripBoarded?:Record<string,number>,people:{pos:{x:number,y:number}}[]}},id:number,n:number){const l=s.rail.lanes.find(a=>a.id===id);if(!l||id===1||!Number.isInteger(n)||n<0||n>=l.platform||n%4||s.rail.trips.some(t=>t.phase!=='waiting'))return false;const row=l.row-2,oldStart=platformStart(l),oldEnd=Math.max(63,oldStart+l.platform-1),start=42+(l.offset??0)-n/2,end=Math.max(63,start+n-1);if(s.commerce?.unloads?.some(d=>d.source.y===row)||s.passengers?.people.some(p=>p.pos.y===row&&p.pos.x>=oldStart&&p.pos.x<=oldEnd&&(!n||p.pos.x<start||p.pos.x>end)))return false;if(!keepsExtendedServices(s.rail,{...l,platform:n,offset:n?l.offset:0}))return false;l.platform=n;if(!n)l.offset=0;return true;}
export const locoPrice:Record<LocoModel,number>={heritage_diesel:2500,diesel_hood:3200,electric:4200,commuter_cab:3000,highspeed_cab:5200,airport_cab:4400,intercity_cab:4600,metro_cab:3400,steam_heritage:2800,diesel_shunter:2200};
export const liveries:Livery[]=['green_gold','blue_cream','red_cream'];
export function holdLane(s:Wallet,id:number,hold:boolean){const l=s.rail.lanes.find(l=>l.id===id);if(!l||!!l.hold===hold)return false;l.hold=hold;return true;}
export function laneSignal(r:Rail,id:number,exceptTrip?:number){
 const l=r.lanes.find(l=>l.id===id);
 return !!l&&!l.hold&&!r.traffic?.active.some(t=>(t.lane===id||t.through.approach===id)&&t.through.clear>r.lastTick)
  &&!r.trips.some(t=>t.id!==exceptTrip&&t.lane===id&&t.phase!=='waiting');
}
// Migrate old pre-inventory consists without charging again or altering their ids.
export function ensureDepot(r:Rail){r.units??=[];for(const f of r.fleet){if(f.unitIds)continue;const loco:Unit={id:r.nextId++,kind:'loco',model:f.locoModel??'heritage_diesel',livery:f.livery};const cars:Unit[]=f.cars.map((car,i)=>({id:r.nextId++,kind:'car',car,livery:f.carLiveries?.[i]??f.livery}));r.units.push(loco,...cars);f.unitIds=[loco.id,...cars.map(c=>c.id)];}return r.units;}
export function buyUnit(s:Wallet,kind:LocoModel|Car,livery:Livery){if(!liveries.includes(livery))return false;const loco=Object.hasOwn(locoPrice,kind),car=Object.hasOwn(carPrice,kind);if(!loco&&!car)return false;const cost=loco?locoPrice[kind as LocoModel]:carPrice[kind as Car];if(s.money<cost)return false;const units=ensureDepot(s.rail);if(units.length>=240)return false;const id=s.rail.nextId,u:Unit=loco?{id,kind:'loco',model:kind as LocoModel,livery}:{id,kind:'car',car:kind as Car,livery};if(!canStore(s.rail,[u]))return false;s.money-=cost;s.rail.nextId++;units.push(u);markDelivery(s.rail,[id]);return true;}
export function unitOwner(r:Rail,id:number){return r.fleet.find(f=>f.unitIds?.includes(id));}
export function fleetEditable(r:Rail,id:number){return !r.depot?.staged?.[id]&&!depotFleetBusy(r,id)&&!((r.away[id]??0)>r.lastTick)&&!r.trips.some(t=>t.service.fleetId===id);}
export type AssemblyIssue={
 code:'name'|'locomotive'|'cars'|'duplicate'|'unit-missing'|'delivery'|'unit-busy'|'unit-owned'
  |'fleet-missing'|'fleet-busy'|'technician-missing'|'technician-shift'|'technician-rest'|'technician-desk'
  |'service-cargo'|'service-passenger'|'platform-length'|'platform-usage'|'platform-missing'|'cargo-orders'|'slot'|'schedule'|'lead'|'job'|'storage'|'parking';
 name?:string;unit?:number;at?:number;platform?:number;tiles?:number;available?:number;
};
type Consist=Required<Pick<Fleet,'unitIds'|'locoModel'|'livery'|'cars'|'carLiveries'>>;
function inspectConsist(r:Rail,ids:number[],owner?:number):{issue:AssemblyIssue}|{consist:Consist}{
 const units=ensureDepot(r);
 if(!ids.length)return {issue:{code:'locomotive'}};
 if(ids.length<2||ids.length>maxCars+1)return {issue:{code:'cars'}};
 if(new Set(ids).size!==ids.length)return {issue:{code:'duplicate'}};
 const picked:Unit[]=[];
 for(const id of ids){
  const unit=units.find(u=>u.id===id);
  if(!unit)return {issue:{code:'unit-missing',unit:id}};
  const until=r.depot?.delivery[id];
  if(until!==undefined&&until>r.lastTick)return {issue:{code:'delivery',unit:id,at:until}};
  if(!unitReady(r,id))return {issue:{code:'unit-busy',unit:id}};
  const actual=unitOwner(r,id);
  if(actual&&actual.id!==owner)return {issue:{code:'unit-owned',unit:id,name:actual.name}};
  picked.push(unit);
 }
 const [locomotive,...cars]=picked;
 if(locomotive.kind!=='loco')return {issue:{code:'locomotive'}};
 if(!cars.every(u=>u.kind==='car'))return {issue:{code:'cars'}};
 return {consist:{unitIds:[...ids],locoModel:locomotive.model,livery:locomotive.livery,cars:cars.map(u=>u.car),carLiveries:cars.map(u=>u.livery)}};
}
function readConsist(r:Rail,ids:number[],owner?:number){
 const result=inspectConsist(r,ids,owner);
 return 'consist' in result?result.consist:undefined;
}
function syncServices(r:Rail,f:Fleet){for(const v of r.services)if(v.fleetId===f.id&&v.owner==='owned')Object.assign(v,{cars:[...f.cars],livery:f.livery,locoModel:f.locoModel,carLiveries:f.carLiveries&&[...f.carLiveries]});}
export function workshopReady(s:Wallet){const w={money:s.money,items:s.items??[],staff:s.staff};return !s.staff||(w.items.some(a=>a.kind==='workshopDesk')?w.items.some(a=>a.kind==='workshopDesk'&&!!presentWorker(w,'workshop',s.rail.lastTick,a.id)):!!worker(w,'workshop',s.rail.lastTick));}
export function workshopAssemblyIssue(s:Wallet):AssemblyIssue|undefined{
 if(workshopReady(s))return;
 const techs=s.staff?.employees.filter(e=>e.role==='workshop')??[];
 if(!techs.length)return {code:'technician-missing'};
 const onDuty=techs.filter(e=>onShift(e,s.rail.lastTick));
 if(!onDuty.length)return {code:'technician-shift'};
 if(!onDuty.some(e=>!e.resting&&e.energy>=20))return {code:'technician-rest'};
 return {code:'technician-desk'};
}
export function fleetAssemblyPlan(s:Wallet,name:string,ids:number[],existing?:number):{issue:AssemblyIssue}|{consist:Consist;fleet?:Fleet}{
 const r=s.rail;
 if(!name.trim())return {issue:{code:'name'}};
 const workerIssue=workshopAssemblyIssue(s);
 if(workerIssue)return {issue:workerIssue};
 const fleet=existing===undefined?undefined:r.fleet.find(f=>f.id===existing);
 if(existing!==undefined&&!fleet)return {issue:{code:'fleet-missing'}};
 if(fleet&&!fleetEditable(r,fleet.id))return {issue:{code:'fleet-busy',name:fleet.name}};
 const result=inspectConsist(r,ids,existing);
 if('issue' in result)return result;
 const {consist}=result;
 if(fleet){
  const services=r.services.filter(v=>v.fleetId===fleet.id);
  const cargo=consist.cars.some(isCargoCar);
  for(const service of services){
   if(service.usage==='cargo'&&!cargo)return {issue:{code:'service-cargo',name:service.name}};
   if(service.usage==='passenger'&&!capacity(consist.cars))return {issue:{code:'service-passenger',name:service.name}};
   const fixed=service.trackPolicy==='fixed';
   if(service.enabled&&(fixed||requiresExtendedPlatform(consist.cars))&&!trackOrder(r,{...service,cars:consist.cars}).length){
    const platform=fixed?service.preferred:undefined,details={name:service.name,platform};
    if(platform!==undefined&&!r.lanes.some(l=>l.id===platform))return {issue:{code:'platform-missing',...details}};
    const candidates=platform===undefined?r.lanes:r.lanes.filter(l=>l.id===platform||l.id===platform+1);
    if(!candidates.some(l=>platformFits(l,consist.cars))){
     const available=Math.max(0,...candidates.map(l=>l.platform-2*Math.abs(l.offset??0)));
     return {issue:{code:'platform-length',...details,tiles:length(consist.cars),available}};
    }
    return {issue:{code:'platform-usage',...details}};
   }
  }
  if(!cargo&&fleet.cars.some(isCargoCar)&&s.regional?.cargoOrders.some(o=>services.some(v=>v.from===o.city)))return {issue:{code:'cargo-orders'}};
 }
 return {consist,fleet};
}
export function assembleFleet(s:Wallet,name:string,ids:number[],existing?:number){
 const plan=fleetAssemblyPlan(s,name,ids,existing);
 if('issue' in plan)return false;
 const r=s.rail,label=name.trim().slice(0,40);
 if(plan.fleet){Object.assign(plan.fleet,plan.consist,{name:label});syncServices(r,plan.fleet);}
 else r.fleet.push({...plan.consist,id:r.nextId++,name:label});
 if(s.staff)work({money:s.money,items:s.items??[],staff:s.staff},'workshop',r.lastTick);
 return true;
}
export function dismantleFleet(s:Wallet,id:number){const r=s.rail;ensureDepot(r);if(!r.fleet.some(f=>f.id===id)||!fleetEditable(r,id)||r.services.some(v=>v.fleetId===id)||!workshopReady(s))return false;if(r.depot){if(r.depot.job||r.depot.transfer)return false;const copy=structuredClone(r);copy.fleet=copy.fleet.filter(f=>f.id!==id);if(layoutDepot(copy).overflow.length)return false;delete r.depot.preferred[id];}r.fleet=r.fleet.filter(f=>f.id!==id);return true;}
export function repaintUnit(s:Wallet,id:number,livery:Livery){const r=s.rail;const u=ensureDepot(r).find(u=>u.id===id),f=unitOwner(r,id);if(!u||!unitReady(r,id)||!liveries.includes(livery)||u.livery===livery||s.money<120||!workshopReady(s)||f&&!fleetEditable(r,f.id))return false;s.money-=120;u.livery=livery;if(f){const a=readConsist(r,f.unitIds!,f.id)!;Object.assign(f,a);syncServices(r,f);}if(s.staff)work({money:s.money,items:s.items??[],staff:s.staff},'workshop',r.lastTick);return true;}
export function buyFleet(s:Wallet,name:string,cars:Car[],livery:Livery){if(!name.trim()||!liveries.includes(livery)||cars.length<1||cars.length>maxCars||cars.some(c=>!Object.hasOwn(carPrice,c))||s.money<price(cars))return false;const r=s.rail,units=ensureDepot(r);if(units.length+cars.length+1>240)return false;let next=r.nextId;const loco:Unit={id:next++,kind:'loco',model:'heritage_diesel',livery};const stock:Unit[]=cars.map(car=>({id:next++,kind:'car',car,livery}));const f:Fleet={id:next++,name:name.trim().slice(0,40),cars:[...cars],livery,unitIds:[loco.id,...stock.map(u=>u.id)],locoModel:loco.model,carLiveries:cars.map(()=>livery)};if(!canStore(r,[loco,...stock],f))return false;s.money-=price(cars);r.nextId=next;units.push(loco,...stock);r.fleet.push(f);markDelivery(r,f.unitIds!);return true;}
export function classFare(v:Service,k:TicketClass){return v.fares?.[k]??Math.round(v.fare*({economy:1,business:1.5,executive:2.2}[k]));}
export function classCapacity(v:Service,k:TicketClass){return v.cars.reduce((n,c)=>n+(carClass(c)===k?carCapacity[c]:0),0);}
export function setFares(w:Wallet,id:number,fares:Record<TicketClass,number>){const v=w.rail.services.find(v=>v.id===id);if(!v||v.owner!=='owned'||!ticketClasses.every(k=>Number.isSafeInteger(fares[k])&&fares[k]>=0&&fares[k]<=9999))return false;v.fares={...fares};v.fare=fares.economy;return true;}
export function routeDay(r:Rail,v:Service,now:number){const day=Math.floor(now/1440)+1;const rows=r.routeDays??=[];let row=rows.find(x=>x.day===day&&x.serviceId===v.id&&x.fleetId===v.fleetId);if(!row){row={day,serviceId:v.id,...(v.fleetId===undefined?{}:{fleetId:v.fleetId}),...(v.contractId===undefined?{}:{contractId:v.contractId}),name:v.name,from:v.from,to:v.to,tickets:0,boarded:0,revenue:0,fees:0,cost:0,completed:0};rows.push(row);}return row;}
export const allowsPassengers=(v:Pick<Service,'usage'|'cars'>)=>v.usage!=='cargo'&&capacity(v.cars)>0;
export const allowsCargo=(v:Pick<Service,'usage'|'cars'>)=>v.usage!=='passenger'&&v.cars.some(isCargoCar);
export const platformUsage=(l:Lane):PlatformUsage=>l.usage??'mixed';
export function servicePlatform(r:Rail,v:Pick<Service,'cars'|'usage'>,id:number){return [r.lanes.find(a=>a.id===id),r.lanes.find(a=>a.id===id+1)].find(l=>{if(!l||!platformFits(l,v.cars))return false;const use=platformUsage(l);return (!allowsPassengers(v)||use!=='cargo')&&(!allowsCargo(v)||use!=='passenger');});}
export function setPlatformUsage(w:Wallet,id:number,usage:PlatformUsage){const l=w.rail.lanes.find(l=>l.id===id);if(!l||!['passenger','mixed','cargo'].includes(usage)||w.rail.trips.some(t=>t.phase!=='waiting')||w.passengers?.people.some(p=>p.pos.y===l.row-2)||w.commerce?.unloads?.some(x=>x.source.y===l.row-2))return false;const copy=structuredClone(w.rail),target=copy.lanes.find(l=>l.id===id)!;target.usage=usage;target.freight=usage==='cargo';if(!keepsExtendedServices(w.rail,target)||copy.services.some(v=>v.enabled&&v.trackPolicy==='fixed'&&!trackFits(copy,v,v.preferred)))return false;l.usage=usage;l.freight=usage==='cargo';return true;}
export function trackFits(r:Rail,v:Pick<Service,'cars'|'pass'|'usage'>,id:number){return r.lanes.some(l=>l.id===id&&!l.bypass)&&(v.pass||!!servicePlatform(r,v,id));}
export function trackOrder(r:Rail,v:Pick<Service,'cars'|'pass'|'preferred'|'trackPolicy'|'usage'>){const preferred=(l:Lane)=>allowsPassengers(v)?platformUsage(l)==='passenger'?2:platformUsage(l)==='mixed'?1:0:allowsCargo(v)?(l.freight||platformUsage(l)==='cargo')?2:1:1;const sorted=[...r.lanes].sort((a,b)=>preferred(b)-preferred(a));return [...new Set(v.trackPolicy==='fixed'?[v.preferred]:[v.preferred,...sorted.map(l=>l.id)])].filter(id=>trackFits(r,v,id));}
function keepsExtendedServices(r:Rail,lane:Lane){
 const next={...r,lanes:r.lanes.map(l=>l.id===lane.id?lane:l)};
 return r.services.every(v=>!v.enabled||v.owner!=='owned'||!requiresExtendedPlatform(v.cars)
  ||!trackOrder(r,v).length||trackOrder(next,v).length>0);
}
export function plannedLane(r:Rail,v:Service|undefined,t?:Trip){return t?.lane|| (v?trackOrder(r,v)[0]:undefined)||1;}
function serviceValid(r:Rail,d:Omit<Service,'id'>){
 const fleet=r.fleet.find(f=>f.id===d.fleetId),cars=fleet?.cars??d.cars;
 const owned=d.owner==='owned',track={...d,cars};
 return !!d.name.trim()&&cities.includes(d.from)&&cities.includes(d.to)&&d.from!==d.to
  &&['east','west'].includes(d.direction)&&['external','owned'].includes(d.owner)
  &&Number.isInteger(d.minute)&&d.minute>=0&&d.minute<1440
  &&!!d.days.length&&d.days.every(x=>Number.isInteger(x)&&x>=0&&x<=6)
  &&Number.isInteger(d.travel)&&d.travel>=30&&d.travel<=1440
  &&Number.isInteger(d.dwell)&&d.dwell>=10&&d.dwell<=120
  &&Number.isFinite(d.fare)&&d.fare>=0&&Number.isFinite(d.fee)&&d.fee>=0
  &&Number.isInteger(d.preferred)&&d.preferred>=0&&d.preferred<=r.lanes.length
  &&(d.usage===undefined||d.usage==='both'||d.usage==='passenger'&&capacity(cars)>0||d.usage==='cargo'&&cars.some(isCargoCar))
  &&d.cars.length>=1&&d.cars.length<=maxCars&&d.cars.every(c=>Object.hasOwn(carPrice,c))
  &&(d.trackPolicy===undefined||d.trackPolicy==='preferred'||d.trackPolicy==='fixed')
  &&(!owned||!!fleet&&!d.pass)
  &&(d.trackPolicy!=='fixed'||d.preferred>0&&trackFits(r,track,d.preferred))
  &&(!d.enabled||!owned||!requiresExtendedPlatform(cars)||trackOrder(r,track).length>0);
}
function normalizedService(r:Rail,d:Omit<Service,'id'>){const f=d.owner==='owned'?r.fleet.find(x=>x.id===d.fleetId):undefined;return {...structuredClone(d),timeMode:'arrival' as const,name:d.name.trim().slice(0,40),days:[...new Set(d.days)].sort((a,b)=>a-b),cars:f?[...f.cars]:[...d.cars],livery:f?f.livery:d.livery,locoModel:f?.locoModel??d.locoModel,carLiveries:f?.carLiveries&&[...f.carLiveries]||d.carLiveries};}
export function addService(s:Wallet,d:Omit<Service,'id'>){const r=s.rail;if(!serviceValid(r,d)||r.depot?.job?.fleetId!==undefined&&r.depot.job.fleetId===d.fleetId)return false;r.services.push({...normalizedService(r,d),id:r.nextId++});return true;}
export type ScheduleEdit=Pick<Service,'name'|'from'|'to'|'direction'|'minute'|'days'|'dwell'|'travel'|'preferred'|'trackPolicy'|'fleetId'|'usage'>;
export function scheduleLocked(s:Wallet,id:number){return s.rail.trips.some(t=>t.service.id===id)||!!s.passengers?.people.some(p=>p.serviceId===id&&p.kind!=='arrival'&&p.kind!=='visitor'&&p.phase!=='exit');}
export function contractLocked(s:Wallet,id:number){return !!s.regional?.contracts?.some(c=>(c.legacy||c.status===undefined)&&(c.serviceId===id||c.serviceIds?.includes(id))&&(c.endAt??c.end??0)>s.rail.lastTick);}
export function editSchedule(s:Wallet,id:number,patch:Partial<ScheduleEdit>){const r=s.rail,v=r.services.find(v=>v.id===id);if(!v||s.rail.depot?.job?.fleetId!==undefined&&s.rail.depot.job.fleetId===v.fleetId)return false;const next={...v,...patch};const timingChanged=(next.usage??'both')!==(v.usage??'both')||next.minute!==v.minute||next.from!==v.from||next.to!==v.to||next.direction!==v.direction||next.dwell!==v.dwell||next.travel!==v.travel||next.fleetId!==v.fleetId||[...next.days].sort().join(',')!==[...v.days].sort().join(',');if(timingChanged&&(scheduleLocked(s,id)||contractLocked(s,id)))return false;if(v.owner==='external'&&next.fleetId!==v.fleetId)return false;if(v.contractRule){const q=v.contractRule;const sameDays=[...next.days].sort((a,b)=>a-b).join(',')===[...q.days].sort((a,b)=>a-b).join(',');if(next.from!==q.origin||next.to!==q.destination||next.direction!==q.direction||q.usage!==undefined&&next.usage!==q.usage||next.owner!=='external'||next.pass||next.cars.join(',')!==q.cars.join(',')||next.livery!==q.livery||next.minute<q.startMinute||next.minute>q.endMinute||!sameDays||next.dwell<q.minDwell||next.dwell>q.maxDwell||next.trackPolicy!=='fixed'||next.preferred<1||scheduleConflicts(r,{...next,id,enabled:true}).length)return false;}const f=r.fleet.find(f=>f.id===next.fleetId);if(v.owner==='owned'&&f)next.cars=[...f.cars];if(timingChanged&&v.owner==='owned'&&v.cars.some(isCargoCar)&&s.regional?.cargoOrders.some(o=>o.city===v.from)&&(next.from!==v.from||!allowsCargo(next)))return false;if(!serviceValid(r,next))return false;Object.assign(v,normalizedService(r,next));return true;}
export function approachLead(r:Rail,service:Pick<Service,'owner'>){
 return movement+(service.owner==='owned'&&r.depot?shuntMinutes:0);
}

function trackCapacity(choices:readonly number[][]){
 const occupants=new Map<number,number>();
 function place(index:number,used:Set<number>):boolean{
  for(const track of choices[index]){
   if(used.has(track))continue;
   used.add(track);
   const prior=occupants.get(track);
   if(prior===undefined||place(prior,used)){
    occupants.set(track,index);
    return true;
   }
  }
  return false;
 }
 for(let index=0;index<choices.length;index++)place(index,new Set());
 return occupants.size;
}

// Track occupancy ends when the departure leaves the map. A personal consist
// stays reserved through its regional journey as well.
export function scheduleConflicts(r:Rail,v:Omit<Service,'id'>&{id?:number}){
 if(!v.enabled)return [];
 const week=7*1440;
 const tracks=trackOrder(r,v);
 const lead=approachLead(r,v),exit=movement+(v.pass?0:v.dwell);
 const existing=r.services.filter(other=>other.id!==v.id&&other.enabled).map(other=>({
  service:other,
  tracks:trackOrder(r,other),
  lead:approachLead(r,other),
  exit:movement+(other.pass?0:other.dwell),
  sameFleet:v.owner==='owned'&&other.owner==='owned'&&v.fleetId===other.fleetId,
 }));
 const conflicts=new Set<Service>();
 for(const day of v.days){
  const at=day*1440+v.minute,start=at-lead,end=at+exit;
  const overlaps:{service:Service;tracks:number[];begin:number;finish:number}[]=[];
  for(const candidate of existing)for(const otherDay of candidate.service.days)for(const shift of [-week,0,week]){
   const otherAt=otherDay*1440+candidate.service.minute+shift;
   const begin=otherAt-candidate.lead,finish=otherAt+candidate.exit;
   if(candidate.sameFleet&&start<finish+candidate.service.travel&&begin<end+v.travel)conflicts.add(candidate.service);
   if(tracks.length&&candidate.tracks.length&&start<finish&&begin<end){
    overlaps.push({service:candidate.service,tracks:candidate.tracks,begin,finish});
   }
  }
  // Occupancy can exceed capacity only when a service enters the window.
  for(const time of new Set(overlaps.map(item=>Math.max(start,item.begin)))){
   const concurrent=overlaps.filter(item=>item.begin<=time&&time<item.finish);
   const options=concurrent.map(item=>item.tracks);
   if(trackCapacity([...options,tracks])===trackCapacity(options)){
    for(const item of concurrent)conflicts.add(item.service);
   }
  }
 }
 return [...conflicts];
}
export function available(s:Wallet,t:Trip,lane:number){const r=s.rail;return laneSignal(r,lane,t.id)&&trackOrder(r,t.service).includes(lane);}
function fromDepot(r:Rail,t:Trip){
 const id=t.service.fleetId;
 return t.service.owner==='owned'&&id!==undefined&&!!r.depot&&parkedFleet(r,id);
}
function fleetBusy(r:Rail,t:Trip,now:number){const id=t.service.fleetId;return t.service.owner==='owned'&&id!==undefined&&(depotFleetBusy(r,id)||(r.away[id]??0)>now||r.trips.some(a=>a.id!==t.id&&a.service.fleetId===id&&a.phase!=='waiting'));}
export function availableDriver(s:Wallet,t:Trip,now:number){return s.staff?.employees.filter(e=>e.role==='driver'&&onShift(e,now)&&!e.resting&&e.energy>=20&&(!e.driverFleet||e.driverFleet===t.service.fleetId)&&(e.drivingUntil??0)<=now&&!s.rail.trips.some(x=>x.phase!=='waiting'&&x.driverId===e.id)).sort((a,b)=>Number(b.driverFleet===t.service.fleetId)-Number(a.driverFleet===t.service.fleetId)||b.skill-a.skill||a.id-b.id)[0];}
// Engine checks hold the train outside the station. No platform is reserved.
export function expediteCheck(s:Wallet,id:number){
 const r=s.rail,t=r.trips.find(q=>q.id===id&&q.phase==='waiting');
 const check=t?.inspection;
 if(!check||check.expedited||check.until<=r.lastTick+4||!workshopReady(s)||s.money<45)return false;
 s.money-=45;r.operating+=45;
 if(r.depot){
  const day=Math.floor(r.lastTick/1440)+1,costs=r.depot.serviceCosts??={};
  costs[day]=(costs[day]??0)+45;
 }
 check.expedited=true;check.until=r.lastTick+4;
 return true;
}
// Only this occurrence is extended. Timetable, delay penalties and future
// journeys keep their original dwell time.
export function holdConnection(r:Rail,id:number){
 const t=r.trips.find(t=>t.id===id);
 if(!t||t.held||t.phase!=='stopped'||t.service.pass||t.through||!allowsPassengers(t.service))return false;
 const until=Math.max(t.meeting?.until??0,t.since+t.service.dwell);
 if(until<=r.lastTick)return false;
 t.held=until+3-t.since-t.service.dwell;
 t.service={...t.service,dwell:t.service.dwell+t.held};
 return true;
}
export function waitingReason(s:Wallet,t:Trip){
 const r=s.rail;
 if((t.inspection?.until??0)>r.lastTick)return 'inspection';
 if(t.service.owner==='owned'&&s.staff&&!availableDriver(s,t,r.lastTick))return 'driver';
 if(fleetBusy(r,t,r.lastTick))return 'fleet';
 if(!trackOrder(r,t.service).length)return 'platform';
 if(!trackOrder(r,t.service).some(id=>available(s,t,id)))return 'track';
 if(fromDepot(r,t)&&depotLeadBusy(r,r.lastTick))return 'depot';
 if(r.mode==='manual')return 'manual';
 if(s.staff&&!worker({money:s.money,items:s.items??[],staff:s.staff},'dispatcher',r.lastTick))return 'dispatcher';
 return 'ready';
}
export function assign(s:Wallet,trip:number,lane:number){
 const r=s.rail,t=r.trips.find(a=>a.id===trip);
 if(!t||t.phase!=='waiting'||(t.inspection?.until??0)>r.lastTick||fleetBusy(r,t,r.lastTick)||!available(s,t,lane))return false;
 const shunt=fromDepot(r,t);
 if(shunt&&depotLeadBusy(r,r.lastTick))return false;
 if(t.service.owner==='owned'&&s.staff){
  const driver=availableDriver(s,t,r.lastTick);
  if(!driver)return false;
  t.driverId=driver.id;
  driver.drivingUntil=r.lastTick+2*movement+(t.service.pass?0:t.service.dwell)+t.service.travel+(shunt?shuntMinutes:0);
 }
 if(t.service.fleetId!==undefined&&r.depot?.staged)delete r.depot.staged[t.service.fleetId];
 t.lane=lane;
 t.phase='entering';
 t.since=r.lastTick+(shunt?shuntMinutes:0);
 if(shunt)t.shuntFrom=r.lastTick;
 if(s.staff)work({money:s.money,items:s.items??[],staff:s.staff},'dispatcher',r.lastTick);
 return true;
}
export function tickRail(s:Wallet,minute:number,onIncome?:IncomeListener){
 const r=s.rail;
 for(let now=r.lastTick+1;now<=Math.floor(minute);now++){
  r.lastTick=now;
  if(r.enRoute?.some(j=>j.until<=now))r.enRoute=r.enRoute.filter(j=>j.until>now);
  for(const [id,end] of Object.entries(r.away))if(end<=now){
   delete r.away[Number(id)];
   if(r.depot){
    if(nextFleetArrival(r,Number(id),now)-now>=parkingGap&&!depotLeadBusy(r,now))r.depot.returning[Number(id)]=now;
    else (r.depot.staged??={})[Number(id)]=true;
   }
  }
  tickDepot(s,now);
  for(const v of r.services){
   if(!v.enabled)continue;
   const shunt=v.owner==='owned'&&v.fleetId!==undefined&&r.depot&&parkedFleet(r,v.fleetId);
   const candidates=shunt?[now+movement+shuntMinutes,now+movement]:[now+movement];
   for(const arrival of candidates)if(v.minute===arrival%1440&&v.days.includes(Math.floor(arrival/1440)%7)
    &&!r.trips.some(t=>t.service.id===v.id&&t.scheduled===arrival)){
    r.trips.push({id:r.nextId++,service:structuredClone(v),scheduled:arrival,lane:0,phase:'waiting',since:now});
   }
  }
 for(const t of [...r.trips]){
  if(t.phase==='waiting'&&!t.inspection&&t.service.owner==='owned'&&!fleetBusy(r,t,now)){
   const engine=r.fleet.find(f=>f.id===t.service.fleetId)?.unitIds?.[0];
   const health=r.units?.find(u=>u.id===engine)?.condition?.engine??100;
   if(health<35)t.inspection={until:now+18};
  }
  const driving=s.staff?.employees.find(e=>e.id===t.driverId);
  if(driving&&t.phase!=='waiting')driving.drivingUntil=Math.max(driving.drivingUntil??0,now+1);
  if(t.phase==='entering'&&now-t.since>=movement){
   t.phase='stopped';t.since=now;t.arrivedAt=now;
   if(t.service.owner==='external'&&t.service.fee>0)onIncome?.({kind:'arrival',lane:t.lane,amount:t.service.fee});
  }
  else if(t.phase==='leaving'&&now-t.since>=movement){
   const v=t.service,fogGrace=s.progress?.weather==='fog'?1:0,delay=Math.max(0,now-t.scheduled-movement-(v.pass?0:v.dwell)+(t.held??0)-(t.meeting?.extra??0)-fogGrace),contract=s.regional?.contracts?.find(c=>c.id===v.contractId);
   if(v.owner==='external'){
    const multiplier=contract&&!contract.legacy?(delay ? .9 : 1.05):1,payout=Math.round(v.fee*multiplier);
    s.money+=payout;r.fees+=payout;routeDay(r,v,now).fees+=payout;
    if(payout>0)onIncome?.({kind:'contract',lane:t.lane,amount:payout});
    if(contract?.finance){contract.finance.serviceIncome+=v.fee;contract.finance.qualityAdjustment+=payout-v.fee;contract.finance.settledTrips++;}
   }else{
    const cost=identityCost(s.progress?.book?.city,v,journeyCost(v,!!s.progress?.research.includes("rail")))+(v.fleetId===undefined?0:wear(r,v.fleetId,v.travel));s.money-=cost;r.operating+=cost;routeDay(r,v,now).cost+=cost;
    if(v.fleetId!==undefined)r.away[v.fleetId]=now+v.travel;
    const e=s.staff?.employees.find(e=>e.id===t.driverId);if(e){credit(e);e.drivingUntil=now+v.travel;}
   }
   departed(r,v,now);
   r.completed++;routeDay(r,v,now).completed++;if(delay)r.delayed++;
   if(contract?.performance){contract.performance.completedTrips++;if(delay)contract.performance.delayedTrips++;else contract.performance.onTimeTrips++;}
   saveDeparture(r,t,t.since,s.passengers?.tripBoarded?.[occurrenceKey(v.id,t.scheduled)],servicePlatform(r,v,t.lane)?.id,delay,!v.pass&&allowsPassengers(v));
   r.history.unshift({name:v.name,at:now,delay});r.history=r.history.slice(0,40);r.trips=r.trips.filter(x=>x.id!==t.id);
  }else if(t.phase==='waiting'&&now-t.scheduled>=180){
   saveDeparture(r,t,now,0,undefined,undefined,!t.service.pass&&allowsPassengers(t.service));
   r.missed++;const contract=s.regional?.contracts?.find(c=>c.id===t.service.contractId);
   if(contract?.performance)contract.performance.missedTrips++;
   if(contract&&!contract.legacy){const penalty=Math.max(0,Math.round(t.service.fee*(contract.missedPenaltyRate??.25)));if(penalty){s.money-=penalty;r.operating+=penalty;routeDay(r,t.service,now).cost+=penalty;if(contract.finance)contract.finance.penalties+=penalty;}}
   r.trips=r.trips.filter(x=>x.id!==t.id);
  }
 }
  if(s.progress?.weather==='fog'&&now%3===0)continue;
  for(const t of r.trips)if(t.phase==='stopped'&&now>=(t.meeting?.until??0)&&now-t.since>=(t.service.pass?0:t.service.dwell)){
   t.phase='leaving';
   t.since=now;
  }
  if(r.mode!=='auto')continue;
  const waiting=r.trips.filter(t=>t.phase==='waiting').sort((a,b)=>a.scheduled-b.scheduled
   ||Number(b.service.trackPolicy==='fixed')-Number(a.service.trackPolicy==='fixed')||a.id-b.id);
  for(const t of waiting){
   if(s.staff&&!worker({money:s.money,items:s.items??[],staff:s.staff},'dispatcher',now))break;
   trackOrder(r,t.service).some(id=>assign(s,t.id,id));
  }
 }
}
export function railPosition(t:Trip,minute:number){if(t.through)return 42+(t.service.direction==='east'?1:-1)*(minute-t.through.at)*t.through.speed;const len=length(t.service.cars);const f=Math.max(0,Math.min(1,(minute-t.since)/movement));const east=t.service.direction==='east';const center=t.phase==='entering'?(east?-len/2:84+len/2)+(42-(east?-len/2:84+len/2))*f:t.phase==='leaving'?42+((east?84+len/2:-len/2)-42)*f:42;return center;}

export const cargoCars:readonly Car[]=["freight","box_van","container_flat","open_hopper","tank_wagon"];
export function isCargoCar(c:Car){return cargoCars.includes(c);}
export function carClass(c:Car):TicketClass|undefined{const m:Partial<Record<Car,TicketClass>>={"commuter": "economy", "highspeed_middle": "business", "sleeper": "executive", "airport_express": "business", "double_deck": "economy", "heritage_wood": "economy", "metro_middle": "economy", "tram_middle": "economy", "panorama_observation": "executive"};return c==="economy"||c==="business"||c==="executive"?c:m[c];}
