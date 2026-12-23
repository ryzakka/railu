import test from 'node:test';
import {carTiles} from '../src/rail-dimensions.ts';import assert from 'node:assert/strict';
import {initialRail,buyUnit,buyFleet,tickRail,assign,trackFits,setPlatformUsage,allowsCargo,allowsPassengers,addService,dismantleFleet,type Wallet,type Service} from '../src/railway.ts';
import {activateDepot,cancelAssembly,layoutDepot,unitReady,queueAssembly,setParking,sellUnit,extendDepot,saleValue,parkedFleet,berthPosition,deliveryVisible,depotWidth,depotLeadRow,depotTrackLength} from '../src/depot.ts';
const world=():Wallet=>({money:100000,rail:initialRail(360)});
const advance=(w:Wallet,n:number)=>tickRail(w,w.rail.lastTick+n);
test('legacy trains and units receive physical berths without charges',()=>{const w=world();for(let i=0;i<4;i++)assert.ok(buyFleet(w,'Train '+i,['economy'],'green_gold'));for(let i=0;i<12;i++)assert.ok(buyUnit(w,'freight','green_gold'));const money=w.money,ids=w.rail.units!.map(u=>u.id);activateDepot(w.rail);assert.equal(w.money,money);assert.deepEqual(w.rail.units!.map(u=>u.id),ids);assert.equal(layoutDepot(w.rail).overflow.length,0);});
test('physical storage length blocks purchase and extension unlocks it',()=>{const w=world();activateDepot(w.rail);for(let i=0;i<2*Math.floor(depotTrackLength/carTiles);i++)assert.ok(buyUnit(w,'freight','green_gold'));const cash=w.money;assert.equal(buyUnit(w,'freight','green_gold'),false);assert.equal(w.money,cash);assert.ok(extendDepot(w,'storage'));assert.ok(buyUnit(w,'freight','green_gold'));assert.equal(layoutDepot(w.rail).overflow.length,0);});
test('deliveries are serialized and cannot be sold or assembled before arriving',()=>{const w=world();activateDepot(w.rail);buyUnit(w,'heritage_diesel','green_gold');buyUnit(w,'economy','green_gold');const ids=w.rail.units!.map(u=>u.id);assert.equal(unitReady(w.rail,ids[0]),false);assert.equal(sellUnit(w,ids[0]),false);assert.equal(queueAssembly(w,'A',ids),false);const b=layoutDepot(w.rail).berths[1];assert.equal(deliveryVisible(w.rail,b,360),false);advance(w,12);assert.equal(unitReady(w.rail,ids[0]),true);assert.equal(unitReady(w.rail,ids[1]),false);advance(w,12);assert.equal(unitReady(w.rail,ids[1]),true);});
test('assembly job survives serialized save and completes once',()=>{const w=world();activateDepot(w.rail);buyUnit(w,'heritage_diesel','green_gold');buyUnit(w,'economy','green_gold');advance(w,24);const ids=w.rail.units!.map(u=>u.id);assert.ok(queueAssembly(w,'A',ids));assert.equal(w.rail.fleet.length,0);advance(w,7);const copy=JSON.parse(JSON.stringify(w)) as Wallet;assert.equal(copy.rail.depot!.job!.remaining,9);advance(copy,9);assert.equal(copy.rail.fleet.length,1);assert.deepEqual(copy.rail.fleet[0].unitIds,ids);assert.equal(copy.rail.depot!.job,undefined);advance(copy,20);assert.equal(copy.rail.fleet.length,1);});
test('parking reserves distinct tracks and blocks a third ready pack',()=>{const w=world();activateDepot(w.rail);assert.ok(buyFleet(w,'A',['economy'],'green_gold'));assert.ok(buyFleet(w,'B',['freight'],'green_gold'));assert.equal(buyFleet(w,'C',['economy'],'green_gold'),false);advance(w,24);const [a,b]=w.rail.fleet;assert.equal(setParking(w.rail,a.id,2),false);assert.ok(extendDepot(w,'parking'));assert.ok(setParking(w.rail,a.id,3));assert.equal(layoutDepot(w.rail).berths.find(x=>x.fleetId===a.id)?.track,3);assert.notEqual(layoutDepot(w.rail).berths.find(x=>x.fleetId===b.id)?.track,3);});
test('loose vehicle sells at 60 percent and only once',()=>{const w=world();activateDepot(w.rail);buyUnit(w,'freight','green_gold');advance(w,12);const u=w.rail.units![0],cash=w.money;assert.ok(sellUnit(w,u.id));assert.equal(w.money,cash+saleValue(u));assert.equal(sellUnit(w,u.id),false);});
test('cargo-only platform and service permissions are enforced',()=>{const w=world();w.rail.services=[];assert.ok(setPlatformUsage(w,1,'cargo'));const passenger={cars:['economy'] as Service['cars'],pass:false};const freight={cars:['freight'] as Service['cars'],pass:false};const mixed={cars:['economy','freight'] as Service['cars'],pass:false,usage:'cargo' as const};assert.equal(trackFits(w.rail,passenger,1),false);assert.equal(trackFits(w.rail,freight,1),true);assert.equal(trackFits(w.rail,mixed,1),true);assert.equal(allowsPassengers(mixed),false);assert.equal(allowsCargo({...mixed,usage:'passenger'}),false);});
test('parked owned train shunts before entering, without double occupancy',()=>{const w=world();w.rail.services=[];activateDepot(w.rail);buyFleet(w,'A',['economy'],'green_gold');advance(w,12);const f=w.rail.fleet[0];assert.ok(parkedFleet(w.rail,f.id));const svc:Service={id:99,name:'A',owner:'owned',fleetId:f.id,cars:f.cars,livery:f.livery,from:'Arunika',to:'Kirana',direction:'west',minute:430,days:[0],dwell:10,travel:30,preferred:1,pass:false,fare:10,fee:0,enabled:true};w.rail.services.push(svc);tickRail(w,400);const t=w.rail.trips[0];assert.equal(t.shuntFrom,400);assert.equal(t.since,412);assert.equal(parkedFleet(w.rail,f.id),false);const b=layoutDepot(w.rail).berths[0];assert.equal(berthPosition(w.rail,b,400).x,b.x);const approach=berthPosition(w.rail,b,411);assert.ok(approach.x>b.x);assert.ok(approach.x<=depotWidth);assert.ok(approach.y>=depotLeadRow);tickRail(w,430);assert.equal(t.phase,'stopped');tickRail(w,488);assert.equal(w.rail.depot!.returning[f.id],488);});

test('short regional turnaround waits outside depot, then returns when schedule is removed',()=>{const w=world();w.rail.services=[];activateDepot(w.rail);buyFleet(w,'A',['economy'],'green_gold');advance(w,12);const f=w.rail.fleet[0];w.rail.away[f.id]=380;w.rail.services.push({id:99,name:'A',owner:'owned',fleetId:f.id,cars:f.cars,livery:f.livery,from:'Arunika',to:'Kirana',direction:'west',minute:400,days:[0],dwell:10,travel:30,preferred:1,pass:false,fare:10,fee:0,enabled:true});tickRail(w,380);assert.equal(w.rail.depot!.staged![f.id],true);assert.equal(parkedFleet(w.rail,f.id),false);w.rail.services[0].enabled=false;advance(w,1);assert.equal(w.rail.depot!.staged![f.id],undefined);assert.equal(w.rail.depot!.returning[f.id],381);});
test('cancel assembly releases reserved units without charging or deleting them',()=>{const w=world();activateDepot(w.rail);buyUnit(w,'heritage_diesel','green_gold');buyUnit(w,'economy','green_gold');advance(w,24);const ids=w.rail.units!.map(u=>u.id),money=w.money;assert.ok(queueAssembly(w,'A',ids));assert.ok(cancelAssembly(w.rail));assert.equal(w.money,money);assert.ok(ids.every(id=>unitReady(w.rail,id)));advance(w,25);assert.equal(w.rail.fleet.length,0);assert.deepEqual(w.rail.units!.map(u=>u.id),ids);});

import {depotLeadBusy,shuntParking,shuntMinutes} from '../src/depot.ts';
test('manual parking transfer holds the lead, follows the spine and survives a save',()=>{
 const w=world(),r=w.rail;
 r.services=[];
 activateDepot(r);
 assert.ok(buyFleet(w,'Kenanga',['economy','business'],'green_gold'));
 assert.ok(buyFleet(w,'Melati',['economy'],'green_gold'));
 advance(w,24);
 assert.ok(extendDepot(w,'parking'));
 const [a,b]=r.fleet;
 const from=layoutDepot(r).berths.find(x=>x.fleetId===a.id)!;
 assert.equal(shuntParking(r,a.id,2),false);
 assert.ok(shuntParking(r,a.id,3));
 assert.equal(layoutDepot(r).berths.find(x=>x.fleetId===b.id)?.track,2);
 const to=layoutDepot(r).berths.find(x=>x.fleetId===a.id)!;
 const start=r.lastTick;
 assert.equal(berthPosition(r,to,start,4,8).y,from.row);
 assert.equal(berthPosition(r,to,start+shuntMinutes,4,8).y,to.row);
 assert.ok(depotLeadBusy(r,start));
 assert.equal(shuntParking(r,b.id,1),false);
 assert.equal(dismantleFleet(w,a.id),false);
 advance(w,6);
 const save=JSON.parse(JSON.stringify(w));
 for(const offset of [4,14,26]){
  const p=berthPosition(save.rail,to,start+5.99,offset,8);
  const q=berthPosition(save.rail,to,start+6.01,offset,8);
  assert.ok(Math.hypot(p.x-q.x,p.y-q.y)<.01);
 }
 advance(save,6);
 assert.equal(save.rail.depot.transfer,undefined);
 assert.equal(depotLeadBusy(save.rail,start+12),false);
 assert.equal(layoutDepot(save.rail).berths.find(x=>x.fleetId===a.id)?.track,3);
});

test('adjacent cars stay coupled on both legs and a scheduled approach takes priority',()=>{
 const w=world(),r=w.rail;
 activateDepot(r);
 assert.ok(buyFleet(w,'Kelana',['economy','business'],'green_gold'));
 advance(w,12);
 const id=r.fleet[0].id;
 r.services[0].owner='owned';r.services[0].fleetId=id;
 assert.equal(shuntParking(r,id,2),false);
 r.services=[];
 assert.ok(shuntParking(r,id,2));
 const berth=layoutDepot(r).berths.find(b=>b.fleetId===id)!;
 for(let i=0;i<=120;i++){
  const at=r.lastTick+i/10;
  const end=(offset:number,width:number,side:number)=>{
   const p=berthPosition(r,berth,at,offset,width);
   const half=('span' in p?Number(p.span):width)/2;
   return {x:p.x+side*half*Math.cos(p.angle),y:p.y+side*half*Math.sin(p.angle)};
  };
  const a=end(4,8,1),b=end(14,12,-1);
  assert.ok(Math.hypot(a.x-b.x,a.y-b.y)<1e-6);
 }
});
