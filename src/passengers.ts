import {connections} from './network.ts';
import {standby,ticketBoost} from './service-pressure.ts';
import {dropOff,walkFromKerb,type Kerb} from './kerb.ts';
import {review,type Feedback} from './reviews.ts';
import {introduce,recordRegular} from './regulars.ts';
import {feederRoute} from './feeder.ts';
import {seatCoach} from './coach-load.ts';
import {formParty,meetFriend,type Companion} from './companions.ts';
import {marketVisit} from './districts.ts';
import {familySlice,linkFamily,relative,canTicketPair,type Relative} from './family.ts';
import {occurrenceKey as tripKey,recordMiss,type MissCause} from './departure-report.ts';
import {machineTicketRate,ticketMachineApproach} from './ticket-machines.ts';
import {platformBoardApproach,platformNotices,type PlatformNotice} from './platform-information.ts';
import {gatePassKey,gateTile} from './ticket-gates.ts';
import {waitingSeatCells} from './waiting-seats.ts';
import type {IncomeListener} from './station-income.ts';
import {allowsPassengers,allowsCargo,servicePlatform} from './railway.ts';
import {cellKey,permits,zoneAccess,inZone,warehouseCells,customWarehouse} from './architecture.ts';
import {personalities,type Personality,type ExperienceEvent,type ReputationDay,isLocal,note,changeSatisfaction,recordExperience,pruneExperience,recentReputation,congestionDelay,availableClass,chooseAlternative,queueImprovement} from './passenger-life.ts';
import {doorTargets,boardingEvent,type BoardingEvent} from './living-motion.ts';
import {travellerLook} from './station-day.ts';
import {tickFacilityVisit,type Visit,type ServiceKind} from './station-services.ts';
import {departureTarget,spawnSlice} from './balancing.ts';
import {footprint,isFloor,isPassable,cells} from './catalog.ts';
import {inLand,sideDoor,type Progress} from './progression.ts';
import {productivity,work,staffedShop,presentWorker,presentWorkers,individualProductivity,type Staff} from './employees.ts';
import {demand,type Regional} from './regional.ts';
import {assortment,products,availableProduct,isOpen,sale,lostSale,queueProduction,cookingMinutes,serviceCell,type Commerce} from './commercial.ts';
import {platformStart,platformFits,plannedLane,capacity,length,classFare,routeDay,type TicketClass,type Rail,type Trip,type Service} from './railway.ts';
export type Cell={x:number,y:number};
export type Dir='north'|'south'|'east'|'west';
export type Phase='ticket'|'wait'|'platform'|'exit'|'shop'|'toilet'|'dining'|'facility';
export const appearances=["casual_man", "casual_woman", "commuter_man", "commuter_woman", "elder_man", "elder_woman", "office_man", "office_woman", "student_boy", "student_girl", "tourist_man", "tourist_woman", "traveler_man", "traveler_woman", "child_boy", "child_girl", "artist_man", "artist_woman", "backpacker_man", "backpacker_woman", "business_executive_man", "business_executive_woman", "parent_man", "parent_woman", "photographer_man", "photographer_woman", "teen_headphone_woman", "teen_hoodie_man", "university_man", "university_woman", "weekend_runner_man", "weekend_runner_woman", "winter_traveler_man", "winter_traveler_woman", "young_child_cap", "young_child_curly"] as const;
export type Passenger={vehicle?:Kerb;neighbour?:Cell,retried?:boolean,regular?:number,feeder?:'homes'|'junction',companion?:Companion,family?:Relative,sprintVia?:Cell,platformAdvice?:{serviceId:number;scheduled:number;platform:number;boardId:number},gatePass?:string,visit?:Visit,lockerId?:number,facilityDone?:Partial<Record<ServiceKind,boolean>>,ticketClass?:TicketClass,id:number,appearance:typeof appearances[number],kind:'departure'|'arrival'|'transit'|'visitor',personality:Personality,events?:ExperienceEvent[],lastRouteChoice?:number,lastQueueChoice?:number,queueSince?:number,localUntil?:number,experienceFlags?:Record<string,boolean>,ticketSource?:'counter'|'connection'|'machine',origin?:string,destination:string,serviceId:number,scheduled:number,phase:Phase,pos:Cell,prev:Cell,dir:Dir,path:Cell[],goal?:Cell,routeVersion:string,counter?:number,ticket:boolean,paid:number,serviceProgress:number,satisfaction:number,hunger:number,fatigue:number,budget:number,emotion:'waiting'|'ticket_need'|'boarding'|'alighting'|'angry'|'seat_need'|'delighted'|'hunger'|'thirst'|'sold_out',seated:boolean,walked:boolean,spawned:number,missAt?:number,missReason?:string,thirst?:number,shopId?:number,shopSince?:number,sku?:string,shopProgress?:number,shopCooldown?:number,toiletNeed?:number,toiletId?:number,toiletSince?:number,toiletProgress?:number,diningUntil?:number,diningSeat?:Cell,diningTableId?:number};
export type PassengerState={pickup?:{at:number;look:Passenger['appearance']};feedback?:Feedback[],familyHeld?:Record<string,number>,familiesBoarded?:number,familiesMissed?:number,reputationDays?:ReputationDay[],demandTargets?:Record<string,number>,blockedSpawns?:number,classTickets?:Record<string,number>,people:Passenger[],nextId:number,lastTick:number,boarded:number,alighted:number,missed:number,tickets:number,ticketRevenue:number,externalTickets:number,completed:number,satisfactionSum:number,byReason:Record<string,number>,tripBoarded:Record<string,number>,arrivalDone:Record<string,boolean>,history:{family?:Relative,id:number,destination:string,outcome:string,at:number,satisfaction:number}[]};
type Facility={id:number,kind:string,x:number,y:number};
export type PassengerWorld={name?:string,money:number,rail:Rail,items:Facility[],passengers:PassengerState,commerce?:Commerce,minute?:number,staff?:Staff,regional?:Regional,progress?:Progress};
export const entrance:Cell={x:40,y:8};
export const bridgeX=63;
export function initialPassengers(minute:number):PassengerState{return {people:[],nextId:1,lastTick:Math.floor(minute),boarded:0,alighted:0,missed:0,tickets:0,ticketRevenue:0,externalTickets:0,completed:0,satisfactionSum:0,byReason:{},tripBoarded:{},arrivalDone:{},history:[]};}
const key=(p:Cell)=>p.y*84+p.x;
const same=(a:Cell|undefined,b:Cell|undefined)=>!!a&&!!b&&a.x===b.x&&a.y===b.y;
const distance=(a:Cell,b:Cell)=>Math.abs(a.x-b.x)+Math.abs(a.y-b.y);
const steps=[{x:1,y:0},{x:-1,y:0},{x:0,y:1},{x:0,y:-1}];
export function topology(w:PassengerWorld,role="public"){
 const platforms=w.rail.lanes.filter(l=>l.platform);
 const max=Math.max(23,...platforms.map(l=>l.row-2));
 const primary=platforms.find(l=>l.id===1),start=primary?platformStart(primary):19;
 const apronStart=Math.min(19,start),apronEnd=Math.max(64,start+(primary?.platform??0)-1);
 const blocked=new Set<number>();
 for(const a of w.items){
  if(isPassable(a.kind))continue;
  for(const p of cells(a.kind,a.x,a.y))blocked.add(key(p));
 }
 const arch=w.progress?.architecture;
 const gate=role==='public'&&arch?.ticketBoundary?w.items.find(a=>a.kind==='ticketGate'):undefined;
 const relocated=customWarehouse(w.progress);
 if(relocated)for(const p of warehouseCells(w.progress,w.commerce?.capacity))blocked.add(key(p));
 return {
  version:JSON.stringify([w.items.filter(a=>!isFloor(a.kind)),w.rail.lanes,w.progress?.land,arch,role,relocated?w.commerce?.capacity:undefined]),
  walkable(p:Cell){
   if(p.x<0||p.x>=84||p.y<0||p.y>=38||blocked.has(key(p))||gate&&gateTile(gate,p))return false;
   if(arch){
    const z=arch.zones.find(z=>inZone(z,p.x,p.y));
    if(z&&!permits(zoneAccess(z.kind),role))return false;
    const override=arch.shell[cellKey(p.x,p.y)];
    if(override!==undefined)return override!=='wall'&&(override==='open'||permits(override,role));
   }
   if((p.x===18||p.x===65)&&p.y>=9&&p.y<21)return sideDoor(w.progress,p.x,p.y);
   if(w.progress?.land.length&&inLand(w.progress,p.x,p.y)&&(p.x<18||p.x>65||p.y<9))return true;
   if(p.y<8||p.y>max)return false;
   if(p.y<22){
    if(p.x<19||p.x>64)return false;
    return p.y>=10&&p.y<=19||p.x===40||p.x===41;
   }
   if(p.y<=23)return p.x>=apronStart&&p.x<=apronEnd;
   if(p.x===bridgeX)return true;
   const lane=platforms.find(l=>l.row-2===p.y);
   if(!lane)return false;
   const first=platformStart(lane);
   return p.x>=first&&p.x<=Math.max(bridgeX,first+lane.platform-1);
  },
 };
}
type Topology=ReturnType<typeof topology>&{checkGate?:(p:Passenger,next:Cell)=>boolean};
export function reachable(t:Topology,start:Cell){const seen=new Set<number>();if(!t.walkable(start))return seen;const queue=[start];seen.add(key(start));for(let i=0;i<queue.length;i++){const p=queue[i];for(const d of steps){const n={x:p.x+d.x,y:p.y+d.y};if(!t.walkable(n)||seen.has(key(n)))continue;seen.add(key(n));queue.push(n);}}return seen;}
const publicAccessCache=new WeakMap<PassengerWorld,{version:string;tiles:Set<number>}>();
function publicAccessFor(w:PassengerWorld,nav:Topology){
 const cached=publicAccessCache.get(w);
 if(cached?.version===nav.version)return cached.tiles;
 const tiles=reachable(nav,entrance);
 publicAccessCache.set(w,{version:nav.version,tiles});
 return tiles;
}
function legacyPath(t:Topology,start:Cell,end:Cell):Cell[]|undefined {if(same(start,end))return [];if(!t.walkable(end))return;const queue=[start],seen=new Set([key(start)]),prev=new Map<number,Cell>();for(let i=0;i<queue.length;i++){const p=queue[i];for(const d of steps){const n={x:p.x+d.x,y:p.y+d.y},k=key(n);if(seen.has(k)||!t.walkable(n))continue;seen.add(k);prev.set(k,p);if(same(n,end)){const result=[n];let cur=p;while(!same(cur,start)){result.push(cur);cur=prev.get(key(cur))!;}return result.reverse();}queue.push(n);}}}
// Integer grid BFS uses compact index buffers and preserves the original tie-break order.
const onGrid=(p:Cell)=>Number.isInteger(p.x)&&Number.isInteger(p.y)&&p.x>=0&&p.x<84&&p.y>=0&&p.y<38;
export function findPath(t:Topology,start:Cell,end:Cell):Cell[]|undefined {
 if(!onGrid(start)||!onGrid(end))return legacyPath(t,start,end);
 if(same(start,end))return [];if(!t.walkable(end))return;
 const origin=key(start),goal=key(end),prev=new Int16Array(84*38).fill(-1),queue=new Int16Array(84*38);let tail=1;queue[0]=origin;prev[origin]=origin;
 for(let i=0;i<tail;i++){const k=queue[i],x=k%84,y=Math.floor(k/84);for(const d of steps){const n={x:x+d.x,y:y+d.y};if(!onGrid(n))continue;const j=key(n);if(prev[j]!==-1||!t.walkable(n))continue;prev[j]=k;if(j===goal){const result:Cell[]=[];for(let q=goal;q!==origin;q=prev[q])result.push({x:q%84,y:Math.floor(q/84)});return result.reverse();}queue[tail++]=j;}}
}
function go(p:Passenger,g:Cell,t:Topology,now:number,occupancy:Map<number,number>){if(!same(p.goal,g)||p.routeVersion!==t.version||(!p.path.length&&!same(p.pos,g))){p.goal=g;p.path=findPath(t,p.pos,g)??[];p.routeVersion=t.version;}if(!p.path.length)return same(p.pos,g);
 if(p.appearance.startsWith('elder')&&p.phase!=='platform'&&(now+p.id)%6===0)return false;
 const n=p.path[0],count=occupancy.get(key(n))??0;if(congestionDelay(count,now,p.id)||t.checkGate&&!t.checkGate(p,n))return false;occupancy.set(key(p.pos),Math.max(0,(occupancy.get(key(p.pos))??1)-1));occupancy.set(key(n),count+1);p.dir=n.x>p.pos.x?'east':n.x<p.pos.x?'west':n.y>p.pos.y?'south':'north';p.pos=n;p.path.shift();p.walked=true;return same(p.pos,g);}
function takeWaitingSeat(p:Passenger,seats:readonly Cell[],now:number,until:number,t:Topology,occupancy:Map<number,number>,reserved:Set<number>){
 if(p.fatigue<25||!seats.length)return false;
 const local=isLocal(p);
 const candidates=seats.filter(g=>(g.y>=21)===(p.pos.y>=21)
  &&(p.fatigue>=45||same(p.pos,g)&&same(p.goal,g))
  &&!reserved.has(key(g))&&(occupancy.get(key(g))??0)<=Number(same(p.pos,g)))
  .sort((a,b)=>distance(p.pos,a)-distance(p.pos,b));
 for(const g of candidates){
  if(!t.walkable(g))continue;
  const route=findPath(t,p.pos,g);
  if(!route||until-now<=2*route.length+(local?3:25))continue;
  reserved.add(key(g));
  p.emotion='seat_need';
  if(go(p,g,t,now,occupancy)){
   p.seated=true;
   p.dir='south';
   p.fatigue=Math.max(0,p.fatigue-1.2);
   p.emotion='waiting';
   if(!p.experienceFlags?.seat){(p.experienceFlags??={}).seat=true;changeSatisfaction(p,now,'seat',3);}
  }
  return true;
 }
 return false;
}

function currentPlatformAdvice(p:Passenger){
 const guide=p.platformAdvice;
 return guide?.serviceId===p.serviceId&&guide.scheduled===p.scheduled?guide:undefined;
}

function followPlatformChange(w:PassengerWorld,p:Passenger,svc:Service|undefined,trip:Trip|undefined,now:number){
 const guide=currentPlatformAdvice(p);
 if(!guide||!svc||!trip?.lane)return;
 const platform=servicePlatform(w.rail,svc,trip.lane)?.id;
 if(platform===undefined||platform===guide.platform)return;
 guide.platform=platform;
 note(p,now,'platform_board_changed');
}

function consultPlatformBoard(p:Passenger,boards:readonly Facility[],notices:readonly PlatformNotice[],t:Topology,now:number,occupancy:Map<number,number>,usedKiosks:Set<number>){
 const lead=p.scheduled-now;
 if(!p.ticket||lead<=41||lead>75||currentPlatformAdvice(p)||p.pos.y>=20)return false;
 const row=notices.find(r=>r.serviceId===p.serviceId&&r.scheduled===p.scheduled);
 if(row?.platform===undefined)return false;
 const candidates=boards.flatMap(board=>{
  if(board.kind==='platformBoard'&&lead>65)return [];
  const front=platformBoardApproach(board);
  if(front.y>=20)return [];
  const path=findPath(t,p.pos,front);
  return path&&lead>41+path.length*2?[{board,front,steps:path.length+(usedKiosks.has(board.id)?3:0)}]:[];
 }).sort((a,b)=>a.steps-b.steps||a.board.id-b.board.id);
 const chosen=candidates[0];
 if(!chosen)return false;
 if(chosen.board.kind==='informationKiosk'&&(occupancy.get(key(chosen.front))??0)>Number(same(p.pos,chosen.front)))return true;
 if(go(p,chosen.front,t,now,occupancy)){
  const kiosk=chosen.board.kind==='informationKiosk';
  if(kiosk&&usedKiosks.has(chosen.board.id))return true;
  if(kiosk)usedKiosks.add(chosen.board.id);
  p.dir='north';
  p.platformAdvice={serviceId:p.serviceId,scheduled:p.scheduled,platform:row.platform,boardId:chosen.board.id};
  note(p,now,kiosk?'information_kiosk_used':'platform_board_read');
 }
 return true;
}

function routeThroughGate(p:Passenger,gate:Facility|undefined,t:Topology,now:number,occupancy:Map<number,number>,used:Set<number>){
 if(!gate)return false;
 if(!p.ticket){p.phase='ticket';p.emotion='ticket_need';return true;}
 if(p.gatePass===gatePassKey(p)){
  if(p.pos.y!==gate.y||p.pos.x<gate.x||p.pos.x>=gate.x+2)return false;
  go(p,{x:p.pos.x,y:gate.y+1},t,now,occupancy);
  return true;
 }
 // A connecting passenger can remain on the boarding side after buying a connection ticket.
 if(p.ticketSource==='connection'&&p.pos.y>gate.y){p.gatePass=gatePassKey(p);return false;}
 const lanes=[gate.x,gate.x+1].map(x=>{
  const scan={x,y:gate.y};
  const approach={x,y:gate.y+(p.pos.y>gate.y?1:-1)};
  const target=same(p.pos,scan)?scan:approach;
  const path=findPath(t,p.pos,target);
  return {scan,approach,path,score:(path?.length??Infinity)+(used.has(x)?6:0)};
 }).filter(lane=>lane.path&&t.walkable(lane.scan)).sort((a,b)=>a.score-b.score);
 const lane=lanes[0];
 if(!lane)return true;
 if(!same(p.pos,lane.scan)&&!same(p.pos,lane.approach)){go(p,lane.approach,t,now,occupancy);return true;}
 if(used.has(lane.scan.x)||(occupancy.get(key(lane.scan))??0)>Number(same(p.pos,lane.scan)))return true;
 if(go(p,lane.scan,t,now,occupancy)){
  used.add(lane.scan.x);
  p.gatePass=gatePassKey(p);
  note(p,now,'ticket_gate_checked');
 }
 return true;
}

function make(ps:PassengerState,v:Service,scheduled:number,now:number,kind:Passenger['kind'],pos:Cell):Passenger {const id=ps.nextId++;const personality=personalities[id%personalities.length];return {id,appearance:travellerLook(id,scheduled,appearances[id%appearances.length]),kind,personality,origin:v.from,destination:v.to,serviceId:v.id,scheduled,phase:kind==='arrival'?'wait':'ticket',...(kind==='arrival'?{localUntil:now+55}:{}),events:[{at:now,reason:kind==='arrival'?'alighted':'entered'}],pos:{...pos},prev:{...pos},dir:'south',path:[],routeVersion:'',ticket:kind==='arrival',paid:0,serviceProgress:0,satisfaction:85,hunger:20+id%60,fatigue:20+id%65,thirst:25+(id*7)%65,budget:100+Math.max(0,v.fare)+(kind==='visitor'?id%5*10:0),emotion:kind==='arrival'?'alighting':'ticket_need',seated:false,walked:false,spawned:now};}
// Routes share a door layout. Check mutable consists and platform changes
// without retaining discarded saves or creating a mock trip per traveller.
const layouts=new WeakMap<Service,{key:string;doors:Cell[]}>();
function platform(w:PassengerWorld,t:Pick<Trip,'lane'|'service'>,p:Passenger,nav=topology(w)):Cell|undefined {
 const l=servicePlatform(w.rail,t.service,t.lane);
 if(!l||!platformFits(l,t.service.cars))return;
 const span=Math.max(2,Math.min(length(t.service.cars)-10,l.platform-2));
 const left=42-Math.floor(span/2);
 const cell=(index:number)=>({x:left+index,y:l.row-2});
 if(p.companion){
  const index=Math.min(p.id,p.companion.friend)%(span-1);
  const target=cell(index+Number(p.id>p.companion.friend));
  if(nav.walkable(target))return target;
 }
 if(p.family){
  const child=p.family.role==='child';
  const parent=child?p.family.other:p.id;
  for(let n=0;n<span-1;n++){
   const index=(parent+n)%(span-1);
   if(nav.walkable(cell(index))&&nav.walkable(cell(index+1)))return cell(index+Number(child));
  }
 }
 // In larger stations spread solo travellers along either side of a
 // door, leaving the centre clear for alighting. Keep families together.
 if(w.progress?.book&&(w.progress.level??1)>=2){
  const key=[l.row,platformStart(l),l.platform,t.service.direction,t.service.pass,...t.service.cars].join('/');
  let layout=layouts.get(t.service);
  if(layout?.key!==key){
   const doors=doorTargets({...t,phase:'stopped',id:0,scheduled:p.scheduled,since:0},l)
    .filter(d=>d.x>=platformStart(l)&&d.x<platformStart(l)+l.platform);
   layouts.set(t.service,layout={key,doors});
  }
  const {doors}=layout;
  if(doors.length){
   const j=Math.floor(p.id/doors.length),d=doors[p.id%doors.length];
   const x=Math.round(d.x)+(j%2?1:-1)*(1+Math.floor(j/2)%2);
   const g={x,y:l.row-2};
   if(x>=platformStart(l)&&x<platformStart(l)+l.platform&&nav.walkable(g))return g;
  }
 }
 for(let n=0;n<span;n++){
  const g=cell((p.id+n)%span);
  if(nav.walkable(g))return g;
 }
}
function queueSpots(a:Facility,t:Topology){const front=a.kind==='ticketMachine'?ticketMachineApproach(a):{x:a.x+1,y:a.y+2};if(a.kind==='ticketMachine'&&!t.walkable(front))return [];const spots:Cell[]=[];for(let dy=0;dy<8;dy++)for(const dx of [0,-1,1,-2,2,-3,3,-4,4]){const p={x:front.x+dx,y:front.y+dy};if(p.y<=19&&t.walkable(p))spots.push(p);}return spots;}
function finish(w:PassengerWorld,p:Passenger,now:number,outcome:string){
 recordRegular(w,p,outcome,now);
 const ps=w.passengers,e=w.progress?.book?.community?.event;
 if(e?.won&&now<e.until&&outcome!=='missed')changeSatisfaction(p,now,'community',4);
 if(outcome==='arrived'&&same(p.pos,entrance)&&now-(ps.pickup?.at??-100)>10)
  ps.pickup={at:now,look:p.appearance};
 review(ps,p,now,outcome);
 recordExperience(ps,p,now);ps.completed++;ps.satisfactionSum+=p.satisfaction;ps.history.unshift({id:p.id,...(p.family?{family:p.family}:{}),destination:p.destination,outcome,at:now,satisfaction:p.satisfaction});ps.history=ps.history.slice(0,60);ps.people=ps.people.filter(a=>a.id!==p.id);}
function miss(ps:PassengerState,p:Passenger,reason:string,now:number){if(p.missReason)return;if(p.family?.role==='parent')ps.familiesMissed=(ps.familiesMissed??0)+1;p.missReason=reason;p.missAt=now;p.phase='exit';p.toiletId=undefined;p.visit=undefined;p.lockerId=undefined;p.emotion='angry';changeSatisfaction(p,now,reason,Math.min(-30,15-p.satisfaction));p.seated=false;ps.missed++;ps.byReason[reason]=(ps.byReason[reason]??0)+1;}
function shopChoices(w:PassengerWorld,p:Passenger,t:Topology,now:number){if(!w.commerce)return [];return Object.values(w.commerce.shops).flatMap(sh=>{const a=w.items.find(a=>a.id===sh.id);if(!a||!staffedShop(w,sh.id,now)||!isOpen(sh,now)||!assortment[sh.kind].some(sku=>availableProduct(sh,sku)&&sh.prices[sku]<=p.budget))return [];const g=serviceCell(a,t);if(!g)return [];const path=findPath(t,p.pos,g);if(!path)return [];const q=w.passengers.people.filter(x=>x.phase==='shop'&&x.shopId===sh.id&&x.id!==p.id).length;const cashiers=sh.kind==='vendingDecor'||!w.staff?1:presentWorkers(w,'cashier',now,sh.id).reduce((n,e)=>n+individualProductivity(e),0);const wait=q/Math.max(.35,cashiers);return assortment[sh.kind].filter(sku=>availableProduct(sh,sku)&&sh.prices[sku]<=p.budget).map(sku=>{const prod=products[sku],need=prod.need==='hunger'?p.hunger:prod.need==='thirst'?(p.thirst??40):prod.need==='leisure'?(isLocal(p)?90:p.personality==='impulsive'||p.personality==='explorer'?78:p.id%4===0?58:0):0;return {sh,sku,g,walk:path.length,q,score:need-path.length*(p.personality==='practical'?1:.35)-wait*(p.personality==='impatient'?14:8)-sh.prices[sku]*(p.personality==='thrifty'?1.1:p.personality==='premium'?.25:.55)};});}).filter(x=>x.score>35).sort((a,b)=>b.score-a.score);}
function shopping(w:PassengerWorld,p:Passenger,t:Topology,now:number,occupancy:Map<number,number>,svc:Service|undefined,trip:Trip|undefined,served:Set<string>,shopQueues:Map<number,number[]>,onIncome?:IncomeListener,boardingNav=t){if(!w.commerce||w.minute===undefined)return false;const world={money:w.money,minute:w.minute,items:w.items,commerce:w.commerce,staff:w.staff};const visitor=isLocal(p);const lead=visitor?(p.localUntil??p.spawned+180)-now:p.scheduled-now;
 const safe=(g:Cell,walk:number,q:number)=>{if(visitor)return lead>walk+q*5+5;if(trip&&trip.phase!=='waiting')return false;const lane=w.rail.lanes.find(l=>l.id===plannedLane(w.rail,svc,trip));const dest=lane&&svc?platform(w,{lane:lane.id,service:svc},p,boardingNav):undefined;const onward=dest?findPath(boardingNav,g,dest):undefined;return !!onward&&lead>walk*2+onward.length*2+q*6+16;};
 if(p.phase!=='shop'){if(p.phase!=='wait'||now<(p.shopCooldown??0))return false;const pick=shopChoices(w,p,t,now).find(x=>safe(x.g,x.walk+(cookingMinutes[x.sku]??0),x.q));if(!pick)return false;p.phase='shop';p.shopId=pick.sh.id;p.sku=pick.sku;p.shopProgress=0;p.shopSince=now;const roster=shopQueues.get(pick.sh.id)??[];roster.push(p.id);shopQueues.set(pick.sh.id,roster);note(p,now,'shop_selected');}
 const sh=w.commerce.shops[p.shopId??-1],a=w.items.find(a=>a.id===p.shopId),sku=p.sku??'',g=a&&serviceCell(a,t),q=shopQueues.get(p.shopId??-1)??[],idx=q.indexOf(p.id);const path=g&&findPath(t,p.pos,g);const cashiers=sh&&w.staff?presentWorkers(w,'cashier',now,sh.id):[];const slots=sh?.kind==='vendingDecor'||!w.staff?1:cashiers.length;
 const leave=()=>{p.phase=visitor?'exit':'wait';p.shopId=undefined;p.sku=undefined;p.shopProgress=0;p.shopCooldown=now+45;};
 if(!sh||!g||!path||!staffedShop(w,sh.id,now)||!isOpen(sh,now)||!safe(g,path.length,Math.max(0,Math.floor(idx/Math.max(1,slots))))){note(p,now,'shop_unavailable');leave();return visitor;}
 if(!availableProduct(sh,sku)){lostSale(world,sh.id,now);p.emotion='sold_out';changeSatisfaction(p,now,'sold_out',-4);leave();return true;}
 p.emotion=products[sku].need==='thirst'?'thirst':products[sku].need==='hunger'?'hunger':'waiting';const spots=[g,...queueSpots(a!,t).filter(x=>!same(x,g))];const target=spots[Math.min(Math.max(0,idx),spots.length-1)]??g;const cashier=cashiers[idx];const serviceKey=`${sh.id}:${cashier?.id??0}`;if(go(p,target,t,now,occupancy)&&idx>=0&&idx<slots&&idx<spots.length&&!served.has(serviceKey)){served.add(serviceKey);if(!sh.stock[sku]&&products[sku]?.recipe){if(sh.mode==='order'&&!(sh.production??[]).some(j=>j.sku===sku))queueProduction(world,sh.id,sku,1);return true;}p.shopProgress=(p.shopProgress??0)+(sh.kind==='vendingDecor'?2:(cashier?individualProductivity(cashier):1)*(w.progress?.research.includes('retail')?1.25:1));if(p.shopProgress>=4){const paid=sale(world,sh.id,sku,p.budget,now,cashier?.id,onIncome);w.money=world.money;if(paid){p.budget-=paid;const prod=products[sku];if(prod.need==='hunger')p.hunger=Math.max(0,p.hunger-prod.relief);if(prod.need==='thirst')p.thirst=Math.max(0,(p.thirst??40)-prod.relief);changeSatisfaction(p,now,'purchase',4);p.emotion='delighted';}else{lostSale(world,sh.id,now);p.emotion='sold_out';}leave();if(paid&&(sh.kind==='restaurant'||sh.kind==='cafe')&&products[sku].need==='hunger'){const table=w.items.filter(a=>a.kind==='diningTable').flatMap(a=>[0,1].map(i=>({a,g:{x:Math.floor(a.x)+i,y:Math.ceil(a.y+1)}}))).filter(o=>t.walkable(o.g)&&distance(o.a,a!)<=10&&!w.passengers.people.some(q=>q.id!==p.id&&q.phase==='dining'&&same(q.diningSeat,o.g))).map(o=>({...o,walk:findPath(t,p.pos,o.g)})).filter(o=>o.walk!==undefined&&safe(o.g,o.walk.length+8,0)).sort((a,b)=>a.walk!.length-b.walk!.length)[0];if(table){p.phase='dining';p.diningTableId=table.a.id;p.diningSeat=table.g;p.diningUntil=now+Math.min(20,table.walk!.length+8);}}}}return true;}
export function issueTicket(w:PassengerWorld,p:Passenger,svc:Service,now:number,source:NonNullable<Passenger['ticketSource']>){if(p.ticket||!allowsPassengers(svc))return false;const ps=w.passengers,k=tripKey(svc.id,p.scheduled);if(svc.owner==='external'&&ps.people.filter(q=>q.id!==p.id&&q.ticket&&q.phase!=='exit'&&!isLocal(q)&&q.serviceId===svc.id&&q.scheduled===p.scheduled).length+(ps.tripBoarded[k]??0)>=capacity(svc.cars))return false;if(svc.owner==='owned'){const cls=availableClass(ps,p,svc,p.scheduled);if(!cls)return false;p.ticketClass=cls;const reserved=ps.classTickets??={};reserved[k+':'+cls]=(reserved[k+':'+cls]??0)+1;}const fare=svc.owner==='owned'?classFare(svc,p.ticketClass??'economy'):Math.max(0,svc.fare);if(fare>p.budget)return false;p.ticket=true;p.ticketSource=source;p.phase='wait';p.emotion='waiting';p.counter=undefined;ps.tickets++;p.paid=fare;p.budget-=fare;const r=routeDay(w.rail,svc,now);r.tickets++;if(svc.owner==='owned'){r.revenue+=fare;w.money+=fare;ps.ticketRevenue+=fare;}else ps.externalTickets++;note(p,now,source==='connection'?'connection_ticket':source==='machine'?'ticket_machine_purchased':'ticket_purchased');return true;}
export function tickPassengers(w:PassengerWorld,minute:number,onVisual?:(event:BoardingEvent)=>void,onIncome?:IncomeListener){const ps=w.passengers;for(let now=ps.lastTick+1;now<=Math.floor(minute);now++){ps.lastTick=now;if(!ps.reputationDays){ps.reputationDays=[];for(const h of ps.history.filter(h=>Math.floor(h.at/1440)>=Math.floor(now/1440)-6)){const day=Math.floor(h.at/1440);let r=ps.reputationDays.find(r=>r.day===day);if(!r){r={day,count:0,sum:0};ps.reputationDays.push(r);}r.count++;r.sum+=h.satisfaction;}ps.reputationDays.sort((a,b)=>a.day-b.day);}if(now%1440===0)pruneExperience(ps,now);const publicNav=topology(w);
 const ticketGate=w.items.find(a=>a.kind==='ticketGate');
 const boundary=w.progress?.architecture?.ticketBoundary?ticketGate:undefined;
 const usedGateLanes=new Set<number>();
 let publicAccess:Set<number>|undefined;
 const isPublic=(p:Cell)=>(publicAccess??=publicAccessFor(w,publicNav)).has(key(p));
 const boardingNav=boundary?topology(w,'passenger'):publicNav;
 const passengerNav:Topology=boundary?{...boardingNav,checkGate(p,next){
  if(!gateTile(boundary,next)||gateTile(boundary,p.pos))return true;
  const entering=isPublic(p.pos);
  if(entering&&(!p.ticket||isLocal(p)))return false;
  if(usedGateLanes.has(next.x))return false;
  usedGateLanes.add(next.x);
  if(entering){
   p.gatePass=gatePassKey(p);
   note(p,now,'ticket_gate_checked');
  }else p.gatePass=undefined;
  return true;
 }}:publicNav;
 function activeNav(p:Passenger){
  if(!boundary||p.kind==='visitor')return publicNav;
  if(p.ticket&&!isLocal(p)&&p.phase!=='exit')return passengerNav;
  return isPublic(p.pos)?publicNav:passengerNav;
 }
 const counters=w.items.filter(a=>a.kind==='ticketMachine'||a.kind==='ticket'&&productivity(w,'ticket',now,a.id)>0);
 const occupancy=new Map<number,number>(),served=new Set<string>();const informationBoards=w.items.filter(a=>a.kind==='platformBoard'||a.kind==='informationKiosk'),usedKiosks=new Set<number>(),notices=informationBoards.length?platformNotices(w.rail,now):[];const waitingSeats=w.items.flatMap(waitingSeatCells),reservedWaitingSeats=new Set<number>();
 // Demand is spread before each scheduled arrival, including across midnight.
 for(const v of w.rail.services){if(!v.enabled||v.pass||!allowsPassengers(v))continue;for(const day of [Math.floor(now/1440),Math.floor(now/1440)+1]){const scheduled=day*1440+v.minute,lead=scheduled-now;if(!v.days.includes(day%7)||lead<24||lead>84||lead%3!==0)continue;const targets=ps.demandTargets??={};const k=tripKey(v.id,scheduled);const job=w.rail.traffic?.job;
 const bonus=job?.status==='accepted'&&job.kind==='rush'&&job.at===scheduled&&job.service===v.id?4:0;
 const target=targets[k]??=(departureTarget(v,w.rail.services,day,w.minute===undefined?1:demand({...w,minute:scheduled},v.to))+bonus);
 const base=spawnSlice(target,lead);
 const batch=(w.progress?.level??1)>=2?familySlice(target,lead):{count:base,pair:false};
 // A timetable can be activated part way through the arrival window.
 // Only release people actually held on a previous tick, including after reload.
 const held=ps.familyHeld?.[k]??0;
 if(batch.count<base){
  (ps.familyHeld??={})[k]=base;
  continue;
 }
 const count=base+held;
 if(held)delete ps.familyHeld![k];
 const start=ps.people.length;
 for(let i=0;i<count;i++){
  if(ps.people.length<180)ps.people.push(make(ps,v,scheduled,now,'departure',entrance));
  else ps.blockedSpawns=(ps.blockedSpawns??0)+1;
 }
 if(lead===60){
  const plan=w.progress?.book?.city?.districts;
  const route=feederRoute(plan,scheduled);
  if(plan&&route){
   const today=Math.floor(now/1440)+1;
   if(plan.riders?.day!==today)plan.riders={day:today,homes:0,junction:0};
   for(let i=0;i<plan.levels[route]+Number(!!w.progress?.book?.city?.identities?.includes('hub'))&&ps.people.length<180;i++){
    const rider=make(ps,v,scheduled,now,'departure',entrance);
    rider.feeder=route;
    ps.people.push(rider);
    plan.riders[route]++;
   }
  }
 }
 if(batch.pair&&ps.people.length>=start+2)linkFamily(ps.people[start],ps.people[start+1]);
 if((w.progress?.level??1)>=2&&ps.people.length>start){
  for(let i=start;i<ps.people.length;i++)formParty(ps,ps.people[i]);
  introduce(w,start);
  if(w.progress?.book&&!w.progress.land.includes(5)&&!w.progress.land.includes(4))
   for(let i=start;i<ps.people.length;i++)dropOff(ps.people[i],lead);
 }
 }}
 for(const trip of w.rail.trips){const k=tripKey(trip.service.id,trip.scheduled);if(trip.phase!=='stopped'||trip.service.pass||!allowsPassengers(trip.service)||ps.arrivalDone[k])continue;ps.arrivalDone[k]=true;const count=Math.min(8,Math.ceil(capacity(trip.service.cars)/20));for(let i=0;i<count&&ps.people.length<180;i++){const p=make(ps,trip.service,trip.scheduled,now,'arrival',entrance),pos=platform(w,trip,p,boardingNav);if(!pos)continue;p.pos=pos;p.prev={...pos};p.destination=w.name??'Station';ps.alighted++;const transfer=w.rail.services.filter(v=>v.enabled&&!v.pass&&allowsPassengers(v)&&v.id!==trip.service.id&&v.to!==trip.service.from).flatMap(v=>[Math.floor(now/1440),Math.floor(now/1440)+1].filter(d=>v.days.includes(d%7)).map(d=>({v,at:d*1440+v.minute}))).filter(o=>connections(w.regional?.cities,o.v.to,o.at-now)).sort((a,b)=>a.at-b.at)[0];if(i===0&&transfer){const q=make(ps,transfer.v,transfer.at,now,'transit',pos);q.origin=trip.service.from;if(Math.floor(q.id/2)%2===0)issueTicket(w,q,transfer.v,now,'connection');ps.people.push(q);const lane=w.rail.lanes.find(l=>l.id===trip.lane);if(onVisual&&lane){const e=boardingEvent('alight',q,trip,lane,now,pos);if(e)onVisual(e);}}else{ps.people.push(p);const lane=w.rail.lanes.find(l=>l.id===trip.lane);if(onVisual&&lane){const e=boardingEvent('alight',p,trip,lane,now,pos);if(e)onVisual(e);}}}}
 if(w.commerce&&(now%40===0||marketVisit(w.progress?.book?.city?.districts,now))&&now%1440>=480&&now%1440<1200&&ps.people.length<180&&Object.values(w.commerce.shops).some(sh=>isOpen(sh,now)&&assortment[sh.kind].some(sku=>availableProduct(sh,sku)))){const v=w.rail.services[0]??{id:-1,to:w.name??'Station',fare:0} as Service;const p=make(ps,v,now+180,now,'visitor',entrance);p.phase='wait';p.destination=w.name??'Station';p.ticket=false;p.hunger=75;p.thirst=80;ps.people.push(p);}
 // Neighbours come to meet the last buses. They take real seats but do
 // not count as rail demand, reputation or journeys completed.
 if(w.progress?.book&&w.rail.completed&&[298,1205,1240,1275,1310].includes(now%1440)&&ps.people.length<175){
  const seats=w.items.filter(i=>i.kind==='bench'||i.kind==='premiumBench'||i.kind==='waitingSeatRow')
   .flatMap(i=>[0,1].map(n=>({x:Math.floor(i.x)+n,y:Math.ceil(i.y+1)})))
   .filter(g=>g.y<20&&!ps.people.some(p=>same(p.neighbour,g)||same(p.pos,g))&&findPath(publicNav,entrance,g));
  const v=w.rail.services[0];
  if(v&&seats.length){
   const p=make(ps,v,now+38,now,'visitor',entrance);
   p.neighbour=seats[ps.nextId%seats.length];p.phase='wait';p.localUntil=now+38;
   p.serviceId=-1;p.destination=w.name??'Station';p.emotion='waiting';ps.people.push(p);
  }
 }
 const previousPhases=new Map(ps.people.map(p=>[p.id,p.phase]));for(const p of ps.people){p.prev={...p.pos};p.walked=false;delete p.sprintVia;p.seated=false;occupancy.set(key(p.pos),(occupancy.get(key(p.pos))??0)+1);}
 // The public floor is immutable during one tick. All customers at a
 // counter can share its walkable waiting squares until the next tick.
 const cachedSpots=new Map<number,Cell[]>();
 const spotsFor=(a:Facility)=>{
  let spots=cachedSpots.get(a.id);
  if(!spots){spots=queueSpots(a,publicNav);cachedSpots.set(a.id,spots);}
  return spots;
 };
 // Re-evaluate only periodically, retain an active service, and join the tail on switching.
 for(const p of ps.people.filter(p=>p.phase==='ticket')){
 const partner=relative(p,ps);
 if(p.family?.soldOut)continue;
 if(partner&&p.family?.role==='child'){
  p.counter=partner.counter;p.queueSince=partner.queueSince;
  continue;
 }
 if(!partner&&!p.companion&&p.regular===undefined&&!w.rail.trips.some(t=>t.service.id===p.serviceId&&t.scheduled===p.scheduled&&t.phase==='leaving')&&now<p.scheduled+180)chooseAlternative(w,p,now);const current=counters.find(a=>a.id===p.counter&&spotsFor(a).length);if(current&&(p.serviceProgress>0||now-(p.lastQueueChoice??-1000)<12))continue;const candidates=counters.flatMap(a=>{const g=spotsFor(a)[0],path=g&&findPath(activeNav(p),p.pos,g);if(!path)return [];const rate=a.kind==='ticketMachine'?machineTicketRate:productivity(w,'ticket',now,a.id);const q=ps.people.filter(q=>q.id!==p.id&&q.phase==='ticket'&&q.counter===a.id&&(!current||current.id!==a.id||(q.queueSince??q.spawned)<(p.queueSince??p.spawned)||(q.queueSince??q.spawned)===(p.queueSince??p.spawned)&&q.id<p.id)).length;return [{a,score:path.length+q*3/Math.max(.35,rate*ticketBoost(w,now,q,a.kind==='ticketMachine'))+(a.kind==='ticket'&&w.staff&&!presentWorker(w,'ticket',now,a.id)?8:0)}];}).sort((a,b)=>a.score-b.score||a.a.id-b.a.id);p.lastQueueChoice=now;const best=candidates[0],old=candidates.find(c=>c.a.id===p.counter);if(current&&old&&(!best||!queueImprovement(old.score,best.score)))continue;if(p.counter!==best?.a.id){if(p.counter!==undefined&&best)note(p,now,'queue_changed');p.counter=best?.a.id;p.queueSince=now;p.serviceProgress=0;}}
 const shopQueues=new Map<number,number[]>();for(const p of ps.people.filter(p=>p.phase==='shop').sort((a,b)=>(a.shopSince??a.spawned)-(b.shopSince??b.spawned)||a.id-b.id)){if(p.shopId===undefined)continue;const q=shopQueues.get(p.shopId)??[];q.push(p.id);shopQueues.set(p.shopId,q);}
 const queues=new Map(counters.map(a=>[a.id,ps.people.filter(p=>p.phase==='ticket'&&p.counter===a.id).sort((a,b)=>(a.queueSince??a.spawned)-(b.queueSince??b.spawned)||a.id-b.id)]));
 const readyToBoard=new Map<number,Cell>();
 for(const p of [...ps.people]){
 if(walkFromKerb(p,now))continue;
 const partner=relative(p,ps);
 if(p.companion)meetFriend(p,ps);
 const t=activeNav(p);const v=w.rail.services.find(a=>a.id===p.serviceId);const trip=w.rail.trips.find(a=>a.service.id===p.serviceId&&a.scheduled===p.scheduled);const svc=trip?.service??v;const k=tripKey(p.serviceId,p.scheduled);if(!isLocal(p)&&p.phase!=='exit'&&(trip?.phase==='leaving'||(!trip&&now>=p.scheduled+180)||!svc)){
  const full=!!svc&&(ps.tripBoarded[k]??0)>=capacity(svc.cars);
  const counter=counters.find(a=>a.id===p.counter);
  let cause:MissCause;
  if(trip?.phase!=='leaving')cause='cancelled';
  else if(full||p.family?.soldOut)cause='capacity';
  else if(!p.ticket){
   const open=counter&&(counter.kind==='ticketMachine'||!w.staff||presentWorker(w,'ticket',now,counter.id));
   cause=open?((queues.get(counter.id)?.length??0)>1?'ticket_queue':'ticket_pending'):'ticket_unavailable';
  }
  else {
   const target=platform(w,trip,p,t);
   cause=target&&findPath(t,p.pos,target)?'boarding_time':'platform_access';
  }
  recordMiss(w.rail,trip,svc??{id:p.serviceId,name:p.destination,to:p.destination},p.scheduled,now,cause,!p.ticket?counter?.id:undefined);
  miss(ps,p,cause,now);
  if(standby(w,p,now))continue;
 }
 if(isLocal(p)&&p.localUntil!==undefined&&now>=p.localUntil){p.phase='exit';p.visit=undefined;p.shopId=undefined;p.toiletId=undefined;p.diningSeat=undefined;}
 if(p.neighbour){
  if(p.phase==='exit'){
   if(go(p,entrance,t,now,occupancy)||now-p.spawned>=90)ps.people=ps.people.filter(q=>q!==p);
  }else if((occupancy.get(key(p.neighbour))??0)>Number(same(p.pos,p.neighbour))||!t.walkable(p.neighbour)){
   p.phase='exit';
  }else if(go(p,p.neighbour,t,now,occupancy)){p.seated=true;p.dir='south';}
  continue;
 }
 if(p.phase==='exit'){if((go(p,entrance,t,now,occupancy)&&(p.missAt===undefined||now-p.missAt>=4))||(p.missAt!==undefined&&now-p.missAt>=120)||((p.kind==='arrival'||p.kind==='visitor')&&now-p.spawned>=180)){if(p.missReason)finish(w,p,now,'missed');else{finish(w,p,now,p.kind==='visitor'?'visited':'arrived');}}continue;}
 if(!isLocal(p)&&trip&&trip.phase==='stopped'&&trip.since-p.scheduled>28&&!p.experienceFlags?.delay){(p.experienceFlags??={}).delay=true;changeSatisfaction(p,now,'delay',-10);}if(w.progress?.weather==='rain'&&p.phase==='platform'&&now%10===0)changeSatisfaction(p,now,'rain_wait',-1);if(p.phase==='ticket'&&now-p.spawned>30&&now%15===p.id%15)changeSatisfaction(p,now,'long_queue',-2);p.hunger=Math.min(100,p.hunger+((now%1440>=660&&now%1440<840||now%1440>=1080&&now%1440<1200)?.18:.12));p.thirst=Math.min(100,(p.thirst??40)+(w.progress?.weather==='rain'?.12:.16));p.fatigue=Math.min(100,p.fatigue+.08);
 if(p.family?.soldOut){go(p,entrance,t,now,occupancy);continue;}
 if(p.phase==='ticket'){const a=counters.find(a=>a.id===p.counter),q=queues.get(p.counter??-1)??[],idx=q.indexOf(p);if(!a||idx<0){p.emotion='ticket_need';go(p,{x:38+p.id%5,y:13+p.id%3},t,now,occupancy);continue;}const spots=spotsFor(a),g=spots[Math.min(idx,spots.length-1)];if(!g)continue;const at=go(p,g,t,now,occupancy);
 const machine=a.kind==='ticketMachine';
 if(idx===0&&at&&(machine||!w.staff||presentWorker(w,'ticket',now,a.id))){
  p.serviceProgress+=(machine?machineTicketRate:productivity(w,'ticket',now,a.id)*(w.progress?.research.includes('ticket')?1.25:1))*ticketBoost(w,now,q.length,machine);
  if(p.serviceProgress>=(partner?6:3)){
   if(partner&&svc){
    if(distance(p.pos,partner.pos)>2)continue;
    if(!canTicketPair(ps,p,partner,svc)){
     for(const rider of [p,partner]){
      rider.family!.soldOut=true;
      rider.counter=undefined;
      rider.emotion='sold_out';
     }
     continue;
    }
    const source=machine?'machine':'counter';
    issueTicket(w,p,svc,now,source);
    issueTicket(w,partner,svc,now,source);
    if(!machine)work(w,'ticket',now,a.id);
    continue;
   }
   if(!svc||!issueTicket(w,p,svc,now,machine?'machine':'counter')){miss(ps,p,'capacity',now);continue;}
   if(machine)p.emotion='delighted';
   else work(w,'ticket',now,a.id);
  }
 }
 continue;}
 if(partner&&p.ticket){
  // A party waits in one place until both tickets are ready. Each rider
  // still walks through a real gate lane and occupies a separate cell.
  if(!partner.ticket)continue;
  if((!trip||trip.phase==='waiting')&&p.scheduled-now>(plannedLane(w.rail,svc,trip)>1?75:40)){
   const child=p.family?.role==='child';
   const parent=child?partner:p;
   const seats=w.items.filter(i=>i.kind==='bench'||i.kind==='premiumBench'||i.kind==='waitingSeatRow')
    .map(i=>({x:Math.floor(i.x),y:Math.ceil(i.y+1)}))
    .filter(a=>[a,{x:a.x+1,y:a.y}].every(g=>t.walkable(g)&&
     (occupancy.get(key(g))??0)<=Number(same(p.pos,g))+Number(same(partner.pos,g))))
    .sort((a,b)=>distance(a,parent.pos)-distance(b,parent.pos));
   const place=seats.find(a=>distance(a,parent.pos)<12&&findPath(t,parent.pos,a));
   const seat=place?{x:place.x+Number(child),y:place.y}:undefined;
   const target=seat??{x:40+Number(child),y:17};
   if(go(p,target,t,now,occupancy)&&seat){
    p.seated=true;p.dir='south';p.fatigue=Math.max(0,p.fatigue-1);
    if(!p.experienceFlags?.seat){(p.experienceFlags??={}).seat=true;changeSatisfaction(p,now,'seat',3);}
   }
   continue;
  }
 }
 if(!partner){
 if(p.lockerId!==undefined&&(p.scheduled-now<=45||!!trip&&trip.phase!=='waiting')&&p.phase!=='facility'){p.phase='wait';p.shopId=undefined;p.sku=undefined;p.shopProgress=0;p.diningTableId=undefined;p.diningSeat=undefined;p.toiletId=undefined;p.toiletProgress=0;}
 if(svc&&p.experienceFlags?.preferEarly&&p.ticket&&p.phase==='wait'&&p.lockerId===undefined){
  const g=platform(w,{lane:plannedLane(w.rail,svc,trip),service:svc},p,boardingNav);
  if(g&&(!trip||trip.phase==='waiting')){
   if(boundary||!routeThroughGate(p,ticketGate,t,now,occupancy,usedGateLanes))go(p,g,t,now,occupancy);
   continue;
  }
 }
 if(p.phase==='wait'||p.phase==='facility'){const lane=w.rail.lanes.find(l=>l.id===plannedLane(w.rail,svc,trip));const dest=lane&&svc?platform(w,{lane:lane.id,service:svc},p,boardingNav):undefined;if(tickFacilityVisit(w,p,now,{...t,path:(a,b)=>findPath(t,a,b),onward:(a,b)=>findPath(boardingNav,a,b)},dest,!isLocal(p)&&!!trip&&trip.phase!=='waiting',g=>go(p,g,t,now,occupancy)))continue;}
 p.toiletNeed=Math.min(100,(p.toiletNeed??(p.id%4===0?70:15))+.12);if(w.staff&&(p.phase==='wait'&&p.toiletNeed>=75||p.phase==='toilet')){
 const a=w.items.find(a=>a.id===p.toiletId&&a.kind==='toilet')??w.items.filter(a=>a.kind==='toilet').map(a=>({a,n:ps.people.filter(q=>q.toiletId===a.id).length})).filter(q=>q.n<3).sort((a,b)=>a.n-b.n)[0]?.a;const g=a&&serviceCell(a,t);const route=g&&findPath(t,p.pos,g);const fee=a?(w.staff.toiletFees[a.id]??0):0;const lane=w.rail.lanes.find(l=>l.id===plannedLane(w.rail,svc,trip)),dest=lane&&svc?platform(w,{lane:lane.id,service:svc},p,boardingNav):undefined,onward=g&&dest?findPath(boardingNav,g,dest):undefined;const safe=!!route&&(isLocal(p)||(!trip||trip.phase==='waiting')&&!!onward&&p.scheduled-now>route.length*2+onward.length*2+20);if(a&&g&&safe&&p.budget>=fee&&(p.phase==='toilet'||p.toiletNeed>=75)){if(p.toiletId!==a.id){
  p.toiletSince=now;
  p.toiletProgress=0;
 }
 p.phase='toilet';p.toiletId=a.id;p.emotion='waiting';
 const index=ps.people.filter(q=>q.toiletId===a.id&&q.phase==='toilet')
  .sort((u,v)=>(u.toiletSince??u.spawned)-(v.toiletSince??v.spawned)||u.id-v.id).indexOf(p);
 if(index>0){
  const spot={x:g.x+index-1,y:g.y+1};
  if(t.walkable(spot))go(p,spot,t,now,occupancy);
  continue;
 }
 if(go(p,g,t,now,occupancy)){p.toiletProgress=(p.toiletProgress??0)+1;if(p.toiletProgress>=5){p.toiletNeed=0;
 const dirt=w.staff.washrooms??={};
 dirt[a.id]=Math.min(10,(dirt[a.id]??0)+1);
 if(dirt[a.id]>5)changeSatisfaction(p,now,'dirty_toilet',-4);
 p.budget-=fee;w.money+=fee;w.staff.toiletRevenue+=fee;const day=Math.floor(now/1440)+1;const rows=w.staff.toiletDays??={};rows[day]=(rows[day]??0)+fee;p.toiletId=undefined;p.toiletProgress=0;p.phase='wait';}}continue;}if(p.phase==='toilet'){p.phase='wait';p.toiletId=undefined;p.toiletProgress=0;}}
 if(p.phase==='dining'){const g=p.diningSeat,table=w.items.find(a=>a.id===p.diningTableId&&a.kind==='diningTable');const lane=w.rail.lanes.find(l=>l.id===plannedLane(w.rail,svc,trip)),dest=lane&&svc?platform(w,{lane:lane.id,service:svc},p,boardingNav):undefined;const onward=dest&&findPath(t,p.pos,dest);const valid=!!g&&!!table&&t.walkable(g)&&g.x>=Math.floor(table.x)&&g.x<Math.floor(table.x)+2&&g.y===Math.ceil(table.y+1)&&now<(p.diningUntil??0)&&(isLocal(p)||(!trip||trip.phase==='waiting')&&!!onward&&p.scheduled-now>onward.length*2+16);if(valid&&g){p.emotion='waiting';if(go(p,g,t,now,occupancy)){p.seated=true;p.fatigue=Math.max(0,p.fatigue-.8);}continue;}p.phase=isLocal(p)?'exit':'wait';p.diningSeat=undefined;p.diningTableId=undefined;p.diningUntil=undefined;if(p.phase==='exit')continue;}if(shopping(w,p,t,now,occupancy,svc,trip,served,shopQueues,onIncome,boardingNav))continue;if(isLocal(p)){if(p.kind==='arrival'&&takeWaitingSeat(p,waitingSeats,now,p.localUntil??now,t,occupancy,reservedWaitingSeats))continue;if(p.kind==='arrival'&&p.fatigue>=60&&now<(p.localUntil??0)){const b=w.items.filter(a=>a.kind==='bench').flatMap(a=>[0,1].map(i=>({x:Math.floor(a.x)+i,y:Math.ceil(a.y+1)}))).find(g=>t.walkable(g)&&(!occupancy.get(key(g))||same(p.pos,g))&&findPath(t,p.pos,g)!==undefined);if(b){if(go(p,b,t,now,occupancy)){p.seated=true;p.fatigue=Math.max(0,p.fatigue-1.5);}continue;}}p.phase='exit';continue;}
 }
 if(partner&&distance(p.pos,partner.pos)>3&&p.pos.y>partner.pos.y&&p.pos.y!==20)continue;
 followPlatformChange(w,p,svc,trip,now);
 if(trip&&trip.phase!=='waiting'){p.phase='platform';p.emotion='boarding';if(!boundary&&routeThroughGate(p,ticketGate,t,now,occupancy,usedGateLanes))continue;const g=platform(w,trip,p,t);if(!g)continue;
 let reached=go(p,g,t,now,occupancy);
 // A final dash on the platform still checks each occupied cell. Keep
 // the intermediate step so the renderer follows the actual path.
 const remaining=Math.max(trip.scheduled+trip.service.dwell,trip.since+trip.service.dwell,trip.meeting?.until??0)-now;
 const dash=trip.phase==='stopped'&&p.pos.y===g.y&&p.path[0]?.y===g.y&&remaining<7;
 const distant=p.path.length+6>=remaining&&!p.appearance.startsWith('elder')&&
  (g.y>23&&p.pos.y>=21||w.rail.completed>0&&!p.family&&p.path.length>0&&
   (occupancy.get(key(p.path[0]))??0)<2);
 if(!reached&&p.walked&&(dash||distant)&&p.fatigue<80){
  const via=p.pos;
  reached=go(p,g,t,now,occupancy);
  if(p.pos!==via)p.sprintVia=via;
 }
 // Keep doorways clear while arrivals and transfers step down.
 if(reached&&trip.phase==='stopped'&&p.ticket&&now>trip.since){
  readyToBoard.set(p.id,g);
  if(partner&&!readyToBoard.has(partner.id))continue;
  const group=partner?[partner,p]:[p];
  if((ps.tripBoarded[k]??0)+group.length>capacity(trip.service.cars))continue;
  if(partner)ps.familiesBoarded=(ps.familiesBoarded??0)+1;
  const lane=w.rail.lanes.find(l=>l.id===trip.lane);
  for(const rider of group){
   ps.tripBoarded[k]=(ps.tripBoarded[k]??0)+1;
   ps.boarded++;routeDay(w.rail,trip.service,now).boarded++;
   changeSatisfaction(rider,now,'boarded',5);
   const coach=seatCoach(trip,rider.pos.x,rider.ticketClass);
   if(onVisual&&lane){
    const e=boardingEvent('board',rider,trip,lane,now,readyToBoard.get(rider.id)!,coach);
    if(e)onVisual(e);
   }
   finish(w,rider,now,'boarded');
  }
 }
 continue;}
 p.phase='wait';p.emotion='waiting';const lead=p.scheduled-now;
 if(!partner&&consultPlatformBoard(p,informationBoards,notices,t,now,occupancy,usedKiosks))continue;
 // In rain, wait under cover for a little longer when the first
 // platform is close. Keep the full lead time for the island platforms.
 const shelter=w.progress?.weather==='rain'&&lead>33&&p.pos.y<=20&&plannedLane(w.rail,svc,trip)===1;
 const walkBudget=w.rail.completed>0&&p.ticket&&lead<=55&&distance(p.pos,{x:41,y:20})+21>=lead;
 const showPlatform=!!p.experienceFlags?.preferEarly||walkBudget||!!partner||plannedLane(w.rail,svc,trip)>1&&lead<=75||!shelter&&(lead<=38||!!currentPlatformAdvice(p)&&lead<=46);
 if(showPlatform){
  const lane=w.rail.lanes.find(l=>l.id===plannedLane(w.rail,svc,trip));
  const target=lane&&svc?platform(w,{lane:lane.id,service:svc},p,boardingNav):undefined;
  if(target){if(boundary||!routeThroughGate(p,ticketGate,t,now,occupancy,usedGateLanes))go(p,target,t,now,occupancy);continue;}
 }
 if(p.ticket&&lead>40&&takeWaitingSeat(p,waitingSeats,now,p.scheduled,t,occupancy,reservedWaitingSeats))continue;if(lead>(p.personality==='punctual'?55:40)&&(p.fatigue>=45||p.appearance.startsWith('elder_'))){const benches=w.items.filter(a=>a.kind==='bench'||a.kind==='premiumBench').sort((a,b)=>distance(p.pos,a)-distance(p.pos,b));const b=benches.find(a=>{const g={x:Math.floor(a.x)+p.id%2,y:Math.ceil(a.y+1)};return t.walkable(g)&&((occupancy.get(key(g))??0)===0||same(p.pos,g));});if(b){p.emotion='seat_need';if(go(p,{x:Math.floor(b.x)+p.id%2,y:Math.ceil(b.y+1)},t,now,occupancy)){p.seated=true;if(!p.experienceFlags?.seat){(p.experienceFlags??={}).seat=true;changeSatisfaction(p,now,'seat',3);}p.fatigue=Math.max(0,p.fatigue-(b.kind==='premiumBench'?1.5:.8));p.emotion='waiting';}continue;}}
 go(p,{x:39+p.id%3,y:18+(p.id%2)},t,now,occupancy);
 }
 for(const p of ps.people){if(previousPhases.get(p.id)!==p.phase)note(p,now,'phase_'+p.phase);}
 // Keep only recent occurrence accounting; active NPCs carry their own state.
 if(now%1440===0){
  for(const k of Object.keys(ps.familyHeld??{}))if(Number(k.split(':')[1])<now)delete ps.familyHeld![k];
  for(const k of Object.keys(ps.demandTargets??{}))if(Number(k.split(':')[1])<now-2880)delete ps.demandTargets![k];for(const k of Object.keys(ps.classTickets??{}))if(Number(k.split(':')[1])<now-2880)delete ps.classTickets![k];for(const k of Object.keys(ps.tripBoarded))if(Number(k.split(':')[1])<now-2880)delete ps.tripBoarded[k];for(const k of Object.keys(ps.arrivalDone))if(Number(k.split(':')[1])<now-2880)delete ps.arrivalDone[k];}
 }}
export function reputation(ps:PassengerState){return recentReputation(ps);}
