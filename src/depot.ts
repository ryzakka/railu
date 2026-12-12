import {ensureDepot,unitOwner,workshopReady,workshopAssemblyIssue,assembleFleet,fleetAssemblyPlan,fleetEditable,length,locoPrice,carPrice,type AssemblyIssue,type Rail,type Wallet,type Unit,type Fleet} from './railway.ts';
export type DepotJob={name:string,ids:number[],fleetId?:number,remaining:number,total:number};
export type Depot={storage:number,parking:number,preferred:Record<number,number>,delivery:Record<number,number>,returning:Record<number,number>,staged?:Record<number,boolean>,workshopReturn?:Record<number,boolean>,job?:DepotJob};
export const depotTrackLength=48, depotStart=96, depotEnd=144, depotWidth=148, depotExtendCost=900, deliveryMinutes=12, parkingGap=45;
export const unitLength=(u:Unit)=>u.kind==='loco'?8:12;
export type Berth={track:number,x:number,row:number,ids:number[],fleetId?:number,length:number};
export const depotHeight=(r:Rail)=>Math.max(38,19+5*((r.depot?.storage??2)+(r.depot?.parking??2)));
export function layoutDepot(r:Rail):{berths:Berth[],overflow:number[]} {const d=r.depot;if(!d)return {berths:[],overflow:[]};const units=ensureDepot(r),berths:Berth[]=[],overflow:number[]=[],used=new Set<number>();for(const f of [...r.fleet].sort((a,b)=>Number(!!d.preferred[b.id])-Number(!!d.preferred[a.id])||a.id-b.id)){const wanted=d.preferred[f.id];const n=wanted>=1&&wanted<=d.parking&&!used.has(wanted)?wanted:Array.from({length:d.parking},(_,i)=>i+1).find(i=>!used.has(i));if(!n||length(f.cars)>depotTrackLength){overflow.push(...(f.unitIds??[]));continue;}used.add(n);berths.push({track:n,x:depotStart,row:13+5*(d.storage+n-1),ids:f.unitIds??[],fleetId:f.id,length:length(f.cars)});}let track=1,x=depotStart;for(const u of units.filter(u=>!unitOwner(r,u.id)).sort((a,b)=>a.id-b.id)){const w=unitLength(u);if(x+w>depotEnd){track++;x=depotStart;}if(track>d.storage){overflow.push(u.id);continue;}berths.push({track,x,row:13+5*(track-1),ids:[u.id],length:w});x+=w;}return {berths,overflow};}
export function activateDepot(r:Rail){if(r.depot)return r.depot;ensureDepot(r);const d:Depot=r.depot={storage:2,parking:Math.max(2,r.fleet.length),preferred:{},delivery:{},returning:{},staged:{}};while(layoutDepot(r).overflow.length)d.storage++;return d;}
export function extendDepot(w:Wallet,kind:'storage'|'parking'){const d=activateDepot(w.rail);if(w.money<depotExtendCost||d[kind]>=240)return false;w.money-=depotExtendCost;d[kind]++;return true;}
export function canStore(r:Rail,units:Unit[],fleet?:Fleet){if(!r.depot)return true;if(r.depot.job)return false;const copy=structuredClone(r);copy.units=[...ensureDepot(copy),...units];if(fleet)copy.fleet.push(fleet);return !layoutDepot(copy).overflow.length;}
export function markDelivery(r:Rail,ids:number[]){if(r.depot){const end=Math.max(r.lastTick,...Object.values(r.depot.delivery))+deliveryMinutes;for(const id of ids)r.depot.delivery[id]=end;}}
export function unitReady(r:Rail,id:number){return !r.depot||((r.depot.delivery[id]??0)<=r.lastTick&&!r.depot.job?.ids.includes(id));}
export function depotFleetBusy(r:Rail,id:number){const d=r.depot,f=r.fleet.find(f=>f.id===id);return !!d&&(d.job?.fleetId===id||(d.returning[id]??-100)+12>r.lastTick||!!f?.unitIds?.some(id=>!unitReady(r,id)));}
export function setParking(r:Rail,id:number,track:number){const d=r.depot;if(!d||d.job||!r.fleet.some(f=>f.id===id)||!fleetEditable(r,id)||!Number.isInteger(track)||track<0||track>d.parking)return false;if(track&&layoutDepot(r).berths.some(b=>b.fleetId!==undefined&&b.fleetId!==id&&b.track===track))return false;if(track)d.preferred[id]=track;else delete d.preferred[id];return true;}
export function cancelAssembly(r:Rail){if(!r.depot?.job)return false;delete r.depot.job;return true;}
export function queueAssemblyIssue(w:Wallet,name:string,ids:number[],fleetId?:number):AssemblyIssue|undefined{
 const r=w.rail,d=r.depot;
 if(d?.job)return {code:'job',name:d.job.name};
 const plan=fleetAssemblyPlan(w,name,ids,fleetId);
 if('issue' in plan)return plan.issue;
 if(!d)return;
 const proposed={...plan.consist,id:plan.fleet?.id??r.nextId,name};
 const targetId=plan.fleet?.id;
 const fleet=targetId===undefined?[...r.fleet,proposed]:r.fleet.map(f=>f.id===targetId?proposed:f);
 const preview={...r,fleet};
 const overflow=layoutDepot(preview).overflow;
 if(overflow.some(id=>unitOwner(preview,id)))return {code:'parking'};
 if(overflow.length)return {code:'storage'};
}
export function queueAssembly(w:Wallet,name:string,ids:number[],fleetId?:number){
 if(queueAssemblyIssue(w,name,ids,fleetId))return false;
 const d=w.rail.depot;
 if(!d)return assembleFleet(w,name,ids,fleetId);
 const total=ids.length*8;
 d.job={name,ids:[...ids],fleetId,remaining:total,total};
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
export function tickDepot(w:Wallet,now:number){const r=w.rail,d=r.depot;if(!d)return;for(const [id,end] of Object.entries(d.delivery))if(end<=now)delete d.delivery[Number(id)];const j=d.job;if(j&&workshopReady(w)){j.remaining=Math.max(0,j.remaining-1);if(!j.remaining){delete d.job;if(!assembleFleet(w,j.name,j.ids,j.fleetId)){d.job=j;}else{const id=j.fleetId??r.fleet.at(-1)!.id;d.returning[id]=now;(d.workshopReturn??={})[id]=true;}}}for(const [id,end] of Object.entries(d.returning))if(end+12<=now){delete d.returning[Number(id)];if(d.workshopReturn)delete d.workshopReturn[Number(id)];}for(const id of Object.keys(d.staged??{}).map(Number))if(!r.trips.some(t=>t.service.fleetId===id)&&nextFleetArrival(r,id,now)-now>=parkingGap){delete d.staged![id];d.returning[id]=now;}}
export function nextFleetArrival(r:Rail,id:number,now=r.lastTick){const day=Math.floor(now/1440);let best=Infinity;for(let i=0;i<=7;i++)for(const v of r.services)if(v.enabled&&v.fleetId===id&&v.days.includes((day+i)%7)){const at=(day+i)*1440+v.minute;if(at>=now)best=Math.min(best,at);}return best;}
export function parkedFleet(r:Rail,id:number){return !((r.away[id]??0)>r.lastTick)&&!r.trips.some(t=>t.service.fleetId===id&&t.phase!=='waiting')&&r.depot?.job?.fleetId!==id&&!r.depot?.staged?.[id];}
export function saleValue(u:Unit){return Math.floor(.6*(u.kind==='loco'?locoPrice[u.model]:carPrice[u.car]));}
export function sellUnit(w:Wallet,id:number){const r=w.rail,u=ensureDepot(r).find(x=>x.id===id);if(!u||unitOwner(r,id)||!unitReady(r,id))return false;w.money+=saleValue(u);r.units=r.units!.filter(x=>x.id!==id);return true;}
export function workshopUnitPosition(r:Rail,id:number,index:number,minute:number){const job=r.depot?.job;if(!job)return;const units=ensureDepot(r),x=depotStart+job.ids.slice(0,index).reduce((n,i)=>n+unitLength(units.find(u=>u.id===i)!),0);const berth=layoutDepot(r).berths.find(b=>b.ids.includes(id));const offset=berth?.ids.slice(0,berth.ids.indexOf(id)).reduce((n,i)=>n+unitLength(units.find(u=>u.id===i)!),0)??0;const f=Math.min(1,(job.total-job.remaining)/5);return {x:(berth?berth.x+offset:x)*(1-f)+x*f,y:(berth?.row??7)*(1-f)+7*f};}
export function deliveryVisible(r:Rail,b:Berth,minute:number){const end=Math.max(0,...b.ids.map(id=>r.depot?.delivery[id]??0));return end<=minute+deliveryMinutes;}
export function berthPosition(r:Rail,b:Berth,minute:number){const d=r.depot!;const ready=Math.max(0,...b.ids.map(id=>d.delivery[id]??0));const start=b.fleetId!==undefined?d.returning[b.fleetId]:undefined;const outbound=b.fleetId!==undefined?r.trips.find(t=>t.service.fleetId===b.fleetId&&t.shuntFrom!==undefined&&minute<t.since):undefined;let f=outbound?Math.max(0,1-(minute-outbound.shuntFrom!)/12):ready>minute?Math.max(0,1-(ready-minute)/deliveryMinutes):start!==undefined?Math.min(1,Math.max(0,(minute-start)/12)):1;const x=b.x,y=b.row;if(start!==undefined&&b.fleetId!==undefined&&d.workshopReturn?.[b.fleetId])return {x:depotStart+(x-depotStart)*f,y:7+(y-7)*f};return f<.45?{x:84+(90-84)*f/.45,y:25+(y-25)*f/.45}:{x:90+(x-90)*(f-.45)/.55,y};}
