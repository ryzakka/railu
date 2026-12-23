import {condition,careOffer,finishCare,type Care} from './unit-care.ts';
import {carTiles,locomotiveTiles,maxPlatformLength} from './rail-dimensions.ts';
import {movement,scheduleLocked,trackOrder,ensureDepot,unitOwner,workshopReady,workshopAssemblyIssue,assembleFleet,fleetAssemblyPlan,fleetEditable,length,locoPrice,carPrice,type AssemblyIssue,type Rail,type Wallet,type Unit,type Fleet} from './railway.ts';
export type Coupling={kind:'attach'|'detach';unit:number;slot:number};
type Operation=Coupling&{shunter?:number;storage:{x:number;row:number}};
export type DepotJob={exchange?:{id:number;from:DepotPoint;to:DepotPoint};care?:{refuel?:boolean;kind:Care;unit:number;cost:number;auto:boolean};coupling?:Operation;name:string,ids:number[],fleetId?:number,remaining:number,total:number};
export type ParkingTransfer={fleetId:number;from:number;to:number;start:number;end:number};
export type Depot={
 serviceCosts?:Record<number,number>;
 automatic?:Record<number,boolean>;
 lastCare?:{at:number;unit:number;ok:boolean;cost?:number;cancelled?:boolean};
 lastCoupling?:Coupling&{fleetId:number;at:number;result:'done'|'cancelled'|'interrupted'};
 transfer?:ParkingTransfer;assigned?:Record<number,number>;storage:number,parking:number,preferred:Record<number,number>,delivery:Record<number,number>,returning:Record<number,number>,staged?:Record<number,boolean>,workshopReturn?:Record<number,boolean>,job?:DepotJob};
export const depotTrackLength=maxPlatformLength;
export const depotStart=96,depotEnd=depotStart+depotTrackLength,depotSpine=depotEnd+10,depotWidth=depotSpine+10;
export const depotLeadRow=40, workshopRow=46, depotExtendCost=900, shuntMinutes=12, deliveryMinutes=12, parkingGap=45;
const firstDepotRow=52;
export const depotTrackRow=(index:number)=>firstDepotRow+index*5;
export const depotTrackCount=(r:Rail)=>(r.depot?.storage??2)+(r.depot?.parking??2);
export const unitLength=(u:Unit)=>u.kind==='loco'?locomotiveTiles:carTiles;
export type Berth={track:number,x:number,row:number,ids:number[],fleetId?:number,length:number};
export const depotHeight=(r:Rail)=>r.depot?depotTrackRow(depotTrackCount(r)-1)+6:38;
export function layoutDepot(r:Rail):{berths:Berth[],overflow:number[]} {const d=r.depot;if(!d)return {berths:[],overflow:[]};const units=ensureDepot(r),berths:Berth[]=[],overflow:number[]=[],used=new Set<number>();for(const f of [...r.fleet].sort((a,b)=>Number(!!d.preferred[b.id])-Number(!!d.preferred[a.id])||a.id-b.id)){const wanted=d.preferred[f.id]??d.assigned?.[f.id]??0;const n=wanted>=1&&wanted<=d.parking&&!used.has(wanted)?wanted:Array.from({length:d.parking},(_,i)=>i+1).find(i=>!used.has(i));if(!n||length(f.cars)>depotTrackLength){overflow.push(...(f.unitIds??[]));continue;}used.add(n);berths.push({track:n,x:depotStart,row:depotTrackRow(d.storage+n-1),ids:f.unitIds??[],fleetId:f.id,length:length(f.cars)});}let track=1,x=depotStart;for(const u of units.filter(u=>!unitOwner(r,u.id)).sort((a,b)=>a.id-b.id)){const w=unitLength(u);if(x+w>depotEnd){track++;x=depotStart;}if(track>d.storage){overflow.push(u.id);continue;}berths.push({track,x,row:depotTrackRow(track-1),ids:[u.id],length:w});x+=w;}return {berths,overflow};}
export function activateDepot(r:Rail){if(r.depot)return r.depot;ensureDepot(r);const d:Depot=r.depot={storage:2,parking:Math.max(2,r.fleet.length),preferred:{},delivery:{},returning:{},staged:{}};while(layoutDepot(r).overflow.length)d.storage++;return d;}
export function extendDepot(w:Wallet,kind:'storage'|'parking'){const d=activateDepot(w.rail);if(d.transfer||d.job?.coupling||w.money<depotExtendCost||d[kind]>=240)return false;w.money-=depotExtendCost;d[kind]++;return true;}
export function canStore(r:Rail,units:Unit[],fleet?:Fleet){if(!r.depot)return true;if(r.depot.job||r.depot.transfer)return false;const copy=structuredClone(r);copy.units=[...ensureDepot(copy),...units];if(fleet)copy.fleet.push(fleet);return !layoutDepot(copy).overflow.length;}
export function depotLeadBusy(r:Rail,now:number){
 const d=r.depot;
 return !!d&&(!!d.job?.coupling||(d.transfer?.end??0)>now||r.trips.some(t=>t.shuntFrom!==undefined&&t.phase==='entering'&&now<t.since)
  ||Object.values(d.returning).some(start=>start+shuntMinutes>now)
  ||Object.values(d.delivery).some(ready=>ready-deliveryMinutes<=now&&now<ready));
}
export function markDelivery(r:Rail,ids:number[]){
 const d=r.depot;
 if(!d)return;
 const booked=r.trips.filter(t=>t.shuntFrom!==undefined&&t.phase==='entering').map(t=>t.since);
 const returns=Object.values(d.returning).map(start=>start+shuntMinutes);
 const end=Math.max(r.lastTick,d.transfer?.end??0,...Object.values(d.delivery),...booked,...returns)+deliveryMinutes;
 for(const id of ids)d.delivery[id]=end;
}
export function unitReady(r:Rail,id:number){return !r.depot||((r.depot.delivery[id]??0)<=r.lastTick&&!r.depot.job?.ids.includes(id)&&r.depot.job?.coupling?.unit!==id&&r.depot.job?.coupling?.shunter!==id);}
export function depotFleetBusy(r:Rail,id:number){const d=r.depot,f=r.fleet.find(f=>f.id===id);return !!d&&(d.transfer?.fleetId===id||d.job?.fleetId===id||(d.returning[id]??-100)+shuntMinutes>r.lastTick||!!f?.unitIds?.some(id=>!unitReady(r,id)));}
export function setParking(r:Rail,id:number,track:number){const d=r.depot;if(!d||d.transfer||d.job||!r.fleet.some(f=>f.id===id)||!fleetEditable(r,id)||!Number.isInteger(track)||track<0||track>d.parking)return false;if(track&&layoutDepot(r).berths.some(b=>b.fleetId!==undefined&&b.fleetId!==id&&b.track===track))return false;if(track)d.preferred[id]=track;else delete d.preferred[id];
 if(d.assigned)delete d.assigned[id];
 return true;}
// A manual move reserves the yard lead. Auto routing still owns all scheduled runs.
export function shuntParking(r:Rail,id:number,track:number){
 const d=r.depot,now=r.lastTick;
 if(!d||d.transfer||d.job||!fleetEditable(r,id)||depotLeadBusy(r,now))return false;
 const berths=layoutDepot(r).berths.filter(b=>b.fleetId!==undefined);
 const origin=berths.find(b=>b.fleetId===id);
 if(!origin||!Number.isInteger(track)||track<0||track>d.parking)return false;
 if(!track||track===origin.track){
  // Returning to automatic mode must not teleport parked trains.
  if(!setParking(r,id,track))return false;
  (d.assigned??={})[id]=origin.track;
  return true;
 }
 if(berths.some(b=>b.track===track))return false;
 const end=now+shuntMinutes;
 if(Object.values(d.delivery).some(ready=>ready>now&&ready-deliveryMinutes<end))return false;
 if(r.trips.some(t=>t.service.owner==='owned'&&t.phase==='waiting'))return false;
 if(r.fleet.some(f=>nextFleetArrival(r,f.id,now)<end+movement+shuntMinutes))return false;
 // Keep every other consist in place while the new preference is allocated.
 d.assigned=Object.fromEntries(berths.map(b=>[b.fleetId!,b.track]));
 d.preferred[id]=track;
 d.transfer={fleetId:id,from:origin.track,to:track,start:now,end};
 return true;
}
function couplingResult(d:Depot,job:DepotJob,at:number,result:'done'|'cancelled'|'interrupted'){
 const {kind,unit,slot}=job.coupling!;
 d.lastCoupling={kind,unit,slot,fleetId:job.fleetId!,at,result};
}
export function cancelAssembly(r:Rail){
 const d=r.depot;
 if(!d?.job)return false;
 if(d.job.care)d.lastCare={at:r.lastTick,unit:d.job.care.unit,ok:false,cancelled:true};
 if(d.job.coupling)couplingResult(d,d.job,r.lastTick,'cancelled');
 delete d.job;
 return true;
}
export function queueAssemblyIssue(w:Wallet,name:string,ids:number[],fleetId?:number):AssemblyIssue|undefined{
 const plan=yardPlan(w,name,ids,fleetId);
 if('issue' in plan)return plan.issue;
}
function yardPlan(w:Wallet,name:string,ids:number[],fleetId?:number):{issue:AssemblyIssue}|{consist:Fleet;berths:Berth[]}{
 const r=w.rail,d=r.depot;
 if(d?.transfer)return {issue:{code:'fleet-busy',name:r.fleet.find(f=>f.id===d.transfer!.fleetId)?.name}};
 if(d?.job)return {issue:{code:'job',name:d.job.name}};
 const plan=fleetAssemblyPlan(w,name,ids,fleetId);
 if('issue' in plan)return plan;
 const proposed={...plan.consist,id:plan.fleet?.id??r.nextId,name};
 const targetId=plan.fleet?.id;
 const fleet=targetId===undefined?[...r.fleet,proposed]:r.fleet.map(f=>f.id===targetId?proposed:f);
 const preview={...r,fleet};
 const {overflow,berths}=layoutDepot(preview);
 if(overflow.some(id=>unitOwner(preview,id)))return {issue:{code:'parking'}};
 if(overflow.length)return {issue:{code:'storage'}};
 return {consist:proposed,berths};
}

function bookingConflict(w:Wallet,id:number,minutes:number){
 const r=w.rail;
 return nextFleetArrival(r,id)<=r.lastTick+minutes+84||
  r.services.some(v=>v.fleetId===id&&scheduleLocked(w,v.id));
}

// Slots are one-based, immediately behind the locomotive. Keep the old
// consist authoritative until the last coupler is secured.
export function planCoupling(w:Wallet,id:number,op:Coupling):{issue:AssemblyIssue}|{job:DepotJob;consist:Fleet}{
 const r=w.rail,f=r.fleet.find(f=>f.id===id);
 if(!r.depot||!f?.unitIds)return {issue:{code:'fleet-missing'}};
 const ids=[...f.unitIds];
 const {slot,unit,kind}=op;
 if(!Number.isInteger(slot)||slot<1||slot>ids.length||
  (kind!=='attach'&&kind!=='detach')||kind==='detach'&&ids[slot]!==unit)return {issue:{code:'slot'}};
 if(kind==='attach')ids.splice(slot,0,unit);
 else ids.splice(slot,1);
 const plan=yardPlan(w,f.name,ids,id);
 if('issue' in plan)return plan;
 const shunter=r.units?.find(u=>u.kind==='loco'&&u.model==='diesel_shunter'&&!unitOwner(r,u.id)&&unitReady(r,u.id))?.id;
 const total=(slot<Math.max(f.unitIds.length,ids.length)-1?3:1)*(shunter===undefined?8:6);
 if(bookingConflict(w,id,total))return {issue:{code:'schedule'}};
 if(depotLeadBusy(r,r.lastTick)||r.fleet.some(t=>nextFleetArrival(r,t.id)<=r.lastTick+total+movement+shuntMinutes)
  ||r.trips.some(t=>t.service.owner==='owned'&&t.phase==='waiting'))return {issue:{code:'lead'}};
 for(const v of r.services)if(v.enabled&&v.fleetId===id&&!trackOrder(r,{...v,cars:plan.consist.cars}).length){
  return {issue:{code:'platform-usage',name:v.name}};
 }
 const loose=kind==='detach'?plan.berths:layoutDepot(r).berths;
 const storage=loose.find(b=>b.fleetId===undefined&&b.ids[0]===unit);
 if(!storage)return {issue:{code:'storage'}};
 const coupling={kind,unit,slot,...(shunter!==undefined?{shunter}:{}),storage:{x:storage.x,row:storage.row}};
 return {consist:plan.consist,job:{name:f.name,ids,fleetId:id,total,remaining:total,coupling}};
}
export function startCoupling(w:Wallet,id:number,op:Coupling){
 const plan=planCoupling(w,id,op);
 if('issue' in plan)return false;
 w.rail.depot!.job=plan.job;
 return true;
}
export function queueAssembly(w:Wallet,name:string,ids:number[],fleetId?:number){
 const plan=yardPlan(w,name,ids,fleetId);if('issue' in plan)return false;
 const d=w.rail.depot;
 if(!d)return assembleFleet(w,name,ids,fleetId);
 const total=ids.length*8;
 d.job={name,ids:[...ids],fleetId,remaining:total,total};
 const prior=w.rail.fleet.find(f=>f.id===fleetId)?.unitIds?.[0];
 if(prior!==undefined&&prior!==ids[0]){
  const from=layoutDepot(w.rail).berths.find(b=>b.fleetId===fleetId);
  const to=plan.berths.find(b=>b.ids.includes(prior));
  if(from&&to)d.job.exchange={id:prior,from:{x:from.x+4,y:from.row},to:{x:to.x+4,y:to.row}};
 }
 return true;
}
export function assemblyJobIssue(w:Wallet):AssemblyIssue|undefined{
 const d=w.rail.depot,job=d?.job;
 if(!d||!job)return;
 const staff=workshopAssemblyIssue(w);
 if(staff||job.remaining>0)return staff;
 const rail={...w.rail,depot:{...d,job:undefined}};
 const plan=fleetAssemblyPlan({...w,rail},job.name,job.ids,job.fleetId);
 if('issue' in plan)return plan.issue;
}
export function queueCare(w:Wallet,id:number,unit:number,auto=false){
 const r=w.rail,d=r.depot,f=r.fleet.find(f=>f.id===id);
 const u=r.units?.find(u=>u.id===unit);
 if(!d||!u||!f?.unitIds?.includes(unit)||d.job||d.transfer||!fleetEditable(r,id)||!workshopReady(w))return false;
 const offer=careOffer(u);
 if(!offer||w.money<offer.cost+(auto?1000:0)||depotLeadBusy(r,r.lastTick)||
    bookingConflict(w,id,offer.minutes+shuntMinutes))return false;
 const {minutes:total,cost,kind}=offer;
 d.job={name:f.name,ids:[...f.unitIds],fleetId:id,remaining:total,total,care:{unit,kind,cost,auto,refuel:condition(u).fuel!==undefined}};
 return true;
}
export function tickDepot(w:Wallet,now:number){
 const r=w.rail,d=r.depot;
 if(!d)return;
 if(d.transfer&&now>=d.transfer.end)delete d.transfer;
 for(const [id,end] of Object.entries(d.delivery))if(end<=now)delete d.delivery[Number(id)];
 for(const [id,start] of Object.entries(d.returning))if(start+shuntMinutes<=now){
  delete d.returning[Number(id)];
  if(d.workshopReturn)delete d.workshopReturn[Number(id)];
 }
 // Overnight turnaround checks run before the first passenger wave.
 if(!d.job&&now%60===0&&d.automatic){
  for(const f of r.fleet){
   if(!d.automatic[f.id])continue;
   const due=r.units?.find(u=>f.unitIds?.includes(u.id)&&
    (condition(u).clean<=(now%1440===180?80:40)||(condition(u).fuel??100)<=25||Math.min(condition(u).engine,condition(u).wheels)<=55));
   if(due&&queueCare(w,f.id,due.id,true))break;
  }
 }
 const job=d.job;
 if(job?.care){
  const {cost,unit,kind,auto}=job.care;
  const u=r.units?.find(u=>u.id===unit);
  const id=job.fleetId!;
  if(!u||!workshopReady(w)||bookingConflict(w,id,shuntMinutes)||w.money<cost+(auto?1000:0)){
   d.lastCare={unit,at:now,ok:false};
   delete d.job;
  }else if((job.remaining=Math.max(0,job.remaining-1))===0&&!depotLeadBusy(r,now)){
   finishCare(u,kind,now);
   w.money-=cost;
   r.operating+=cost;
   const day=Math.floor(now/1440)+1;
   const costs=d.serviceCosts??={};
   costs[day]=(costs[day]??0)+cost;
   d.lastCare={unit,at:now,ok:true,cost};
   d.returning[id]=now;
   (d.workshopReturn??={})[id]=true;
   delete d.job;
  }
 }else if(job?.coupling){
  // Never leave the lead blocked by an unattended operation. Roll back
  // without changing ownership, seat counts, tickets or service liveries.
  if(!workshopReady(w)||bookingConflict(w,job.fleetId!,0)){
   delete d.job;
   couplingResult(d,job,now,'interrupted');
  }else if(--job.remaining<=0){
   delete d.job;
   const ok=assembleFleet(w,job.name,job.ids,job.fleetId);
   couplingResult(d,job,now,ok?'done':'interrupted');
  }
 }else if(job&&workshopReady(w)){
  job.remaining=Math.max(0,job.remaining-1);
  if(!job.remaining&&!depotLeadBusy(r,now)){
   delete d.job;
   if(!assembleFleet(w,job.name,job.ids,job.fleetId))d.job=job;
   else{
    const id=job.fleetId??r.fleet.at(-1)!.id;
    d.returning[id]=now;
    (d.workshopReturn??={})[id]=true;
   }
  }
 }
 for(const id of Object.keys(d.staged??{}).map(Number)){
  if(depotLeadBusy(r,now))break;
  if(r.trips.some(t=>t.service.fleetId===id)||nextFleetArrival(r,id,now)-now<parkingGap)continue;
  delete d.staged![id];
  d.returning[id]=now;
 }
}
export function nextFleetArrival(r:Rail,id:number,now=r.lastTick){const day=Math.floor(now/1440);let best=Infinity;for(let i=0;i<=7;i++)for(const v of r.services)if(v.enabled&&v.fleetId===id&&v.days.includes((day+i)%7)){const at=(day+i)*1440+v.minute;if(at>=now)best=Math.min(best,at);}return best;}
export function parkedFleet(r:Rail,id:number){return !((r.away[id]??0)>r.lastTick)&&!r.trips.some(t=>t.service.fleetId===id&&t.phase!=='waiting')&&r.depot?.job?.fleetId!==id&&!r.depot?.staged?.[id];}
export function saleValue(u:Unit){return Math.floor(.6*(u.kind==='loco'?locoPrice[u.model]:carPrice[u.car]));}
export function sellUnit(w:Wallet,id:number){const r=w.rail,u=ensureDepot(r).find(x=>x.id===id);if(!u||r.depot?.job?.coupling||unitOwner(r,id)||!unitReady(r,id))return false;w.money+=saleValue(u);r.units=r.units!.filter(x=>x.id!==id);return true;}
type DepotPoint={x:number,y:number};
export function depotConnector(row:number):DepotPoint[]{
 return [{x:depotEnd,y:row},{x:depotEnd+5,y:row-1},{x:depotSpine,y:row-5}];
}
function depotExit(row:number):DepotPoint[]{
 return [{x:depotStart,y:row},...depotConnector(row),{x:depotSpine,y:depotLeadRow},{x:depotWidth,y:depotLeadRow}];
}
function depotTransfer(from:DepotPoint,to:DepotPoint):DepotPoint[]{
 if(from.y===to.y)return [from,to];
 return [from,...depotConnector(from.y),...depotConnector(to.y).reverse(),to];
}
const clamp=(n:number)=>Math.min(1,Math.max(0,n));
function pathLength(path:readonly DepotPoint[]){
 return path.slice(1).reduce((sum,p,index)=>sum+Math.hypot(p.x-path[index].x,p.y-path[index].y),0);
}
function pathPoint(path:readonly DepotPoint[],distance:number):DepotPoint{
 let left=distance;
 for(let i=1;i<path.length;i++){
  const from=path[i-1],to=path[i],dx=to.x-from.x,dy=to.y-from.y;
  const size=Math.hypot(dx,dy);
  if(!size)continue;
  if(left<=size||i===path.length-1)return {x:from.x+dx*left/size,y:from.y+dy*left/size};
  left-=size;
 }
 return path.at(-1)!;
}
function pathPose(path:readonly DepotPoint[],distance:number,width:number){
 const point=pathPoint(path,distance);
 const a=pathPoint(path,distance-width/2),b=pathPoint(path,distance+width/2);
 const dx=b.x-a.x,dy=b.y-a.y;
 return {...point,angle:Math.atan2(dx<0?-dy:dy,Math.abs(dx))};
}
// All cars sample the same pair of couplers at a shared distance. The draw
// layer rotates around the rail centre rather than the bottom of the sprite.
function consistPose(path:readonly DepotPoint[],distance:number,width:number){
 if(!width)return pathPose(path,distance,0);
 const a=pathPoint(path,distance-width/2),b=pathPoint(path,distance+width/2);
 return {x:(a.x+b.x)/2,y:(a.y+b.y)/2,angle:Math.atan2(b.y-a.y,b.x-a.x),span:Math.hypot(b.x-a.x,b.y-a.y)};
}
// Pull the rear section clear of the turnout and reverse onto the workshop
// siding. The middle leg moves just the selected car to or from storage.
export function couplingPoses(r:Rail,berth:Berth,minute:number){
 const job=r.depot!.job!,op=job.coupling!;
 const elapsed=job.total-job.remaining+clamp(minute-r.lastTick);
 const duration=op.shunter===undefined?8:6;
 const delay=(job.total-duration)/2;
 const progress=clamp((elapsed-delay)/duration);
 const leg=op.shunter===undefined?progress:clamp((progress-.18)/.64);
 const selected=op.kind==='detach'?leg:1-leg;
 const poses=new Map<number,ReturnType<typeof pathPose>>();
 const offset=(slot:number)=>locomotiveTiles+(slot-.5)*carTiles;
 const turnout=(row:number,center:number,progress:number,index:number)=>{
  const path=depotExit(row);
  // The entire car clears the points before reversing. Both legs share
  // the horizontal run-out, even when storage and parking are far apart.
  const end=pathLength(path)-(depotWidth-depotSpine)+carTiles/2;
  return consistPose(path,center+(end+index*carTiles-center)*progress,carTiles);
 };
 const transfer=(from:number,to:number,a:number,b:number,t:number,index=0)=>
  t<.5?turnout(from,a,2*t,index):turnout(to,b,2-2*t,index);
 poses.set(op.unit,transfer(berth.row,op.storage.row,offset(op.slot),op.storage.x-depotStart+carTiles/2,selected));
 if(op.shunter!==undefined){
  const home=layoutDepot(r).berths.find(b=>b.ids.includes(op.shunter!));
  if(home){
   const row=selected<.5?berth.row:op.storage.row;
   const path=depotExit(row);
   const center=selected<.5?offset(op.slot):op.storage.x-depotStart+carTiles/2;
   const target=pathLength(path)-(depotWidth-depotSpine)+carTiles/2;
   const u=Math.min(selected,1-selected)*2;
   const d=center+(target-center)*u+(carTiles+locomotiveTiles)/2;
   const pose=consistPose(path,d,locomotiveTiles);
   const link=depotTransfer({x:home.x+4,y:home.row},pose);
   const coupling=clamp(Math.min(progress,1-progress)/.18);
   poses.set(op.shunter,coupling===1?pose:pathPose(link,pathLength(link)*coupling,locomotiveTiles));
  }
 }
 for(const [i,id] of berth.ids.entries()){
  if(id===op.unit)continue;
  if(i<op.slot){
   poses.set(id,{x:depotStart+(i?offset(i):locomotiveTiles/2),y:berth.row,angle:0});
   continue;
  }
  const j=job.ids.indexOf(id);
  const bay=offset(Math.min(i,j)),index=Math.min(i,j)-op.slot;
  poses.set(id,elapsed<delay?
   transfer(berth.row,workshopRow,offset(i),bay,clamp(elapsed/delay),index):
   transfer(workshopRow,berth.row,bay,offset(j),clamp((elapsed-delay-duration)/delay),index));
 }
 return poses;
}
export function retiringEngine(r:Rail,minute:number){
 const job=r.depot?.job,move=job?.exchange;
 if(!job||!move)return;
 const path=depotTransfer(move.from,move.to);
 const elapsed=job.total-job.remaining+clamp(minute-r.lastTick);
 return pathPose(path,pathLength(path)*clamp(elapsed/(job.total*.45)),locomotiveTiles);
}
export function workshopUnitPosition(r:Rail,id:number,index:number,minute=r.lastTick){
 const job=r.depot?.job;
 if(!job)return;
 const units=ensureDepot(r);
 const x=depotStart+job.ids.slice(0,index).reduce((sum,i)=>sum+unitLength(units.find(u=>u.id===i)!),0);
 const berth=layoutDepot(r).berths.find(b=>b.ids.includes(id));
 const offset=berth?.ids.slice(0,berth.ids.indexOf(id)).reduce((sum,i)=>sum+unitLength(units.find(u=>u.id===i)!),0)??0;
 const width=unitLength(units.find(u=>u.id===id)!);
 const to={x:x+width/2,y:workshopRow};
 if(!berth)return {...to,angle:0};
 const from={x:berth.x+offset+width/2,y:berth.row};
 const path=depotTransfer(from,to);
 const elapsed=job.total-job.remaining+clamp(minute-r.lastTick);
 const progress=job.exchange&&index===0?(elapsed-job.total*.45)/(job.total*.45):elapsed/5;
 return pathPose(path,pathLength(path)*clamp(progress),width);
}
export function deliveryVisible(r:Rail,b:Berth,minute:number){
 const end=Math.max(0,...b.ids.map(id=>r.depot?.delivery[id]??0));
 return end<=minute+deliveryMinutes;
}
export function berthPosition(r:Rail,b:Berth,minute:number,offset=0,width=0){
 const d=r.depot!;
 const ready=Math.max(0,...b.ids.map(id=>d.delivery[id]??0));
 const start=b.fleetId!==undefined?d.returning[b.fleetId]:undefined;
 const outbound=b.fleetId!==undefined?r.trips.find(t=>t.service.fleetId===b.fleetId&&t.shuntFrom!==undefined&&minute<t.since):undefined;
 const x=b.x+offset;
 const move=d.transfer;
 if(move&&move.fleetId===b.fleetId){
  // Pull the tail past the common turnout, then reverse along the other siding.
  // Both paths share the same straight spine beyond the upper connector.
  const from=depotTrackRow(d.storage+move.from-1);
  const common=Math.min(from,b.row)-6;
  const phase=clamp((minute-move.start)/(move.end-move.start));
  const row=phase<.5?from:b.row;
  const path=depotExit(row);
  const distance=pathLength(path)-(depotWidth-depotSpine)-(common-depotLeadRow);
  const leg=Math.min(1,Math.min(phase,1-phase)*2.12);
  const eased=leg*leg*(3-2*leg);
  return consistPose(path,distance*eased+offset,width);
 }
 if(start!==undefined&&b.fleetId!==undefined&&d.workshopReturn?.[b.fleetId]){
  const path=depotTransfer({x:depotStart+offset,y:workshopRow},{x,y:b.row});
  return pathPose(path,pathLength(path)*clamp((minute-start)/shuntMinutes),width);
 }
 const progress=outbound?clamp((minute-outbound.shuntFrom!)/shuntMinutes)
  :ready>minute?clamp((ready-minute)/deliveryMinutes):start!==undefined?1-clamp((minute-start)/shuntMinutes):0;
 if(!progress)return {x,y:b.row,angle:0};
 const path=depotExit(b.row);
 const parked=b.x-depotStart;
 const away=pathLength(path)+1;
 return consistPose(path,parked+(away-parked)*progress+offset,width);
}
