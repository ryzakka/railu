import test from 'node:test';
import assert from 'node:assert/strict';
import {fresh,railCell,migrate} from '../src/state.ts';
import {addLane,addService,buyFleet,laneSignal,scheduleConflicts,setPlatform,tickRail,waitingReason,type Service} from '../src/railway.ts';
import {acceptOffer,addContractService} from '../src/regional.ts';
import {activateDepot,berthPosition,depotLeadRow,depotWidth,layoutDepot,shuntMinutes} from '../src/depot.ts';
import {trainMotion} from '../src/train-motion.ts';

function scenario(){
 const state=fresh();
 state.rail.services=[];
 assert.ok(addLane(state));
 assert.ok(setPlatform(state,2,48));
 return state;
}

function service(lane:number,extra:Partial<Service>={}):Omit<Service,'id'>{
 return {
  name:`Layanan ${lane}`,owner:'external',cars:['economy'],livery:'green_gold',
  from:'Kirana',to:'Arunika',direction:lane===1?'east':'west',
  minute:390,days:[0],dwell:20,travel:60,preferred:lane,trackPolicy:'fixed',
  pass:false,fare:25,fee:360,enabled:true,...extra,
 };
}

test('contract windows can use the same arrival time on different fixed tracks',()=>{
 const s=scenario();
 for(const offer of s.regional.offers.slice(0,2))assert.ok(acceptOffer(s,offer.id));
 const [a,b]=s.regional.contracts;
 const [wa]=a.windows!,[wb]=b.windows!;
 const minute=Math.min(wa.endMinute,wb.endMinute);
 // Use contract terms where both operators share a time window.
 const submit=(c:typeof a,w:typeof wa,lane:number)=>addContractService(s,c.id,w.id,service(lane,{
  name:c.operatorName,usage:'passenger',minute,from:c.origin,to:c.destination,direction:c.direction,cars:c.cars,livery:c.livery,
  dwell:w.minDwell,days:w.days,fare:0,fee:c.fee,enabled:false,
 }));
 // Opening offers may have different windows. Align them without changing the tested platform rules.
 wa.startMinute=wa.endMinute=wb.startMinute=wb.endMinute=minute;
 assert.ok(submit(a,wa,1));
 assert.equal(submit(b,wb,1),false);
 assert.ok(submit(b,wb,2));
 tickRail({...s,staff:undefined},minute);
 assert.deepEqual(s.rail.trips.map(t=>[t.lane,t.phase,t.arrivedAt]),[[1,'stopped',minute],[2,'stopped',minute]]);
});

test('automatic allocation keeps both independent arrivals and departures on time',()=>{
 const s=scenario();
 assert.ok(addService(s,service(1)));
 assert.deepEqual(scheduleConflicts(s.rail,service(2)),[]);
 assert.deepEqual(scheduleConflicts(s.rail,service(1)).map(v=>v.name),['Layanan 1']);
 assert.ok(addService(s,service(2)));
 tickRail(s,372);
 assert.deepEqual(s.rail.trips.map(t=>[t.lane,t.phase]),[[1,'entering'],[2,'entering']]);
 assert.equal(laneSignal(s.rail,1),false);
 assert.equal(laneSignal(s.rail,2),false);
 tickRail(s,410);
 assert.ok(s.rail.trips.every(t=>t.phase==='leaving'&&t.since===410));
 tickRail(s,428);
 assert.equal(s.rail.completed,2);
 assert.equal(s.rail.delayed,0);
});

test('overlapping flexible timetables still respect the number of tracks',()=>{
 const s=scenario();
 assert.ok(addService(s,service(1,{trackPolicy:'preferred'})));
 assert.equal(scheduleConflicts(s.rail,service(1,{trackPolicy:'preferred'})).length,0);
 assert.ok(addService(s,service(2,{trackPolicy:'preferred'})));
 assert.equal(scheduleConflicts(s.rail,service(1,{trackPolicy:'preferred'})).length,2);
 assert.ok(addLane(s));
 assert.ok(setPlatform(s,3,48));
 assert.equal(scheduleConflicts(s.rail,service(1,{trackPolicy:'preferred'})).length,0);
});

test('straight tracks reserve their own footprint on older layouts and continue through the full east map',()=>{
 const original=scenario();
 Object.assign(original.rail.lanes[1],{leftBend:10,rightBend:16});
 const s=migrate(JSON.parse(JSON.stringify(original)))!;
 assert.equal(railCell(s,0,30),true);
 assert.equal(railCell(s,83,30),true);
 assert.equal(railCell(s,0,28),false);
 assert.ok(addService(s,service(2)));
 tickRail(s,372);
 const trip=s.rail.trips[0];
 const halves=(8+12)/2;
 assert.equal(trainMotion(trip,372,depotWidth).center,depotWidth+halves);
 assert.equal(trainMotion(trip,390,depotWidth).center,42);
});

test('a west arrival can enter while the other track is releasing an eastbound train',()=>{
 const s=scenario();
 assert.ok(addService(s,service(1)));
 assert.ok(addService(s,service(2,{minute:428})));
 tickRail(s,410);
 assert.deepEqual(s.rail.trips.map(t=>[t.lane,t.phase]),[[1,'leaving'],[2,'entering']]);
 tickRail(s,428);
 assert.equal(s.rail.completed,1);
 assert.equal(s.rail.trips[0].arrivedAt,428);
});

test('the depot lead handles one shunt while unrelated main-track arrivals stay independent',()=>{
 const s=scenario();
 s.money=30000;
 assert.ok(addLane(s));
 assert.ok(setPlatform(s,3,48));
 activateDepot(s.rail);
 assert.ok(buyFleet(s,'A',['economy'],'green_gold'));
 assert.ok(buyFleet(s,'B',['economy'],'green_gold'));
 const [a,b]=s.rail.fleet;
 assert.ok(addService(s,service(1,{owner:'owned',fleetId:a.id,minute:430})));
 assert.ok(addService(s,service(2,{owner:'owned',fleetId:b.id,minute:430})));
 assert.ok(addService(s,service(3,{minute:426})));
 const w={...s,staff:undefined};
 tickRail(w,408);
 const [aTrip,bTrip,external]=s.rail.trips;
 assert.equal(aTrip.shuntFrom,400);
 assert.equal(waitingReason(w,bTrip),'depot');
 assert.equal(bTrip.phase,'waiting');
 assert.equal(external.phase,'entering');
 const berth=layoutDepot(s.rail).berths.find(item=>item.fleetId===a.id)!;
 assert.ok(berth.row>Math.max(...s.rail.lanes.map(l=>l.row)));
 assert.ok(depotLeadRow>Math.max(...s.rail.lanes.map(l=>l.row))+2);
 const atLead=berthPosition(s.rail,berth,411);
 assert.ok(atLead.y>=depotLeadRow&&atLead.y<berth.row);
 assert.ok(atLead.x>berth.x);
 tickRail(w,412);
 assert.equal(bTrip.shuntFrom,400+shuntMinutes);
 tickRail(w,450);
 assert.equal(s.rail.trips.filter(t=>t.service.fleetId===b.id).length,1);
 assert.equal(external.arrivedAt,426);
});
