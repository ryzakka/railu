import {tickTraffic} from './through-traffic.ts';
import {startOccasion} from './community.ts';
import {beginTasks,checkLetters} from './task-book.ts';
import {ticketMachineApproach} from './ticket-machines.ts';
import {platformBoardApproach} from './platform-information.ts';
import {gatePassKey,ticketGateCorridor,ticketGateSite} from './ticket-gates.ts';
import {waitingSeatCells,waitingSeatOccupied} from './waiting-seats.ts';
import {awardStationGrants} from './station-grants.ts';
import type {IncomeListener} from './station-income.ts';
import {warehousePoint,warehouseCells,customWarehouse,makeDraft,validateDraft} from './architecture.ts';
import type {BoardingEvent} from './living-motion.ts';
import {isStationService,serviceOccupancy,servicePoint,serviceVisitSlots} from './station-services.ts';
import {counters,samplePerformance} from './balancing.ts';
import {initialProgress,inLand,sideDoor,tickProgress,recordCash,syncCampaignProgress,campaignMetrics,type Progress} from './progression.ts';
import {initialStaff,staffSpot,tickStaff,ensureWorkforce,type Role,type Staff} from './employees.ts';
import {initialRegional,migrateRegional,tickRegion,tickCargo,scheduleSupply,type Regional} from './regional.ts';
import {initialCommerce,reconcile,tickCommerce,isShop,shopUsed,type Commerce} from './commercial.ts';
import {topology,findPath,reachable,entrance,type Cell} from './passengers.ts';
import {initialRail,tickRail,ensureDepot,type Rail} from './railway.ts';
import {initialPassengers,tickPassengers,type PassengerState} from './passengers.ts';
export const TILE=16, WIDTH=84, HEIGHT=38;
import {catalog,isFloor,isStructure,isSubgrid,isPassable,cells,isDecoration,isWaitingSeat,type Kind} from './catalog.ts';
export {catalog,type Kind} from './catalog.ts';
export type Item={id:number,kind:Kind,x:number,y:number,parent?:number,variant?:number};
export type State={studio?:import('./station-studio.ts').Studio,version:11,name:string,money:number,minute:number,items:Item[],nextId:number,rail:Rail,passengers:PassengerState,commerce:Commerce,staff:Staff,regional:Regional,progress:Progress};
export function fresh(name='Stasiun Embun'):State {
 return initialStation(name,false);
}

function initialStation(name:string,opening:boolean):State {
 // The playable station keeps its central aisle clear. The demo timetable
 // and legacy fixtures retain their original layout.
 const items:Item[]=[
  {id:1,kind:'ticket',x:opening?37:23,y:10},
  {id:2,kind:'cafe',x:opening?28:32,y:10},
  {id:3,kind:'market',x:opening?49:41,y:10},
  {id:4,kind:'bench',x:29,y:16},
  {id:5,kind:'bench',x:opening?51:39,y:16},
  {id:6,kind:'lamp',x:25,y:23},
  {id:7,kind:'lamp',x:45,y:23},
 ];
 const s={version:11,name,money:12000,minute:360,items,nextId:8,rail:initialRail(360),passengers:initialPassengers(360),commerce:initialCommerce(360),regional:initialRegional(360),progress:initialProgress(360)} as State;s.staff=initialStaff(360,s.items);reconcile(s);return s;}
// New-game factory: the station opens without any timetable or player-owned fleet.
export function freshGame(name='Rail U'):State {
 const s=initialStation(name,true);
 s.rail.services=[];s.rail.fleet=[];s.rail.units=[];s.rail.trips=[];s.rail.nextId=1;s.rail.completed=0;s.rail.delayed=0;s.rail.missed=0;s.rail.fees=0;s.rail.operating=0;s.rail.history=[];
 // The opening station is already operating: it has shelf stock, but the player
 // still learns procurement and replenishment during the business chapter.
 const cafe=s.commerce.shops[2],market=s.commerce.shops[3];
 if(cafe){cafe.stock={beans:12,tea_leaf:12,flour:12,water:12};cafe.unitCosts={beans:5,tea_leaf:3,flour:4,water:4};}
 if(market){market.stock={water:12,snack:12,milk:12};market.unitCosts={water:4,snack:5,milk:7};}
 // No owned train or information desk exists yet, so those specialist roles
 // would be idle payroll. They remain available in recruitment when needed.
 s.staff.employees=s.staff.employees.filter(e=>!['information','driver','workshop'].includes(e.role));
 s.staff.nextId=Math.max(1,...s.staff.employees.map(e=>e.id+1));
 const hall=topology(s,'allStaff');
 const posts:Partial<Record<Role,Cell>>={
  cleaner:{x:46,y:14},security:{x:33,y:15},dispatcher:{x:42,y:12},platform:{x:41,y:23},
 };
 for(const employee of s.staff.employees){
  const facility=s.items.find(item=>item.id===employee.facility);
  if(facility){
   const spot=staffSpot(facility,hall,employee.role);
   if(!spot)continue;
   employee.pos=spot;
   employee.ready=true;
   employee.activity='service';
  }else employee.pos=posts[employee.role]??employee.pos;
 }
 return s;
}
// Reserve the built-in hall entrances and track tiles; floor decoration may cover walking areas.
export function railCell(s:State,_x:number,y:number):boolean{return s.rail.lanes.some(lane=>y+1>lane.row&&y<lane.row+2);}
export function reservedCell(s:State,x:number,y:number):boolean {if(s.progress.architecture?.shell[`${x},${y}`]!==undefined)return railCell(s,x,y)||s.progress.architecture.shell[`${x},${y}`]!=="open";return railCell(s,x,y)||((x===18||x===65)&&y>=9&&y<21)||((y===9||y===20||y===21)&&x>=18&&x<66)||((x===40||x===41)&&y===8)||sideDoor(s.progress,x,y);}
export function valid(s:State,kind:Kind,x:number,y:number,ignore=0):boolean {
 const a=catalog[kind];if(!a||!Number.isInteger(x*(isSubgrid(kind)?2:1))||!Number.isInteger(y*(isSubgrid(kind)?2:1)))return false;
 if(kind==='ticketGate'){
  if(s.progress.architecture?.ticketBoundary||s.items.some(item=>item.kind==='ticketGate'&&item.id!==ignore)||!ticketGateSite(topology(s).walkable,x,y))return false;
  if(s.items.some(i=>waitingSeatCells(i).some(p=>ticketGateCorridor({x,y},p))))return false;
 }
 const covered=cells(kind,x,y);
 const gate=s.items.find(i=>i.kind==='ticketGate');
 if(gate&&!isPassable(kind)&&[...covered,...waitingSeatCells({kind,x,y}),...(kind==='ticketMachine'?[ticketMachineApproach({x,y})]:[])].some(p=>ticketGateCorridor(gate,p)))return false;if(!covered.every(p=>inLand(s.progress,p.x,p.y)&&!railCell(s,p.x,p.y)&&(isFloor(kind)||kind==='ticketGate'||!reservedCell(s,p.x,p.y))))return false;
 if(!isFloor(kind)&&customWarehouse(s.progress)&&covered.some(p=>[...warehouseCells(s.progress,s.commerce.capacity),warehousePoint(s.progress)].some(q=>p.x===q.x&&p.y===q.y)))return false;
 if(s.items.some(b=>{if(b.id===ignore||isFloor(kind)!==isFloor(b.kind)||isFloor(kind)&&!ignore)return false;const c=catalog[b.kind];return x<b.x+c.w&&x+a.w>b.x&&y<b.y+c.h&&y+a.h>b.y;}))return false;
 if(isFloor(kind)&&!ignore&&s.items.some(i=>i.kind===kind&&i.x===x&&i.y===y))return false;
 if(kind==='doorway'&&!covered.every(p=>topology(s).walkable(p)))return false;
 if(isStructure(kind)||isStationService(kind)||isDecoration(kind)||isWaitingSeat(kind)||['platformBoard','ticketMachine','informationKiosk'].includes(kind)||['securityPost','dispatchDesk','workshopDesk'].includes(kind)||['planter','queueBarrier','clockPole','lockerDecor','recyclingDecor','vendingDecor'].includes(kind)||kind==='shopModule'||isSubgrid(kind)&&(!Number.isInteger(x)||!Number.isInteger(y))){
  const nav=topology(s,s.progress.architecture?"allStaff":"public");if(!ignore&&!covered.every(p=>nav.walkable(p)))return false;
  if(covered.some(p=>p.x===warehousePoint(s.progress).x&&p.y===warehousePoint(s.progress).y||p.x===40&&p.y===10||s.passengers.people.some(q=>q.pos.x===p.x&&q.pos.y===p.y)||s.staff.employees.some(q=>q.pos.x===p.x&&q.pos.y===p.y)||s.commerce.deliveries.some(q=>q.pos.x===p.x&&q.pos.y===p.y)))return false;
  const before=reachable(nav,entrance),next={...s,items:[...s.items.filter(i=>i.id!==ignore),{id:ignore||-1,kind,x,y}]};const after=reachable(topology(next,s.progress.architecture?"allStaff":"public"),entrance);const occupied=new Set(covered.map(p=>p.y*WIDTH+p.x));
  for(const k of before)if(!occupied.has(k)&&!after.has(k))return false;
  if(kind==='ticketMachine'){const front=ticketMachineApproach({x,y});if(front.y>=20||!after.has(front.y*WIDTH+front.x))return false;}
  if(kind==='platformBoard'||kind==='informationKiosk'){
   const front=platformBoardApproach({x,y,kind});
   if(front.y>=20&&!(kind==='platformBoard'&&s.progress.architecture?.ticketBoundary)||!after.has(front.y*WIDTH+front.x))return false;
  }
  if(isWaitingSeat(kind)&&waitingSeatCells({kind,x,y}).some(p=>!after.has(p.y*WIDTH+p.x)))return false;
  if(isStationService(kind)){const n=topology(next,s.progress.architecture?.ticketBoundary?'passenger':'public');const count=serviceVisitSlots(kind);for(let i=0;i<count;i++){const g=servicePoint({kind,x,y},i,n);if(!g||!after.has(g.y*WIDTH+g.x))return false;}}
 }
 if(s.progress.architecture&&!isFloor(kind)){const d=makeDraft(s);d.items=[...s.items.filter(i=>i.id!==ignore),{id:ignore||s.nextId,kind,x,y}];const old=new Set(validateDraft(s,makeDraft(s)));if(validateDraft(s,d).some(e=>!old.has(e)))return false;}
 return true;
}
export function build(s:State,k:Kind,x:number,y:number){if(k==='shopModule')return false;if(k==='doorway')return placeDoor(s,x,y);if(!valid(s,k,x,y)||s.money<catalog[k].cost)return false;if(isFloor(k)){const old=s.items.find(i=>isFloor(i.kind)&&i.x===x&&i.y===y);if(old?.kind===k)return false;if(old){s.money-=catalog[k].cost;old.kind=k;delete old.variant;return true;}}s.money-=catalog[k].cost;s.items.push({id:s.nextId++,kind:k,x,y});
 if(k==='ticketGate')for(const p of s.passengers.people){
  if(p.ticket&&p.phase!=='exit'&&p.pos.y>y&&(p.kind==='departure'||p.kind==='transit'))p.gatePass=gatePassKey(p);
 }
 reconcile(s);return true;}
// A doorway replaces only user-built wall/sekat pieces; the original shell is preserved.
function doorPlan(s:State,x:number,y:number){if(s.money<catalog.doorway.cost||!Number.isInteger(x)||!Number.isInteger(y))return;const hits=s.items.filter(i=>!isFloor(i.kind)&&x<i.x+catalog[i.kind].w&&x+2>i.x&&y<i.y+catalog[i.kind].h&&y+1>i.y);if(hits.some(i=>!['wallH','partitionH','glassH'].includes(i.kind)))return;const items=s.items.filter(i=>!hits.includes(i));if(!valid({...s,items},'doorway',x,y))return;
 if(s.progress.architecture?.ticketBoundary){
  const draft=makeDraft(s);
  draft.items=[...items,{id:s.nextId,kind:'doorway',x,y}];
  if(validateDraft(s,draft).length)return;
 }
 return items;}
export function canPlaceDoor(s:State,x:number,y:number){return !!doorPlan(s,x,y);}
export function placeDoor(s:State,x:number,y:number){const items=doorPlan(s,x,y);if(!items)return false;s.items=items;s.items.push({id:s.nextId++,kind:'doorway',x,y});s.money-=catalog.doorway.cost;return true;}
export function move(s:State,id:number,x:number,y:number){const a=s.items.find(i=>i.id===id);if(!a||isWaitingSeat(a.kind)&&waitingSeatOccupied(a,s.passengers.people)||isStationService(a.kind)&&serviceOccupancy(s.passengers.people,id)>0||a.kind==='shopModule'||s.items.some(i=>i.parent===id)||!valid(s,a.kind,x,y,id))return false;a.x=x;a.y=y;return true;}
export function remove(s:State,id:number){const a=s.items.find(i=>i.id===id);if(!a||isWaitingSeat(a.kind)&&waitingSeatOccupied(a,s.passengers.people)||isStationService(a.kind)&&serviceOccupancy(s.passengers.people,id)>0||s.items.some(i=>i.parent===id))return false;if(s.progress.architecture&&!isFloor(a.kind)){const d=makeDraft(s);d.items=d.items.filter(i=>i.id!==id);const old=new Set(validateDraft(s,makeDraft(s)));if(validateDraft(s,d).some(e=>!old.has(e)))return false;}if(a.kind==='shopModule'){const sh=s.commerce.shops[a.parent??-1];if(!sh||shopUsed(s.commerce,sh)>sh.capacity-30||s.items.some(i=>i.parent===a.parent&&i.x>a.x))return false;sh.capacity-=30;}s.items=s.items.filter(i=>i.id!==id);if(s.staff.facilityFees)delete s.staff.facilityFees[id];if(s.staff.gardenCare)delete s.staff.gardenCare[id];reconcile(s);return true;}
export function extendShop(s:State,id:number){const a=s.items.find(i=>i.id===id),sh=s.commerce.shops[id];if(!a||!sh||!isShop(a.kind)||a.kind==='vendingDecor'||s.money<catalog.shopModule.cost)return false;const modules=s.items.filter(i=>i.parent===id);if(modules.length>=4)return false;const x=a.x+catalog[a.kind].w+modules.length,y=a.y;if(!valid(s,'shopModule',x,y))return false;s.money-=catalog.shopModule.cost;s.items.push({id:s.nextId++,kind:'shopModule',parent:id,x,y});sh.capacity+=30;return true;}
export function rotate(s:State,id:number){const a=s.items.find(i=>i.id===id);if(!a)return false;const pairs:Partial<Record<Kind,Kind>>={partitionH:'partitionV',partitionV:'partitionH',glassH:'glassV',glassV:'glassH',wallH:'wallV',wallV:'wallH'};const k=pairs[a.kind];if(!k||!valid(s,k,a.x,a.y,id))return false;a.kind=k;return true;}
export function buildArea(s:State,k:Kind,x1:number,y1:number,x2:number,y2:number){if(!isFloor(k)||![x1,y1,x2,y2].every(Number.isInteger))return false;const w=Math.abs(x2-x1)+1,h=Math.abs(y2-y1)+1;if(w*h>512)return false;const next=structuredClone(s);let n=0;for(let y=Math.min(y1,y2);y<=Math.max(y1,y2);y++)for(let x=Math.min(x1,x2);x<=Math.max(x1,x2);x++){if(next.items.some(i=>i.kind===k&&i.x===x&&i.y===y))continue;if(!build(next,k,x,y))return false;n++;}if(!n)return false;Object.assign(s,next);return true;}
// Reversible construction only, and only while the complete state is unchanged.
export type ConstructionUndo={before:State,after:string};
export function undoConstruction(s:State,u:ConstructionUndo|undefined){if(!u||JSON.stringify(s)!==u.after)return false;Object.assign(s,structuredClone(u.before));return true;}
export function advance(s:State,seconds:number,speed:number,onTick?:(s:State,staffPaths:ReadonlyMap<number,readonly Cell[]>)=>boolean|void,onVisual?:(event:BoardingEvent)=>void,onIncome?:IncomeListener){const target=s.minute+Math.max(0,seconds)*2*Math.max(0,speed);for(let now=Math.min(s.rail.lastTick,s.passengers.lastTick,s.commerce.lastTick,s.staff.lastTick,s.regional.lastTick)+1;now<=Math.floor(target);now++){const staffPaths=onTick?new Map<number,readonly Cell[]>():undefined;if(s.progress.book&&now%1440===0){beginTasks(s,now);startOccasion(s,now);}
 const performanceBefore=counters(s);s.minute=now;const before=s.money;const revenue=()=>s.rail.fees+(s.rail.traffic?.income??0)+s.passengers.ticketRevenue+s.staff.toiletRevenue+(s.staff.facilityRevenue??0)+s.commerce.ledger.reduce((n,r)=>n+r.sales,0);const rev=revenue();if(s.regional.lastTick<now)tickRegion(s,now);if(s.rail.lastTick<now){scheduleSupply(s,now);tickRail(s,now,onIncome);tickTraffic(s,now,onIncome);tickCargo(s);}if(s.staff.lastTick<now||s.commerce.lastTick<now){const navCache=new Map<string,ReturnType<typeof topology>&{path:(a:Cell,b:Cell)=>Cell[]|undefined}>();const makeNav=(role:string)=>{const cached=navCache.get(role);if(cached)return cached;const t=topology(s,role),nav={...t,path:(a:Cell,b:Cell)=>findPath(t,a,b)};navCache.set(role,nav);return nav;};const nav=makeNav("allStaff");if(s.staff.lastTick<now)tickStaff(s,now,nav,s.passengers.people,s.progress.architecture?makeNav:undefined);if(s.commerce.lastTick<now)tickCommerce(s,now,makeNav("porter"),staffPaths?(id,path)=>staffPaths.set(id,path):undefined);}if(s.passengers.lastTick<now)tickPassengers(s,now,onVisual,onIncome);const gross=revenue()-rev;recordCash(s,gross,now,gross);recordCash(s,s.money-before-gross,now);tickProgress(s,now);samplePerformance(s,now,performanceBefore);const metrics=campaignMetrics(s);syncCampaignProgress(s,metrics);checkLetters(s);const grant=awardStationGrants(s,metrics);if(grant)onIncome?.({kind:'grant',amount:grant});if(onTick&&staffPaths&&onTick(s,staffPaths)===false)return;}s.minute=target;}
export function clock(s:State){const m=Math.floor(s.minute)%1440;return {day:Math.floor(s.minute/1440)+1,time:`${String(Math.floor(m/60)).padStart(2,'0')}:${String(m%60).padStart(2,'0')}`};}

function migrateArrivalTimes(rail:Rail){for(const v of rail.services){if(v.timeMode==='arrival')continue;const offset=v.owner==='owned'&&rail.depot?30:18;v.minute=(v.minute+offset)%1440;v.timeMode='arrival';}}
export function migrate(raw:unknown):State|undefined {if(!raw||typeof raw!=="object")return;const s=raw as State;if(!Array.isArray(s.items)||!Number.isFinite(s.minute)||!Number.isFinite(s.money))return;const v=Number(s.version);if((v===6||v===7||v===8||v===9||v===10||v===11)&&s.rail&&s.passengers&&s.commerce&&s.staff&&s.regional){s.version=11;ensureWorkforce(s.staff);s.progress??=initialProgress(s.minute);s.progress.campaign??={completedStages:0};ensureDepot(s.rail);s.commerce.reportingSince??=Math.floor(s.minute);if(v<=8)migrateArrivalTimes(s.rail);reconcile(s);syncCampaignProgress(s);migrateRegional(s.regional,s.rail,s.minute,s.progress.level,s);syncCampaignProgress(s);return s;}if(v<1||v>5||!Number.isInteger(v)||v>=2&&!s.rail||v>=3&&!s.passengers||v>=4&&!s.commerce)return;const next:State={...s,version:11,rail:v===1?initialRail(s.minute):s.rail,passengers:v<3?initialPassengers(s.minute):s.passengers,commerce:v<4?initialCommerce(s.minute):s.commerce,staff:initialStaff(s.minute,s.items),regional:initialRegional(s.minute),progress:initialProgress(s.minute)};ensureDepot(next.rail);next.commerce.reportingSince??=Math.floor(next.minute);if(v>=2)migrateArrivalTimes(next.rail);reconcile(next);syncCampaignProgress(next);migrateRegional(next.regional,next.rail,next.minute,next.progress.level,next);syncCampaignProgress(next);return next;}
