import test from 'node:test';
import assert from 'node:assert/strict';
import {fresh,build,migrate} from '../src/state.ts';
import {beginTasks} from '../src/task-book.ts';
import {settlement,settleDistricts,newDistrictPlan} from '../src/districts.ts';
import {startProject} from '../src/city-projects.ts';
import {seasonRate,prepareEvent} from '../src/season.ts';
import {demand,refreshOffers,acceptOffer} from '../src/regional.ts';
import {review,report} from '../src/reviews.ts';
import {standings} from '../src/league.ts';
import {tickFacilityVisit,setFacilityFee} from '../src/station-services.ts';
import {topology,findPath,type Passenger,type Cell} from '../src/passengers.ts';
import {initialRail,buyFleet,buyUnit,tickRail,expediteCheck,assign,type Wallet} from '../src/railway.ts';
import {tickStaff} from '../src/employees.ts';
import {activateDepot,layoutDepot,couplingPoses,startCoupling,unitReady} from '../src/depot.ts';
import {condition} from '../src/unit-care.ts';

function station(){
 const s=fresh();
 s.progress.level=2;
 beginTasks(s);
 return s;
}
function visitor():Passenger{
 return {id:3,appearance:'casual_man',kind:'visitor',personality:'relaxed',destination:'Station',
  serviceId:-1,scheduled:850,phase:'wait',pos:{x:27,y:16},prev:{x:27,y:16},dir:'south',path:[],
  routeVersion:'',ticket:true,paid:0,serviceProgress:0,satisfaction:85,hunger:20,thirst:20,
  fatigue:50,budget:15,emotion:'waiting',seated:false,walked:false,spawned:360};
}
for(const kind of ['atm','prayerRoom'] as const)test(kind+' charges the displayed fee once and frees the slot',()=>{
 const s=station(),p=visitor();
 assert.ok(build(s,kind,27,14));
 const id=s.items.at(-1)!.id,atm=kind==='atm',cash=s.money;
 assert.equal(setFacilityFee(s,id,3),atm);
 s.passengers.people=[p];
 const t=topology(s),nav={...t,path:(a:Cell,b:Cell)=>findPath(t,a,b)};
 const visit=(now:number)=>tickFacilityVisit(s,p,now,nav,undefined,false,()=>true);
 for(let i=0;i<(atm?2:7);i++)assert.ok(visit(720+i));
 assert.equal(visit(730),false);
 assert.equal(p.visit,undefined);
 assert.equal(s.staff.facilityUses?.[kind],1);
 assert.equal(s.money-cash,atm?3:0);
 assert.equal(p.budget,atm?62:15);
 assert.equal(p.fatigue,atm?50:38);
});
test('calendar limits, one payment per day, forecast surge and save recovery',()=>{
 const s=station();
 s.minute=1440+400;
 const money=s.money;
 assert.equal(seasonRate(s.progress,s.minute,false),.7);
 assert.equal(prepareEvent(s,0),false);
 assert.ok(prepareEvent(s,1));
 assert.equal(prepareEvent(s,1),false);
 assert.equal(s.money,money-60);
 const restored=migrate(structuredClone(s))!;
 assert.equal(seasonRate(restored.progress,s.minute,true),1);
 assert.equal(prepareEvent(restored,1),false);
 s.minute=3*1440+840;
 const city=s.regional.cities[0].name;
 const base=demand({...s,minute:s.minute-1},city);
 assert.ok(Math.abs(demand(s,city)-base*1.25)<1e-6);
 assert.ok(prepareEvent(s,3));
 assert.equal(seasonRate(s.progress,s.minute,false),1.4);
 assert.equal(seasonRate(s.progress,s.minute,true),1);
 assert.equal(seasonRate(s.progress,3*1440+1200,false),1);
});
const performance={day:1,boarded:150,missed:0,alighted:0,completed:8,delayed:0,cancelled:0,peakPeople:0,peakQueue:0,blockedSpawns:0,staffGapMinutes:0,minutes:1440};
test('growth respects housing and only settles a service day once',()=>{
 const s=station();
 assert.ok(startProject(s,'commuter'));
 const city=s.progress.book!.city!;
 const plan=city.districts=newDistrictPlan(s.minute);
 plan.residents=1590;
 s.progress.performance=[{...performance}];
 s.minute=1440;
 settleDistricts(s,city);
 assert.equal(plan.migration,10);
 assert.equal(settlement(plan).tier,1);
 settleDistricts(s,city);
 assert.equal(plan.migration,10);
 s.progress.performance.push({...performance,day:2,boarded:0,completed:0,missed:100});
 s.minute+=1440;
 settleDistricts(s,city);
 assert.equal(settlement(plan).tier,0);
});
test('comments use observed events, favour misses, and cap retained data',()=>{
 const {passengers:ps}=station(),p=visitor();
 p.events=[{at:360,reason:'seat'},{at:380,reason:'dirty_toilet'}];
 for(let t=381;t<425;t++)review(ps,p,t,'visited');
 assert.equal(ps.feedback?.[0].key,'dirty_toilet');
 review(ps,p,426,'missed');
 assert.equal(ps.feedback?.[0].key,'missed');
 assert.equal(ps.feedback?.length,40);
 p.missReason='platform_access';review(ps,p,428,'missed');
 assert.equal(ps.feedback?.[0].key,'platform_access');
});
test('league needs real activity, offers one usable premium contract per week and expires stale scores',()=>{
 const s=station();
 assert.equal(standings(s).eligible,false);
 s.passengers.reputationDays=[{day:0,count:100,sum:9900}];
 s.progress.performance=[{...performance}];
 assert.ok(standings(s).won);
 refreshOffers(s);
 const invitation=s.regional.offers.find(o=>o.specialEvent?.eventId==='league')!;
 assert.equal(invitation.specialEvent?.bonusMultiplier,1.25);
 assert.ok(acceptOffer(s,invitation.id));
 const copy=migrate(structuredClone(s))!;
 refreshOffers(copy);
 assert.equal(copy.regional.offers.some(o=>o.specialEvent?.eventId==='league'),false);
 assert.equal(report(copy.passengers,copy.progress,10080).qualified,false);
});
test('shunter stays reserved through the middle move and releases after transfer',()=>{
 const w:Wallet={money:100000,rail:initialRail(360)},r=w.rail;
 r.services=[];
 assert.ok(buyFleet(w,'Kenanga',['economy','business'],'green_gold'));
 assert.ok(buyUnit(w,'diesel_shunter','green_gold'));
 const d=activateDepot(r),f=r.fleet[0],b=layoutDepot(r).berths[0];
 assert.ok(startCoupling(w,f.id,{kind:'detach',unit:f.unitIds![1],slot:1}));
 const id=d.job!.coupling!.shunter!;
 assert.equal(unitReady(r,id),false);
 const positions=new Set<number>();
 for(let i=0;i<18;i++){
  const pose=couplingPoses(r,b,r.lastTick+.5).get(id)!;
  assert.ok(Number.isFinite(pose.x+pose.y+pose.angle));
  positions.add(pose.x);
  tickRail(w,r.lastTick+1);
 }
 assert.ok(positions.size>2);
 assert.ok(unitReady(r,id));
});
test('worn engine waits off platform, dispatch charges only once',()=>{
 const w:Wallet={money:100000,rail:initialRail(360)},r=w.rail;
 assert.ok(buyFleet(w,'Kenanga',['economy'],'green_gold'));
 const f=r.fleet[0];
 r.services=[];
 const engine=r.units!.find(u=>u.id===f.unitIds![0])!;
 engine.condition={...condition(engine),engine:29};
 const service={...initialRail(360).services[0],owner:'owned' as const,fleetId:f.id,cars:f.cars};
 r.trips=[{service,id:77,scheduled:370,lane:0,phase:'waiting',since:360}];
 tickRail(w,361);
 assert.equal(r.trips[0].inspection?.until,379);
 assert.equal(assign(w,77,1),false);
 const money=w.money;
 assert.ok(expediteCheck(w,77));
 assert.equal(expediteCheck(w,77),false);
 assert.equal(w.money,money-45);
 assert.equal(r.trips[0].inspection?.until,365);
 assert.equal(r.trips[0].lane,0);
});
test('clerks recover between waves and a cleaner services a busy washroom',()=>{
 const s=station();
 assert.ok(build(s,'toilet',27,14));
 const id=s.items.at(-1)!.id,t=topology(s);
 s.staff.washrooms={[id]:4};
 const nav={...t,path:(a:Cell,b:Cell)=>findPath(t,a,b)};
 const clerk=s.staff.employees.find(e=>e.role==='ticket')!;
 clerk.energy=55;
 for(let m=361;m<420;m++)tickStaff(s,m,nav,[]);
 assert.ok(clerk.energy>55);
 assert.equal(s.staff.washrooms[id],0);
 const energy=clerk.energy;
 tickStaff(s,420,nav,[{...visitor(),phase:'ticket'}]);
 assert.ok(clerk.energy<=energy);
});
