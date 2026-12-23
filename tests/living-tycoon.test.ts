import test from 'node:test';
import assert from 'node:assert/strict';
import {fresh,migrate} from '../src/state.ts';
import {beginTasks,collectReward} from '../src/task-book.ts';
import {nextWaveGoal} from '../src/event-time.ts';
import {studyWalk} from '../src/walk-study.ts';
import {dropOff,walkFromKerb} from '../src/kerb.ts';
import {topology,findPath,type Cell,type Passenger} from '../src/passengers.ts';
import {holdConnection} from '../src/railway.ts';
import {orderBasket,quote,tickCommerce,warehouseUsed,inventoryValue} from '../src/commercial.ts';
import {scheduleSupply} from '../src/regional.ts';
import {settleDistricts,localDemand,marketVisit} from '../src/districts.ts';
import {startProject} from '../src/city-projects.ts';
import {acceptFavour,recordRegular,type Regular} from '../src/regulars.ts';
import {choosePact,activePact,networkDemand} from '../src/league.ts';
import {challengeAvailable,prepareTraffic,tickTraffic,windowFor} from '../src/through-traffic.ts';

function station(){
 const s=fresh();
 s.progress.level=2;
 beginTasks(s);
 return s;
}
function rider():Passenger{
 return {id:1,appearance:'casual_man',kind:'departure',personality:'relaxed',destination:'Kirana',
  serviceId:1,scheduled:600,phase:'ticket',pos:{x:40,y:8},prev:{x:40,y:8},dir:'south',path:[],
  routeVersion:'',ticket:false,paid:0,serviceProgress:0,satisfaction:85,hunger:20,thirst:20,
  fatigue:50,budget:15,emotion:'waiting',seated:false,walked:false,spawned:520};
}

test('wave clock skips services already spawning and ignores non-stopping trains',()=>{
 const s=station(),v=s.rail.services[0];
 s.rail.services=[v,{...v,id:2,minute:500,pass:true}];
 const goal=nextWaveGoal(s);
 assert.equal(goal?.at,1440+v.minute-84);
 v.enabled=false;
 assert.equal(nextWaveGoal(s),undefined);
});

test('preview counts congestion, compares walks and leaves the real desk in place',()=>{
 const s=station(),desk=s.items.find(i=>i.kind==='ticket')!;
 const before=structuredClone(s.items);
 const path=studyWalk(s,desk)!;
 assert.ok(path.approach.length&&path.onward.length);
 s.passengers.people=[rider(),rider()].map((p,i)=>({...p,id:i,pos:path.approach[0]}));
 assert.ok(studyWalk(s,desk)!.hot>0);
 assert.equal(studyWalk(s,{...desk,x:-20}),undefined);
 assert.deepEqual(s.items,before);
});

test('early kerb passengers walk together to the entrance before seeking tickets',()=>{
 for(const id of [1,2,3]){
  const p={...rider(),id};
  dropOff(p,63);assert.equal(p.vehicle,undefined);
  dropOff(p,80);assert.equal(Math.abs(p.pos.x-40),4);
  for(let m=520;m<=524;m++){
   assert.ok(walkFromKerb(p,m));
   assert.equal(Math.abs(p.pos.x-40),524-m);
  }
  assert.equal(p.phase,'ticket');
  assert.ok(!walkFromKerb(p,525));
 }
});

test('a single connection hold survives saving and never changes the next service',()=>{
 const s=station(),v=s.rail.services[0],original=v.dwell;
 s.rail.trips.push({id:8,lane:1,scheduled:360,phase:'stopped',since:360,service:v});
 assert.ok(holdConnection(s.rail,8));
 assert.equal(v.dwell,original);
 const saved=migrate(JSON.parse(JSON.stringify(s)))!;
 assert.equal(saved.rail.trips[0].service.dwell,original+3);
 assert.ok(!holdConnection(saved.rail,8));
});

test('truck purchase is atomic and reserved goods transfer once, with freight in unit cost',()=>{
 const s=station(),supplier='sentana',sku='water';
 const line={supplier,sku,qty:16},cash=s.money;
 const cost=16*(quote(supplier,sku,s.minute)+2);
 assert.ok(!orderBasket(s,[line,line],true));
 assert.equal(s.money,cash);
 assert.ok(orderBasket(s,[line],true));
 assert.equal(s.money,cash-cost);
 const copy=migrate(JSON.parse(JSON.stringify(s)))!,c=copy.commerce;
 const reserved=warehouseUsed(c),value=inventoryValue(c);
 const at=s.minute+90;
 scheduleSupply(copy,at);
 assert.equal(c.orders[0].trip,undefined);
 const t=topology(copy),nav={...t,path:(a:Cell,b:Cell)=>findPath(t,a,b)};
 tickCommerce(copy,at-1,nav);
 assert.equal(c.orders.length,1);
 tickCommerce(copy,at,nav);
 tickCommerce(copy,at+1,nav);
 assert.equal(c.orders.length,0);
 assert.equal(c.lastTruck,at);
 assert.equal(warehouseUsed(c),reserved);
 assert.equal(inventoryValue(c),value);
 assert.equal(copy.money,cash-cost);
});

test('local businesses require consecutive days and can reopen',()=>{
 const s=station();
 startProject(s,'commuter');
 const city=s.progress.book!.city!,plan=city.districts!;
 for(let day=1;day<=6;day++){
  const good=day<=2||day>=5;
  s.minute=day*1440;
  s.progress.performance=[{day,boarded:good?25:0,missed:0,alighted:0,completed:good?4:0,delayed:0,
   cancelled:0,peakPeople:0,peakQueue:0,blockedSpawns:0,staffGapMinutes:0,minutes:1440}];
  s.commerce.ledger=[{day,units:good?12:0,sales:0,missed:0,procurement:0,upgrade:0}];
  settleDistricts(s,city);settleDistricts(s,city);
  const open=[2,3,6].includes(day);
  assert.equal(marketVisit(plan,730),open);
  assert.equal(localDemand(plan,480),open?1.03:1);
  assert.equal(localDemand(plan,720),open?1.03:1);
 }
 plan.levels.homes=plan.levels.market=plan.levels.junction=3;
 assert.equal(localDemand(plan,480),1.18);
 assert.equal(localDemand(plan,720),1.18);
 assert.equal(Array.from({length:1440},(_,i)=>i).filter(i=>marketVisit(plan,i)).length,6);
});

test('personal requests track distinct needs, allow expired retries and pay once',()=>{
 const s=station(),b=s.progress.book!,p=rider();
 const people:Regular[]=b.regulars=[0,1,2].map(()=>({to:'Kirana',minute:600,lastDay:0,rides:1,missed:0}));
 for(const [i,r] of people.entries()){
  p.regular=i;p.satisfaction=50;
  assert.ok(acceptFavour(r,0));assert.ok(!acceptFavour(r,50));
  recordRegular(s,p,'boarded',10080);
  assert.equal(r.favour!.count,0);
  assert.ok(acceptFavour(r,10081));
  recordRegular(s,p,'boarded',10100);
  assert.equal(r.favour!.count,i===0?1:0);
  p.satisfaction=85;p.experienceFlags={seat:i===2};
  recordRegular(s,p,'boarded',11540);
  recordRegular(s,p,'boarded',12980);
  assert.ok(r.favour!.done);assert.ok(!acceptFavour(r,30000));
 }
 assert.equal(b.bank,225);
 collectReward(s,'bank');
 assert.equal(b.bank,0);
});

test('weekly pact reserves no extra track and pays on the third cleared visit only',()=>{
 const s=station(),b=s.progress.book!;
 s.rail.services=[];
 const count=prepareTraffic(s).slots.length;
 assert.ok(choosePact(s,'challenge',0));assert.ok(!choosePact(s,'partner',0));
 for(let d=0;d<4;d++){
  s.minute=d*1440+360;
  const t=prepareTraffic(s);
  if(!d)assert.equal(t.slots.length,count);
  assert.equal(t.slots.filter(row=>row.operator).length,1);
  const slot=t.slots.find(row=>row.operator)!;
  const win=windowFor(slot);
  tickTraffic(s,s.minute=win.start);
  assert.equal(t.active[0]?.service.livery,'red_cream');
  tickTraffic(s,s.minute+=win.duration);
  assert.equal(slot.result,'done');
  assert.equal(b.bank,d>=2?180:0);
 }
 s.minute=10080;
 assert.equal(activePact(s),undefined);
 assert.ok(choosePact(s,'partner',1));
 assert.equal(networkDemand(s,b.pact!.city),1.08);
 assert.equal(networkDemand(s,'Elsewhere'),1);
});

test('fractional clock displays the next minute and whole-minute deadlines',()=>{
 const s=station();
 s.minute=360.9;
 s.rail.services=[{...s.rail.services[0],minute:445}];
 assert.equal(nextWaveGoal(s)?.at,361);
 assert.ok(orderBasket(s,[{supplier:'sentana',sku:'water',qty:2}],true));
 assert.equal(s.commerce.orders[0].due,450);
 const r:Regular={to:'Kirana',minute:445,lastDay:0,rides:1,missed:0};
 acceptFavour(r,s.minute);
 assert.equal(r.favour?.until,10440);
 s.minute=4*1440+360;
 assert.ok(challengeAvailable(s));
 s.minute=5*1440-1;
 assert.ok(!challengeAvailable(s));
});
