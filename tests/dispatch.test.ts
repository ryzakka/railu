import test from 'node:test';
import assert from 'node:assert/strict';
import {advance,freshGame,migrate,type State} from '../src/state.ts';
import {addLane,initialRail,laneSignal,setBypass,setPlatform,holdLane,trackFits} from '../src/railway.ts';
import {decideJob,priority,releaseMeeting,updateJob} from '../src/dispatch.ts';
import {accessFee,prepareTraffic,windowFor,type Slot} from '../src/through-traffic.ts';
import {crossingClosed,junctionPose,signalAspect,switchStart,switchLength} from '../src/junction.ts';
import {nextDepartureGoal} from '../src/event-time.ts';
import {liveBoardTimes} from '../src/train-board-times.ts';
import {neighbourhood} from '../src/diorama-layout.ts';

function station(withService=true){
 const s=freshGame();
 s.progress.level=2;
 addLane(s);
 assert.ok(setBypass(s.rail,2,true));
 if(withService)s.rail.services=[{...initialRail(360).services[0],minute:480}];
 advance(s,.5,1);
 return s;
}
function until(s:State,now:number){advance(s,(now-s.minute)/2,1);}

test('a confirmed priority request holds the local for a pass, settles once and does not spoil punctuality',()=>{
 const s=station(),r=s.rail,a=r.traffic!;
 const job=a.job!;
 assert.equal(job.at,505);
 assert.ok(decideJob(s,true));
 assert.ok(!decideJob(s,true));
 prepareTraffic(s,'quiet');
 assert.equal(a.slots.filter(slot=>slot.special).length,1);
 until(s,504);
 const local=r.trips[0],run=a.active[0];
 assert.equal(run.lane,2);
 assert.equal(run.through.approach,undefined);
 assert.equal(local.meeting?.kind,'pass');
 assert.equal(local.phase,'stopped');
 assert.equal(local.meeting?.until,508);
 assert.equal(liveBoardTimes(local,s.minute).departure,508);
 assert.equal(nextDepartureGoal(s)?.at,508);
 assert.equal(signalAspect(r,r.lanes[0],true),'red');
 const resumed=migrate(JSON.parse(JSON.stringify(s)))!;
 const income=a.income;
 until(resumed,508);
 assert.equal(resumed.rail.trips[0].phase,'leaving');
 until(resumed,527);
 assert.equal(resumed.rail.delayed,0);
 assert.equal(resumed.rail.completed,1);
 assert.equal(resumed.rail.traffic!.job!.status,'won');
 assert.equal(resumed.rail.traffic!.income,income+job.reward+accessFee(job.slot!));
 assert.equal(resumed.regional.operatorTrust[job.operator],51);
 const cash=resumed.money;
 updateJob(resumed,528);
 assert.equal(resumed.money,cash);
});

test('opposing service can meet or keep the planned time by player choice',()=>{
 for(const mode of ['auto','keep','release']){
  const s=station(),r=s.rail,a=r.traffic!;
  a.job!.slot!.east=false;
  a.meets=mode!=='keep';
  decideJob(s,true);
  until(s,502);
  const t=r.trips[0];
  if(mode==='keep')assert.equal(t.meeting,undefined);
  else assert.equal(t.meeting?.kind,'cross');
  if(mode==='release'){
   assert.ok(releaseMeeting(r,t));
   assert.ok(!releaseMeeting(r,t));
  }
  until(s,504);
  assert.equal(t.phase,mode==='auto'?'stopped':'leaving');
  until(s,508);
  assert.equal(t.phase,'leaving');
 }
});

test('declined and expired assignments create no extra train, reward or fine',()=>{
 for(const decline of [false,true]){
  const s=station(false),a=s.rail.traffic!,job=a.job!;
  const before=s.money;
  if(decline)assert.ok(decideJob(s,false));
  else updateJob(s,job.deadline);
  assert.equal(job.status,decline?'declined':'expired');
  assert.equal(a.slots.some(slot=>slot.special),false);
  assert.equal(s.money,before);
  assert.equal(decideJob(s,true),false);
 }
});

test('a dedicated track protects its turnout and can be restored only once clear',()=>{
 const s=station(false),r=s.rail,a=r.traffic!;
 assert.ok(!setBypass(r,1,true));
 assert.ok(!setPlatform(s,2,24));
 assert.ok(!trackFits(r,{pass:true,cars:[]},2));
 const slot=a.slots[0];
 until(s,windowFor(slot).start);
 const run=a.active[0];
 assert.equal(run.through.approach,1);
 assert.ok(!laneSignal(r,1)&&!laneSignal(r,2));
 assert.ok(!setBypass(r,2,false));
 const lane=r.lanes[1];
 assert.equal(junctionPose(run,lane,42,12).y,lane.row+2);
 const mid=junctionPose(run,lane,switchStart+switchLength/2,12);
 assert.ok(mid.angle<0&&mid.span>12);
 assert.equal(junctionPose(run,lane,150,12).y,r.lanes[0].row+2);
 assert.ok(!crossingClosed([run],run.since));
 assert.ok(crossingClosed([run],run.through.at+3));
 assert.ok(!crossingClosed([run],run.through.clear));
 until(s,run.through.clear);
 assert.ok(setBypass(r,2,false));
 assert.ok(setPlatform(s,2,24));
 assert.ok(!setBypass(r,2,true));
});

test('priority orders a waiting queue and falls back to another line when a signal is closed',()=>{
 const s=station(false),r=s.rail,a=r.traffic!;
 const freight:Slot={kind:'goods',at:449,east:true};
 const express:Slot={kind:'express',at:451,east:true};
 a.slots=[freight,express];
 assert.ok(priority(freight)<priority(express));
 holdLane(s,1,true);holdLane(s,2,true);
 until(s,451);
 assert.equal(a.active.length,0);
 holdLane(s,1,false);
 until(s,452);
 assert.equal(a.active[0].scheduled,451);
 assert.equal(express.used,1);
 assert.ok(!freight.used);
 holdLane(s,2,false);
 until(s,453);
 assert.equal(freight.used,2);
 assert.equal(a.active[1].through.approach,undefined);
});

test('holiday group adds four riders only to its own departure and checks the matching report',()=>{
 const s=station(false);
 until(s,2*1440+359);
 s.rail.services=[{...initialRail(360).services[0],minute:480}];
 until(s,2*1440+360);
 const a=s.rail.traffic!,job=a.job!;
 assert.equal(job.kind,'rush');
 const reference=structuredClone(s);
 assert.ok(decideJob(s,true));
 for(const w of [s,reference])until(w,job.at-80);
 const k=job.service+':'+job.at;
 assert.equal(s.passengers.demandTargets![k],reference.passengers.demandTargets![k]+4);
 until(s,job.at+48);
 assert.equal(job.status,'won');
});

test('signal fault mission never puts the inspection train onto the affected track',()=>{
 const s=station(false);
 until(s,3*1440+361);
 const a=s.rail.traffic!,job=a.job!;
 assert.equal(job.kind,'repair');
 assert.ok(decideJob(s,true));
 holdLane(s,2,true);
 until(s,job.at+65);
 assert.equal(job.status,'lost');
 assert.ok(!a.slots.find(slot=>slot.special)?.used);
 assert.equal(s.rail.missed,0);
});

test('the crossing road remains clear at all station expansion levels',()=>{
 for(let level=1;level<=6;level++)for(const plots of [[],[2],[2,3]]){
  for(const h of neighbourhood(level,plots))assert.ok(h.x+h.size/2<=79);
 }
});

test('a paired mission does not pay the bonus if the local has already left',()=>{
 const s=station(),a=s.rail.traffic!;
 a.meets=false;
 assert.ok(decideJob(s,true));
 until(s,521);
 const job=a.job!;
 assert.equal(a.slots.find(q=>q.special)?.result,'done');
 assert.equal(job.paired?.met,false);
 assert.equal(job.status,'lost');
 assert.notEqual(s.regional.operatorTrust[job.operator],51);
});

test('a pending fixed call prevents dedicating its route to through traffic',()=>{
 const s=station(false),r=s.rail;
 setBypass(r,2,false);
 r.services=[{...initialRail(360).services[0],pass:true,preferred:2,trackPolicy:'fixed'}];
 assert.equal(setBypass(r,2,true),false);
});
