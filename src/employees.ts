import {warehousePoint} from './architecture.ts';
import {isFloor,isStructure} from './catalog.ts';
import {footprint} from './catalog.ts';
import type {Cell,Navigation} from './commercial.ts';
export const roles=['ticket','cashier','cook','porter','cleaner','security','dispatcher','platform','information','driver','workshop','firstAid','gardener'] as const;
export type Role=typeof roles[number];
export type Exchange={kind:'break'|'train'|'guide';until:number;partner:number};
export type Employee={exchange?:Exchange;briefing?:number;mentor?:number,mentoredDay?:number,appearance?:string,name?:string,level?:number,bonus?:number,assignment?:'fixed'|'relief'|'auto',cover?:number,driverFleet?:number,drivingUntil?:number,completed?:number,id:number,role:Role,skill:number,xp:number,energy:number,wage:number,start:number,end:number,facility:number,zone:'hall'|'platform'|'all',pos:Cell,active:boolean,resting:boolean,ready?:boolean,activity?:"travel"|"service"|"patrol"|"clean"|"rest"|"carry"|"idle"|"off"};
export type Candidate={id:string,name:string,role:Role,skill:number,level:number,appearance?:string,cost:number};
export type Staff={washrooms?:Record<number,number>;briefed?:number;candidates?:Candidate[],candidateCycle?:number,bonusesPaid?:number,facilityFees?:Record<number,number>,facilityDays?:Record<number,number>,facilityRevenue?:number,facilityUses?:Record<string,number>,gardenCare?:Record<number,number>,gardensTended?:number,toiletDays?:Record<number,number>,employees:Employee[],nextId:number,auto:boolean,lastTick:number,litter:Cell[],cleaned:number,incidents:number,wages:number,utilities:number,toiletRevenue:number,toiletFees:Record<number,number>,charges:{day:number,wages:number,utilities:number,byFacility?:Record<number,{wages:number,utilities:number}>}[],bins?:Record<number,number>,emptied?:number,assisted?:number,prevented?:number,};
export type StaffWorld={progress?:import("./progression.ts").Progress,money:number,items:{id:number,kind:string,x:number,y:number,parent?:number}[],staff?:Staff,rail?:{lanes:{id:number,row:number,platform:number}[],fleet:{id:number,name:string}[]},commerce?:{capacity:number}};
export const jobKinds:Partial<Record<Role,string[]>>={ticket:['ticket'],cashier:['cafe','market','restaurant','bakery','flower','souvenir','news'],cook:['cafe','restaurant','bakery'],information:['infoDesk'],firstAid:['clinic'],gardener:['planter'],security:['securityPost'],dispatcher:['dispatchDesk'],workshop:['workshopDesk']};
export const baseWage=35;
export const roleLabel=(r:Role,lang:string)=>lang==='id'?({ticket:'Loket',cashier:'Kasir',cook:'Koki',porter:'Logistik',cleaner:'Kebersihan',security:'Keamanan',dispatcher:'Pengatur perjalanan',platform:'Petugas peron',information:'Informasi',driver:'Masinis',workshop:'Teknisi',firstAid:'Kesehatan',gardener:'Pertamanan'}[r]):({ticket:'Ticket clerk',cashier:'Cashier',cook:'Cook',porter:'Porter',cleaner:'Cleaner',security:'Security',dispatcher:'Dispatcher',platform:'Platform attendant',information:'Information',driver:'Driver',workshop:'Technician',firstAid:'First aid',gardener:'Gardener'}[r]);
const wageByRole:Record<Role,number>={ticket:25,cashier:25,cook:32,porter:30,cleaner:23,security:30,dispatcher:40,platform:28,information:25,driver:45,workshop:40,firstAid:38,gardener:25};
const firstNames=['Arman','Nadia','Bagas','Maya','Raka','Dimas','Laras','Bima','Sari','Fajar','Ratih','Hendra','Putri','Rani','Rizki','Ayu','Tari','Galih','Indra','Nisa','Bayu','Dewi','Danu','Intan'];
const lastNames=['Pratama','Lestari','Wijaya','Utama','Kirana','Saputra','Anindita','Nugraha','Permata','Santosa'];
const nameFor=(n:number)=>firstNames[n%firstNames.length]+' '+lastNames[Math.floor(n/firstNames.length)%lastNames.length];
export const staffName=(e:Employee)=>e.name??nameFor(e.id-1);
export const staffLevel=(e:Employee)=>Math.min(20,Math.max(1,e.level??1+Math.floor(e.xp/40)));
export const salaryBase=(role:Role,level:number)=>wageByRole[role]+(level-1)*3;
export function ensureWorkforce(s:Staff){for(const e of s.employees){e.name??=nameFor(e.id-1);e.level=staffLevel(e);if(e.bonus===undefined){e.bonus=Math.max(0,e.wage-salaryBase(e.role,e.level));e.wage=salaryBase(e.role,e.level)+e.bonus;}e.assignment??=e.facility?'relief':'auto';e.completed??=e.xp;}s.candidateCycle??=0;}
export function setBonus(w:StaffWorld,id:number,amount:number,once=false){const e=w.staff?.employees.find(e=>e.id===id);if(!e||!Number.isInteger(amount)||amount<0||amount>500)return false;if(once){if(w.money<amount)return false;w.money-=amount;e.energy=Math.min(100,e.energy+Math.min(20,amount/5));w.staff!.bonusesPaid=(w.staff!.bonusesPaid??0)+amount;w.staff!.wages+=amount;w.staff!.charges.push({day:Math.floor(w.staff!.lastTick/1440),wages:amount,utilities:0,...(e.facility>0?{byFacility:{[e.facility]:{wages:amount,utilities:0}}}:{})});}else{e.bonus=amount;e.wage=salaryBase(e.role,staffLevel(e))+amount;}return true;}
const looks:Partial<Record<Role,string[]>>={dispatcher:['station_master'],cook:['cafe_worker'],platform:['conductor'],porter:['luggage_officer'],workshop:['electrician','train_inspector'],information:['customer_service']};
export function candidates(w:StaffWorld){const s=w.staff;if(!s)return [];if(!s.candidates){s.candidates=roles.flatMap((role,i)=>[1,3,5].map((level,j)=>{const n=(s.candidateCycle??0)*39+i*3+j;const choices=looks[role]??[];return {id:`${s.candidateCycle??0}-${i}-${j}`,name:nameFor(n+25),role,level,skill:25+j*20,cost:[80,160,280][j],appearance:j&&choices.length?choices[(j-1)%choices.length]:undefined};}));}return s.candidates;}
export function refreshCandidates(w:StaffWorld){if(!w.staff||w.money<60)return false;w.money-=60;w.staff.candidateCycle=(w.staff.candidateCycle??0)+1;delete w.staff.candidates;candidates(w);return true;}
export const warehouseFacility=-1;
export const platformFacility=(lane:number)=>-100-lane;
export function facilityRoles(w:StaffWorld,id:number):Role[]{if(id===warehouseFacility)return ['porter'];if(id<-100&&w.rail?.lanes.some(l=>platformFacility(l.id)===id&&l.platform))return ['platform'];const a=w.items.find(a=>a.id===id);return a?roles.filter(r=>jobKinds[r]?.includes(a.kind)):[];}
export function jobSlots(w:StaffWorld,id:number,role:Role){if(!facilityRoles(w,id).includes(role))return 0;if(id===warehouseFacility)return Math.max(1,Math.floor((w.commerce?.capacity??300)/100));if(role==='cashier'||role==='cook')return 1+Math.floor(w.items.filter(a=>a.parent===id&&a.kind==='shopModule').length/2);if(role==='security'||role==='workshop')return 2;return 1;}
export function staffFacilities(w:StaffWorld,role:Role){return [...w.items.filter(a=>facilityRoles(w,a.id).includes(role)).map(a=>a.id),...(role==='porter'?[warehouseFacility]:[]),...(role==='platform'?(w.rail?.lanes??[]).filter(l=>l.platform).map(l=>platformFacility(l.id)):[])];}
export const effectiveFacility=(e:Employee)=>e.cover??e.facility;
export function assignStaff(w:StaffWorld,id:number,facility:number,mode:NonNullable<Employee['assignment']>){const e=w.staff?.employees.find(e=>e.id===id);if(!e||!['fixed','relief','auto'].includes(mode)||facility!==0&&!facilityRoles(w,facility).includes(e.role))return false;e.facility=facility;e.assignment=mode;delete e.cover;e.ready=false;return true;}
export function recruit(w:StaffWorld,id:string,facility=0){const s=w.staff,c=candidates(w).find(c=>c.id===id);if(!s||!c||s.employees.length>=100||w.money<c.cost||facility&&!facilityRoles(w,facility).includes(c.role))return false;w.money-=c.cost;const e=create(s.nextId++,c.role,facility);Object.assign(e,{name:c.name,appearance:c.appearance,level:c.level,skill:c.skill,wage:salaryBase(c.role,c.level),bonus:0,start:6,end:14,assignment:facility?'relief':'auto'});if(c.role==='porter')e.pos={...warehousePoint(w.progress)};s.employees.push(e);s.candidates=s.candidates!.filter(a=>a.id!==id);return true;}
export function setDriverFleet(w:StaffWorld,id:number,fleet:number){const e=w.staff?.employees.find(e=>e.id===id&&e.role==='driver');if(!e||fleet!==0&&!w.rail?.fleet.some(f=>f.id===fleet))return false;e.driverFleet=fleet;return true;}

const create=(id:number,role:Role,facility=0):Employee=>({id,role,name:nameFor(id-1),level:1,assignment:facility?'relief':'auto',bonus:Math.max(0,baseWage-salaryBase(role,1)),completed:0,skill:45,xp:0,energy:100,wage:Math.max(baseWage,salaryBase(role,1)),start:0,end:24,facility,zone:'all',pos:role==='porter'?{x:63,y:10}:{x:40,y:10},active:true,resting:false});
export function initialStaff(minute:number,items:StaffWorld['items']):Staff{const employees:Employee[]=[];const push=(r:Role,id=0)=>employees.push(create(employees.length+1,r,id));for(const a of items)for(const r of ['ticket','cashier','cook'] as const)if(jobKinds[r]!.includes(a.kind))push(r,a.id);for(const r of ['porter','cleaner','security','dispatcher','platform','information','driver','workshop'] as const)push(r);return {candidateCycle:0,employees,nextId:employees.length+1,auto:true,lastTick:Math.floor(minute),litter:[],cleaned:0,incidents:0,wages:0,utilities:0,toiletRevenue:0,toiletFees:{},charges:[]};}
export const onShift=(e:Employee,now:number)=>{const h=(now%1440)/60;return e.start<e.end?h>=e.start&&h<e.end:e.start>e.end?h>=e.start||h<e.end:false;};
export function hire(w:StaffWorld,role:Role,skill=45){const s=w.staff;if(!s||!roles.includes(role)||!Number.isInteger(skill)||skill<20||skill>80||w.money<100||s.employees.length>=100)return false;w.money-=100;const e=create(s.nextId++,role);e.skill=skill;s.employees.push(e);return true;}
export function configure(w:StaffWorld,id:number,patch:Pick<Employee,'wage'|'start'|'end'|'facility'|'zone'>){const e=w.staff?.employees.find(e=>e.id===id);if(!e||!Number.isInteger(patch.wage)||patch.wage<1||patch.wage>650||!Number.isInteger(patch.start)||patch.start<0||patch.start>23||!Number.isInteger(patch.end)||patch.end<0||patch.end>24||!['hall','platform','all'].includes(patch.zone)||patch.facility!==0&&!facilityRoles(w,patch.facility).includes(e.role))return false;Object.assign(e,patch);e.bonus=Math.max(0,e.wage-salaryBase(e.role,staffLevel(e)));delete e.cover;e.ready=false;return true;}
export function dismiss(w:StaffWorld,id:number){const s=w.staff;const e=s?.employees.find(e=>e.id===id);if(!s||!e||w.money<e.wage||e.drivingUntil!==undefined&&e.drivingUntil>s.lastTick)return false;w.money-=e.wage;s.wages+=e.wage;s.charges.push({day:Math.floor(s.lastTick/1440),wages:e.wage,utilities:0,...(e.facility>0?{byFacility:{[e.facility]:{wages:e.wage,utilities:0}}}:{})});s.employees=s.employees.filter(e=>e.id!==id);return true;}
export function worker(w:StaffWorld,role:Role,now:number,facility=0){return w.staff?.employees.filter(e=>e.role===role&&onShift(e,now)&&!e.resting&&e.energy>=20&&(!facility||effectiveFacility(e)===facility)).sort((a,b)=>b.skill-a.skill)[0];}
export function productivity(w:StaffWorld,role:Role,now:number,facility=0){if(!w.staff)return 1;const ready=w.staff.employees.filter(e=>e.role===role&&onShift(e,now)&&!e.resting&&e.energy>=20&&(!facility||effectiveFacility(e)===facility)&&e.ready===true);const factor=(e:Employee)=>Math.max(.35,Math.min(2,(.75+e.skill/180)*Math.sqrt(e.wage/baseWage)*(.65+e.energy/285)));if(ready.length&&facility&&(role==='cook'||role==='cashier'))return ready.slice(0,Math.max(1,jobSlots(w,facility,role))).reduce((n,e)=>n+factor(e),0);const e=ready.sort((a,b)=>b.skill-a.skill)[0]??worker(w,role,now,facility);return e?factor(e):0;}
// Arrival-gated service is used by live NPC interactions. Direct management commands retain their existing contract.
export function presentWorkers(w:StaffWorld,role:Role,now:number,facility:number){return (w.staff?.employees.filter(e=>e.role===role&&onShift(e,now)&&!e.resting&&e.energy>=20&&effectiveFacility(e)===facility&&e.ready===true)??[]).sort((a,b)=>b.skill-a.skill||a.id-b.id).slice(0,jobSlots(w,facility,role));}
export function individualProductivity(e:Employee){return Math.max(.35,Math.min(2,(.75+e.skill/180)*Math.sqrt(e.wage/baseWage)*(.65+e.energy/285)));}
export function presentWorker(w:StaffWorld,role:Role,now:number,facility=0){return w.staff?.employees.filter(e=>e.role===role&&onShift(e,now)&&!e.resting&&e.energy>=20&&(!facility||effectiveFacility(e)===facility)&&e.ready===true).sort((a,b)=>b.skill-a.skill)[0];}
export function credit(e:Employee){e.energy=Math.max(0,e.energy-.6);e.xp++;e.completed=(e.completed??0)+1;if(e.xp%40===0&&staffLevel(e)<20){e.level=Math.min(20,staffLevel(e)+1);e.skill=Math.min(100,e.skill+1);e.wage=salaryBase(e.role,e.level)+(e.bonus??0);}if(e.energy<20)e.resting=true;}
export function work(w:StaffWorld,role:Role,now:number,facility=0){const e=presentWorker(w,role,now,facility)??worker(w,role,now,facility);if(e)credit(e);}
export function staffedShop(w:StaffWorld,id:number,now:number,needsCook=false){return !w.staff||!needsCook&&w.items.some(a=>a.id===id&&a.kind==='vendingDecor')||!!worker(w,'cashier',now,id)&&(!needsCook||!!worker(w,'cook',now,id));}
const same=(a:Cell,b:Cell)=>a.x===b.x&&a.y===b.y;
const dist=(a:Cell,b:Cell)=>Math.abs(a.x-b.x)+Math.abs(a.y-b.y);
export const inZone=(e:Employee,p:Cell)=>e.zone==='all'||(e.zone==='hall'?p.y<21:p.y>=21);
export function staffSpot(a:StaffWorld['items'][number],nav:Pick<Navigation,'walkable'>,role:Role):Cell|undefined{const x=Math.floor(a.x),y=Math.floor(a.y),f=footprint(a.kind);const spots=role==='cook'?[{x:x+f.w,y:y+f.h-1},{x:x+f.w,y:y+f.h},{x:x-1,y:y+1}]:[{x:x-1,y:y+1},{x:x,y:y-1},{x:x+f.w,y:y+1},{x:x,y:y+f.h}];return spots.find(nav.walkable);}
export function binCapacity(kind:string){return kind==='recyclingDecor'?12:kind==='bin'?6:0;}
export function tickStaff(w:StaffWorld,now:number,baseNav:Navigation,people:{id:number,pos:Cell,satisfaction:number,phase?:string}[],roleNav?:(role:Role)=>Navigation){const nav=baseNav;const s=w.staff;if(!s)return;s.lastTick=now;s.bins??={};s.emptied??=0;s.assisted??=0;s.prevented??=0;const bins=w.items.filter(a=>binCapacity(a.kind)>0);for(const id of Object.keys(s.bins))if(!bins.some(a=>a.id===Number(id)))delete s.bins[Number(id)];
 const gardenClaims=new Set<number>();const serviceClaims=new Set<string>();const restClaims=new Set<string>();
 // Primary assignments occupy slots first; only unassigned/automatic staff may cover a gap.
 const eligible=(e:Employee)=>onShift(e,now)&&!e.resting&&e.energy>=20;
 for(const e of s.employees){if(e.driverFleet&&w.rail&&!w.rail.fleet.some(f=>f.id===e.driverFleet))e.driverFleet=0;if(e.facility&&!facilityRoles(w,e.facility).includes(e.role))e.facility=0;delete e.cover;if(e.energy<20)e.resting=true;}
 const claims=new Map<string,number>();
 const claim=(id:number,r:Role)=>{const k=`${id}:${r}`;const n=claims.get(k)??0;if(n>=jobSlots(w,id,r))return false;claims.set(k,n+1);return true;};
 for(const e of [...s.employees].sort((a,b)=>Number(a.assignment==='auto')-Number(b.assignment==='auto')||a.id-b.id))if(e.facility&&eligible(e)){if(!claim(e.facility,e.role))e.cover=0;}
 for(const e of s.employees)if(eligible(e)&&s.auto&&(e.assignment??'auto')==='auto'&&!effectiveFacility(e)){const id=staffFacilities(w,e.role).find(id=>!s.employees.some(o=>o.role===e.role&&o.facility===id&&o.assignment==='fixed')&&claim(id,e.role));if(id!==undefined){if(!e.facility&&!s.employees.some(o=>o!==e&&o.facility===id&&o.role===e.role))e.facility=id;else e.cover=id;}}
 function restSpot(e:Employee,nav:Navigation){for(const kind of ['staffRest','bench']){const sites=w.items.filter(a=>a.kind===kind).sort((a,b)=>dist(a,e.pos)-dist(b,e.pos));for(const a of sites){for(const g of [staffSpot(a,nav,'ticket'),{x:Math.floor(a.x)+1,y:Math.floor(a.y)+1}]){if(!g)continue;const key=`${g.x}:${g.y}`;if(!restClaims.has(key)&&nav.walkable(g)&&nav.path(e.pos,g)!==undefined){restClaims.add(key);return {g,rate:kind==='staffRest'?1.4:.6};}}}}const g=[{x:40,y:11},{x:40,y:12},{x:41,y:12}].find(p=>nav.walkable(p)&&nav.path(e.pos,p)!==undefined);return {g,rate:.25};}

 for(const e of s.employees){const nav=roleNav?.(e.role)??baseNav;e.active=onShift(e,now);e.ready=false;
 let goal:Cell|undefined;let wash:number|undefined;let binId:number|undefined;let a=w.items.find(a=>a.id===effectiveFacility(e));
 if((e.drivingUntil??0)>now){e.activity='travel';continue;}
 const exit={x:40,y:8};
 if(!e.active&&e.energy>=95&&nav.walkable(exit)&&nav.path(e.pos,exit)!==undefined){
  goal=exit;e.activity=same(e.pos,exit)?'off':'travel';
 }else if(!e.active||e.resting){const rest=restSpot(e,nav);goal=rest.g;e.activity='rest';if(goal&&same(e.pos,goal)){e.energy=Math.min(100,e.energy+rest.rate);if(e.energy>=80)e.resting=false;}}
 else if(e.role==='gardener'&&s.auto&&e.assignment!=='fixed'){const picks=w.items.filter(p=>p.kind==='planter'&&inZone(e,p)&&!gardenClaims.has(p.id)).map(p=>({p,g:staffSpot(p,nav,e.role),last:s.gardenCare?.[p.id]??-10000})).filter(p=>p.g&&nav.path(e.pos,p.g)!==undefined).sort((u,v)=>u.last-v.last||dist(u.p,e.pos)-dist(v.p,e.pos)||u.p.id-v.p.id);a=picks[0]?.p;if(a){gardenClaims.add(a.id);goal=staffSpot(a,nav,e.role);e.activity='service';}}
 else if(e.role==='porter'){e.activity='idle';continue;} // Commerce owns movement of the assigned porter, including return to warehouse.
 else if(e.role==='security'&&a&&now%40<12&&e.assignment!=='fixed'){
  goal=[{x:a.x+(e.id%2?4:-3),y:a.y+3},{x:40,y:14}].find(q=>nav.walkable(q)&&inZone(e,q));
  e.activity='patrol';
 }
 else if(a){const first=staffSpot(a,nav,e.role);const x=Math.floor(a.x),y=Math.floor(a.y),f=footprint(a.kind),modules=w.items.filter(m=>m.parent===a!.id&&m.kind==='shopModule');const choices=[first,...Array.from({length:f.w+modules.length},(_,i)=>({x:x+i,y:y+f.h})),{x:x+f.w+modules.length,y:y+1},{x:x,y:y-1}];goal=choices.find(p=>p&&nav.walkable(p)&&!serviceClaims.has(`${p.x}:${p.y}`)&&nav.path(e.pos,p)!==undefined);if(goal)serviceClaims.add(`${goal.x}:${goal.y}`);e.activity='service';}
 else if(e.role==='cleaner'){
  for(const item of w.items){
   if(item.kind!=='toilet'||!inZone(e,item)||(s.washrooms?.[item.id]??0)<4)continue;
   const g={x:item.x,y:item.y+2};
   if(nav.walkable(g)&&nav.path(e.pos,g)){goal=g;wash=item.id;e.activity='clean';break;}
  }
 if(!goal){const litter=s.litter.filter(p=>inZone(e,p)).sort((a,b)=>dist(a,e.pos)-dist(b,e.pos));goal=litter[0];if(!goal){const full=bins.filter(b=>(s.bins![b.id]??0)>=binCapacity(b.kind)&&inZone(e,b)).map(b=>({b,g:staffSpot(b,nav,e.role)})).filter(x=>x.g&&nav.path(e.pos,x.g)!==undefined).sort((a,b)=>dist(a.g!,e.pos)-dist(b.g!,e.pos))[0];if(full){goal=full.g;binId=full.b.id;}}e.activity=goal?'clean':'idle';}
 }
 else if(e.role==='security'||e.role==='platform'||e.role==='information'){const lane=w.rail?.lanes.find(l=>platformFacility(l.id)===effectiveFacility(e));const y=lane?lane.row-2:e.zone==='platform'||e.role==='platform'&&e.zone!=='hall'?23:15;goal={x:25+(Math.floor(now/20)+e.id*7)%30,y};if(!nav.walkable(goal))goal=[{x:40,y},{x:41,y},{x:42,y}].find(nav.walkable);e.activity='patrol';}
 else {goal={x:40+(e.id%4),y:12};e.activity='idle';}
 if(goal&&nav.walkable(goal)&&!same(e.pos,goal)){const path=nav.path(e.pos,goal);if(path?.length)e.pos=path[0];if(e.activity==='service')e.activity='travel';}
 if(e.active&&!e.resting&&goal&&same(e.pos,goal)&&a&&(e.activity==='service'||e.activity==='travel')){e.ready=true;e.activity='service';}
 // A seated ticket clerk can recover between waves. Busy desks still need relief.
 if(e.active&&e.ready&&now%1440>=e.start*60&&now%1440<e.start*60+45&&e.briefing!==Math.floor(now/1440)
    &&w.items.some(i=>i.kind==='staffRest')&&s.employees.some(other=>other!==e&&other.ready&&other.active&&!other.resting)){
   e.briefing=Math.floor(now/1440);s.briefed=(s.briefed??0)+1;e.energy=Math.min(100,e.energy+3);
 }
 if(e.ready&&e.role==='ticket'&&e.energy<90&&!people.some(p=>p.phase==='ticket')){
  e.energy=Math.min(90,e.energy+.12);
 }
 if(e.active&&e.role==='gardener'&&a&&e.ready&&now-(s.gardenCare?.[a.id]??-10000)>=30){(s.gardenCare??={})[a.id]=now;s.gardensTended=(s.gardensTended??0)+1;credit(e);}
 if(e.active&&e.role==='cleaner'&&!e.resting&&goal&&same(e.pos,goal)){if(wash!==undefined&&(s.washrooms?.[wash]??0)>=4){s.washrooms![wash]=0;s.cleaned++;credit(e);}else if(s.litter.some(p=>same(p,goal!))){s.litter=s.litter.filter(p=>!same(p,goal!));s.cleaned++;credit(e);}else if(binId!==undefined){s.bins[binId]=0;s.emptied++;credit(e);}}
 }
 // Catch up only when both employees are already on break. No duty is dropped.
 for(const e of s.employees)if(e.exchange&&now>=e.exchange.until)delete e.exchange;
 if(now%10===0){
  const resting=s.employees.filter(e=>e.active&&e.resting&&!e.exchange&&e.activity==='rest');
  for(const e of resting){
   const friend=resting.find(o=>o!==e&&!o.exchange&&dist(o.pos,e.pos)<=2);
   if(e.exchange||!friend)continue;
   for(const [a,b] of [[e,friend],[friend,e]]){
    a.exchange={kind:'break',partner:b.id,until:now+4};
    a.energy=Math.min(100,a.energy+1);
   }
  }
 }
 if(now%15===0){
  for(const junior of s.employees){
   const day=Math.floor(now/1440);
   if(junior.mentoredDay===day||!junior.active||!junior.ready)continue;
   const senior=s.employees.find(e=>e.role===junior.role&&e.ready&&e.active&&staffLevel(e)>staffLevel(junior)&&dist(e.pos,junior.pos)<=6);
   if(!senior)continue;
   junior.exchange={kind:'train',partner:senior.id,until:now+5};
   junior.mentor=senior.id;junior.mentoredDay=day;credit(junior);
  }
 }
 if(now%13===0&&people.length){const p=people[now%people.length];const b=bins.filter(a=>dist(a,p.pos)<=4&&(s.bins![a.id]??0)<binCapacity(a.kind)).sort((a,b)=>dist(a,p.pos)-dist(b,p.pos))[0];if(b)s.bins[b.id]=(s.bins[b.id]??0)+1;else if(s.litter.length<80&&nav.walkable(p.pos)&&!s.litter.some(x=>same(x,p.pos)))s.litter.push({...p.pos});}
 if(now%30===0){const plants=w.items.filter(a=>a.kind==='planter'&&(s.gardenCare?.[a.id]??-1000)>=now-90);for(const p of people)if(plants.some(a=>dist(a,p.pos)<=3))p.satisfaction=Math.min(100,p.satisfaction+1);}
 if(now%20===0)for(const p of people)if(s.litter.some(x=>dist(x,p.pos)<=2))p.satisfaction=Math.max(0,p.satisfaction-1);
 if(now%30===0){for(const e of s.employees.filter(e=>e.role==='information'||e.role==='platform')){if(!onShift(e,now)||e.resting||e.energy<=10)continue;if(e.role==='information'&&e.facility&&!e.ready)continue;const p=people.find(p=>inZone(e,p.pos)&&dist(e.pos,p.pos)<=3&&p.satisfaction<95&&(e.role==='platform'?p.phase==='platform':p.phase==='ticket'||p.phase==='wait'));if(p){e.exchange={kind:'guide',partner:p.id,until:now+4};p.satisfaction=Math.min(100,p.satisfaction+1);s.assisted++;credit(e);}}}
 if(now%90===0&&people.length>12){const p=people[now%people.length];const guard=s.employees.find(e=>e.role==='security'&&onShift(e,now)&&!e.resting&&e.energy>=20&&inZone(e,p.pos)&&dist(e.pos,p.pos)<=8);if(guard){s.prevented++;credit(guard);}else{s.incidents++;for(const q of people.filter(q=>dist(q.pos,p.pos)<=4).slice(0,3))q.satisfaction=Math.max(0,q.satisfaction-3);}}
 if(now%1440===0){const wages=s.employees.reduce((n,e)=>n+e.wage,0),utilities=w.items.filter(a=>!isFloor(a.kind)&&!isStructure(a.kind)).length*2;w.money-=wages+utilities;s.wages+=wages;s.utilities+=utilities;const byFacility:Record<number,{wages:number,utilities:number}>={};const bucket=(id:number)=>byFacility[id]??={wages:0,utilities:0};for(const e of s.employees)if(e.facility>0)bucket(e.facility).wages+=e.wage;for(const a of w.items)if(!isFloor(a.kind)&&!isStructure(a.kind))bucket(a.parent??a.id).utilities+=2;s.charges.push({day:Math.floor(now/1440),wages,utilities,byFacility});}}
export function setToiletFee(w:StaffWorld,id:number,fee:number){if(!w.staff||!w.items.some(a=>a.id===id&&a.kind==='toilet')||!Number.isInteger(fee)||fee<0||fee>100)return false;w.staff.toiletFees[id]=fee;return true;}
