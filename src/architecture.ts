import {ticketMachineApproach} from './ticket-machines.ts';
import {platformBoardApproach} from './platform-information.ts';
import {gateFits,gateTile} from './ticket-gates.ts';
import {inLand,sideDoor,type Progress} from './progression.ts';
import {catalog,cells,isFloor,isStructure,type Kind} from './catalog.ts';
import {topology,reachable,entrance,type Cell} from './passengers.ts';
import {waitingSeatCells} from './waiting-seats.ts';
import {serviceCell} from './commercial.ts';
import {facilityRoles,staffSpot} from './employees.ts';
import {platformStart} from './railway.ts';
import {servicePoint,isStationService,serviceVisitSlots} from './station-services.ts';
import type {State} from './state.ts';
export type Access='public'|'staff'|'porter'|`role:${string}`;
export type Surface='wall'|'open'|Access;
export const zoneKinds=['hall','waiting','premium','staff','warehouse','security','dispatch','workshop','clinic','food','toilet','information','area'] as const;
export type ZoneKind=typeof zoneKinds[number];
export type ZoneAccess='public'|'ticket';
export type Zone={id:number,kind:ZoneKind,x:number,y:number,w:number,h:number,access?:ZoneAccess};
export type Architecture={shell:Record<string,Surface>,roof:Record<string,boolean>,zones:Zone[],warehouse?:Cell,ticketBoundary?:boolean};
export const cellKey=(x:number,y:number)=>`${x},${y}`;
export const newArchitecture=():Architecture=>({shell:{},roof:{},zones:[]});
export const warehousePoint=(p?:Progress):Cell=>p?.architecture?.warehouse??{x:63,y:10};
export const warehouseCells=(p?:Progress,capacity=300):Cell[]=>{const q=warehousePoint(p),n=Math.max(3,Math.ceil(capacity/100));return Array.from({length:n},(_,i)=>({x:q.x-1-Math.floor(i/2),y:q.y-i%2}));};
export const customWarehouse=(p?:Progress)=>!!p?.architecture?.warehouse;
export function permits(access:Access,role:string){return access==='public'||role!=='public'&&role!=='passenger'&&(access==='staff'||access==='porter'&&role==='porter'||access===`role:${role}`||role==='allStaff');}
export function zoneAccess(kind:ZoneKind):Access{return kind==='warehouse'?'porter':(['staff','security','dispatch','workshop'] as string[]).includes(kind)?'staff':'public';}
export const inZone=(z:Zone,x:number,y:number)=>x>=z.x&&x<z.x+z.w&&y>=z.y&&y<z.y+z.h;
export function shellCell(p:Progress|undefined,x:number,y:number){const override=p?.architecture?.shell[cellKey(x,y)];if(override!==undefined)return override;if((x===18||x===65)&&y>=9&&y<21)return sideDoor(p,x,y)?'public':'wall';if((y===9||y===20||y===21)&&x>=18&&x<66)return x===40||x===41?'public':'wall';return undefined;}
export const roofAt=(p:Progress,x:number,y:number)=>p.architecture?.roof[cellKey(x,y)]??(x>=18&&x<66&&y>=9&&y<21||p.land.some(i=>i<4&&inLand({...p,land:[i]},x,y)&&!(x>=18&&x<66)));
export type PlanTool='wall'|'open'|'public'|'staff'|'porter'|'role'|'roof'|'unroof'|'zone'|'zoneAccess'|'eraseZone'|'warehouse'|'floor'|'ticketBoundary'|'disableTicketBoundary';
export type PlanAction={tool:PlanTool,a:Cell,b:Cell,zone?:ZoneKind,access?:ZoneAccess,role?:string,floor?:Kind};
export type Draft={architecture:Architecture,items:State['items'],nextId:number,cost:number};
export function makeDraft(s:State):Draft{return {architecture:structuredClone(s.progress.architecture??newArchitecture()),items:structuredClone(s.items),nextId:s.nextId,cost:0};}
const editable=(s:State,x:number,y:number)=>Number.isInteger(x)&&Number.isInteger(y)&&y>=7&&y<=21&&inLand(s.progress,x,y)&&!s.rail.lanes.some(l=>Math.abs(l.row-y)<2);
function editDraft(s:State,d:Draft,action:PlanAction):string|undefined{
 const {a,b,tool}=action;
 const arch=d.architecture;
 if(tool==='disableTicketBoundary'){
  delete arch.ticketBoundary;
  for(const zone of arch.zones)if(zone.access==='ticket')delete zone.access;
  return;
 }
 if(tool==='ticketBoundary'){
  if(!editable(s,a.x,a.y)||!editable(s,a.x+1,a.y)||a.y<10||a.y>20)return 'gateSite';
  const gate=d.items.find(item=>item.kind==='ticketGate');
  const state=draftState(s,d);
  if(!gateFits(topology(state,'passenger').walkable,a)||d.items.some(item=>item!==gate&&!isFloor(item.kind)&&
   (cells(item.kind,item.x,item.y).some(tile=>gateTile(a,tile))||
    waitingSeatCells(item).some(tile=>tile.x>=a.x&&tile.x<a.x+2&&Math.abs(tile.y-a.y)<=1))))return 'gateSite';
  if(gate)Object.assign(gate,a);
  else d.items.push({...a,id:d.nextId++,kind:'ticketGate'});
  arch.ticketBoundary=true;
  return;
 }
 if(tool==='zoneAccess'){
  const zone=arch.zones.find(z=>inZone(z,a.x,a.y));
  if(!zone)return 'selectZone';
  if(zoneAccess(zone.kind)!=='public')return 'staffZone';
  zone.access=action.access??'public';
  return;
 }
const x=Math.min(a.x,b.x),y=Math.min(a.y,b.y),w=Math.abs(a.x-b.x)+1,h=Math.abs(a.y-b.y)+1;const ps:Cell[]=[];if(tool==='warehouse')ps.push(a);else for(let j=y;j<y+h;j++)for(let i=x;i<x+w;i++)ps.push({x:i,y:j});
 const marking=tool==='zone'||tool==='eraseZone';
 if(ps.length>512||!ps.every(p=>editable(s,p.x,p.y)||marking&&p.x>=18&&p.x<66&&p.y>=22&&p.y<=Math.max(23,...s.rail.lanes.map(l=>l.row-2))))return 'outside';if(['wall','open','public','staff','porter','role'].includes(tool)&&w>1&&h>1)return 'line';
 if(tool==='zone'){if(!action.zone||!zoneKinds.includes(action.zone)||w*h<4)return 'zone';if(arch.zones.some(z=>z.x<x+w&&x<z.x+z.w&&z.y<y+h&&y<z.y+z.h))return 'overlap';arch.zones.push({id:Math.max(0,...arch.zones.map(z=>z.id))+1,kind:action.zone,x,y,w,h,...(action.access&&zoneAccess(action.zone)==='public'?{access:action.access}:{})});return;}
 if(tool==='eraseZone'){arch.zones=arch.zones.filter(z=>!inZone(z,a.x,a.y));return;}
 if(tool==='warehouse'){arch.warehouse={...a};return;}
 if(tool==='roof'||tool==='unroof'){for(const p of ps){const k=cellKey(p.x,p.y),v=tool==='roof';if(roofAt({...s.progress,architecture:arch},p.x,p.y)!==v){arch.roof[k]=v;if(v)d.cost+=20;}}return;}
 if(tool==='floor'){const k=action.floor??'floorA';if(!isFloor(k))return 'floor';for(const p of ps){const old=d.items.find(i=>isFloor(i.kind)&&i.x===p.x&&i.y===p.y);if(old?.kind===k)continue;if(old){old.kind=k;delete old.variant;}else d.items.push({id:d.nextId++,kind:k,x:p.x,y:p.y});d.cost+=catalog[k].cost;if(k!=='floorPaving'&&!roofAt({...s.progress,architecture:arch},p.x,p.y))arch.roof[cellKey(p.x,p.y)]=true;}return;}
 const surface:Surface=tool==='role'?`role:${action.role??'porter'}`:tool;
 const intersects=d.items.filter(i=>!isFloor(i.kind)&&cells(i.kind,i.x,i.y).some(p=>ps.some(q=>q.x===p.x&&q.y===p.y)));if(intersects.some(i=>!isStructure(i.kind)&&i.kind!=='doorway'))return 'occupied';if(intersects.some(i=>cells(i.kind,i.x,i.y).some(p=>!ps.some(q=>q.x===p.x&&q.y===p.y))))return 'whole';
 d.items=d.items.filter(i=>!intersects.includes(i));for(const p of ps){const old=shellCell({...s.progress,architecture:arch},p.x,p.y);if(old===surface&&!intersects.length)continue;arch.shell[cellKey(p.x,p.y)]=surface;d.cost+=surface==='wall'?70:surface==='open'?0:50;}return;
}
export function planAction(s:State,d:Draft,action:PlanAction):string|undefined{const next=structuredClone(d);const err=editDraft(s,next,action);if(err)return err;next.cost=0;for(const [k,v] of Object.entries(next.architecture.shell)){const [x,y]=k.split(',').map(Number);if(v!==shellCell(s.progress,x,y))next.cost+=v==='wall'?70:v==='open'?0:50;}for(const [k,v] of Object.entries(next.architecture.roof)){const [x,y]=k.split(',').map(Number);if(v&&!roofAt(s.progress,x,y))next.cost+=20;}for(const i of next.items.filter(i=>isFloor(i.kind)))if(!s.items.some(a=>a.x===i.x&&a.y===i.y&&a.kind===i.kind))next.cost+=catalog[i.kind].cost;if(next.items.some(i=>i.kind==='ticketGate')&&!s.items.some(i=>i.kind==='ticketGate'))next.cost+=catalog.ticketGate.cost;Object.assign(d,next);return;}
export function draftState(s:State,d:Draft):State{return {...s,items:d.items,nextId:d.nextId,progress:{...s.progress,architecture:d.architecture}};}
export const required:Partial<Record<ZoneKind,string[]>>={waiting:['bench','premiumBench','waitingSeat','waitingSeatRow'],premium:['lounge','premiumBench'],staff:['staffRest'],security:['securityPost'],dispatch:['dispatchDesk'],workshop:['workshopDesk'],clinic:['clinic'],food:['diningTable','cafe','restaurant','bakery'],toilet:['toilet'],information:['infoDesk','platformBoard','informationKiosk']};
export function validateDraft(s:State,d:Draft):string[]{
 const errors=new Set<string>();
 const n=draftState(s,d);
 if(d.cost>s.money)errors.add('funds');
 const publicNav=topology(n);
 const ticketBoundary=!!d.architecture.ticketBoundary;
 const passengerNav=ticketBoundary?topology(n,'passenger'):publicNav;
 const staffNav=topology(n,'allStaff'),porterNav=topology(n,'porter');
 const pub=reachable(publicNav,entrance),passenger=ticketBoundary?reachable(passengerNav,entrance):pub;
 const staff=reachable(staffNav,entrance),porter=reachable(porterNav,entrance);
 const has=(r:Set<number>,p:Cell)=>r.has(p.y*84+p.x);
 const gates=n.items.filter(a=>a.kind==='ticketGate');
 if(ticketBoundary){
  const gate=gates[0];
  if(gates.length!==1||!gate||!gateFits(passengerNav.walkable,gate))errors.add('gate');
  else if(![gate.x,gate.x+1].every(x=>has(pub,{x,y:gate.y-1})
    &&has(passenger,{x,y:gate.y+1})&&!has(pub,{x,y:gate.y+1})))errors.add('gateBoundary');
  for(const lane of n.rail.lanes.filter(l=>l.platform)){
   const y=lane.row-2,start=Math.floor(platformStart(lane));
   const stops=Array.from({length:lane.platform},(_,i)=>({x:start+i,y})).filter(passengerNav.walkable);
   if(!stops.length||stops.some(p=>!has(passenger,p)))errors.add('platformExit:'+lane.id);
   if(stops.some(p=>has(pub,p)))errors.add('platformBypass:'+lane.id);
  }
 }else if(!has(pub,{x:40,y:23})&&!has(pub,{x:41,y:23}))errors.add('platform');
 const q=warehousePoint(n.progress);
 if(!has(porter,q))errors.add('warehouseAccess');
 if(customWarehouse(n.progress)&&warehouseCells(n.progress,n.commerce.capacity).some(p=>!editable(s,p.x,p.y)||(!!shellCell(n.progress,p.x,p.y)&&shellCell(n.progress,p.x,p.y)!=='open')||n.items.some(i=>!isFloor(i.kind)&&cells(i.kind,i.x,i.y).some(c=>c.x===p.x&&c.y===p.y))))errors.add('warehouseSpace');
 for(const a of n.items){
  if(a.kind==='ticketMachine'){
   const front=ticketMachineApproach(a);
   if(front.y>=20||!has(pub,front))errors.add((ticketBoundary?'publicTicket:':'facility:')+a.id);
  }
  if((a.kind==='platformBoard'||a.kind==='informationKiosk')&&!has(a.kind==='platformBoard'?passenger:pub,platformBoardApproach(a)))errors.add('facility:'+a.id);
  if(a.kind==='ticketGate'&&(!gateFits(passengerNav.walkable,a)||n.items.some(item=>waitingSeatCells(item).some(tile=>Math.abs(tile.y-a.y)<=1&&tile.x>=a.x&&tile.x<a.x+2))))errors.add('facility:'+a.id);
  if(isFloor(a.kind)||isStructure(a.kind)||a.kind==='doorway')continue;
  const publicKinds=['ticket','cafe','market','restaurant','bakery','flower','souvenir','news','vendingDecor','toilet','clinic','lounge','lockerSmall','lockerDecor','lockerLarge','infoDesk','bench','premiumBench','diningTable','waitingSeat','waitingSeatRow'];
  if(publicKinds.includes(a.kind)){
   const f=catalog[a.kind];
   const points=[{x:a.x-1,y:a.y},{x:a.x+f.w,y:a.y},{x:a.x,y:a.y+f.h},{x:a.x+1,y:a.y+f.h}].map(p=>({x:Math.floor(p.x),y:Math.floor(p.y)}));
   const service=serviceCell(a,passengerNav);
   const assigned=d.architecture.zones.find(z=>z.access&&inZone(z,a.x,a.y))?.access;
   const target=assigned==='public'?pub:passenger;
   const accessible=(p:Cell)=>has(target,p)&&(assigned!=='ticket'||!has(pub,p));
   if(a.kind==='ticket'){
    if(!points.some(p=>has(pub,p))||ticketBoundary&&!has(pub,{x:a.x+1,y:a.y+2}))errors.add((ticketBoundary?'publicTicket:':'facility:')+a.id);
   }else if(isStationService(a.kind)){
    for(let i=0;i<serviceVisitSlots(a.kind);i++){
     const g=servicePoint(a,i,passengerNav);
     if(!g||!accessible(g))errors.add('facility:'+a.id);
    }
   }else if(['bench','premiumBench','diningTable','waitingSeat','waitingSeatRow'].includes(a.kind)){
    if(!points.some(accessible))errors.add('facility:'+a.id);
   }else if(!service||!accessible(service))errors.add('facility:'+a.id);
   if(['cafe','market','restaurant','bakery','flower','souvenir','news','vendingDecor'].includes(a.kind)){
    const g=serviceCell(a,porterNav);
    if(!g||!has(porter,g))errors.add('delivery:'+a.id);
   }
  }
  for(const role of facilityRoles(n,a.id)){
   const t=topology(n,role),r=reachable(t,entrance),g=staffSpot(a,{...t,path:()=>undefined},role);
   if(!g||!has(r,g))errors.add('staffFacility:'+a.id);
  }
 }
 for(const z of d.architecture.zones){
  const kinds=required[z.kind];
  if(kinds&&!n.items.some(i=>kinds.includes(i.kind)&&inZone(z,i.x,i.y)))errors.add('zoneFixture:'+z.id);
  if(z.kind==='warehouse'&&(!inZone(z,q.x,q.y)||customWarehouse(n.progress)&&warehouseCells(n.progress,n.commerce.capacity).some(p=>!inZone(z,p.x,p.y))))errors.add('zoneWarehouse:'+z.id);
  const role=zoneAccess(z.kind);
  if(role!=='public'){
   let closed=true,door=false;
   for(let y=z.y;y<z.y+z.h;y++)for(let x=z.x;x<z.x+z.w;x++){
    if(x!==z.x&&x!==z.x+z.w-1&&y!==z.y&&y!==z.y+z.h-1)continue;
    const surface=shellCell(n.progress,x,y);
    const wall=n.items.some(i=>isStructure(i.kind)&&cells(i.kind,i.x,i.y).some(c=>c.x===x&&c.y===y));
    const opening=n.items.some(i=>i.kind==='doorway'&&cells(i.kind,i.x,i.y).some(c=>c.x===x&&c.y===y));
    if(surface==='wall'||wall)continue;
    if(surface&&surface!=='open'||opening){door=true;continue;}
    closed=false;
   }
   if(!closed||!door)errors.add('zoneEnclosure:'+z.id);
  }
  const r=role==='public'?passenger:z.kind==='warehouse'?porter:staff;
  let ok=false;
  for(let y=z.y;y<z.y+z.h;y++)for(let x=z.x;x<z.x+z.w;x++){
   const p={x,y};
   if(!has(r,p))continue;
   ok=true;
   if(z.access==='ticket'&&has(pub,p))errors.add('ticketZone:'+z.id);
   if(z.access==='public'&&!has(pub,p))errors.add('publicZone:'+z.id);
  }
  if(!ok)errors.add('zoneAccess:'+z.id);
  if(z.access==='ticket'&&!ticketBoundary)errors.add('gate');
 }
 for(const p of s.passengers.people){
  const r=p.kind==='visitor'?pub:passenger;
  if(!has(r,p.pos))errors.add(p.kind==='visitor'?'visitor':'passenger');
 }
 for(const e of s.staff.employees)if((e.drivingUntil??0)<=s.minute){
  const nav=topology(n,e.role);
  if(!nav.walkable(e.pos)||!has(reachable(nav,entrance),e.pos))errors.add('employee');
 }
 for(const u of s.commerce.unloads??[])if(!has(porter,u.source))errors.add('freight');
 for(const delivery of s.commerce.deliveries)if(delivery.carrier===undefined&&delivery.picked&&!has(porter,delivery.pos))errors.add('freight');
 return [...errors];
}
export function commitDraft(s:State,d:Draft){if(validateDraft(s,d).length)return false;s.progress.architecture=structuredClone(d.architecture);s.items=structuredClone(d.items);s.nextId=d.nextId;s.money-=d.cost;for(const e of s.staff.employees)e.ready=false;return true;}
/** Merge identical contiguous row spans into rectangles for a shaped roof. */
export function shapedRoof(p:Progress){const out:{x:number,y:number,w:number,h:number}[]=[];for(let y=7;y<=21;y++){for(let x=0;x<84;){if(!roofAt(p,x,y)){x++;continue;}const start=x;while(x<84&&roofAt(p,x,y))x++;const w=x-start;const prev=out.find(r=>r.x===start&&r.w===w&&r.y+r.h===y);if(prev)prev.h++;else out.push({x:start,y,w,h:1});}}return out;}

export function warehouseFits(w:{progress?:Progress,items:{kind:string,x:number,y:number}[],staff?:{employees:{pos:Cell}[]},passengers?:{people:{pos:Cell}[]}},capacity:number){if(!customWarehouse(w.progress))return true;return warehouseCells(w.progress,capacity).every(p=>inLand(w.progress,p.x,p.y)&&p.y>=7&&p.y<=21&&(!shellCell(w.progress,p.x,p.y)||shellCell(w.progress,p.x,p.y)==='open')&&!w.items.some(i=>!isFloor(i.kind)&&cells(i.kind,i.x,i.y).some(c=>c.x===p.x&&c.y===p.y))&&!w.staff?.employees.some(e=>e.pos.x===p.x&&e.pos.y===p.y)&&!w.passengers?.people.some(e=>e.pos.x===p.x&&e.pos.y===p.y)&&(!w.progress?.architecture?.zones.some(z=>z.kind==='warehouse')||w.progress.architecture.zones.some(z=>z.kind==='warehouse'&&inZone(z,p.x,p.y))));}
