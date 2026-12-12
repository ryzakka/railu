import test from 'node:test';
import assert from 'node:assert/strict';
import {advance,build,fresh,migrate,remove} from '../src/state.ts';
import {addLane,setPlatform} from '../src/railway.ts';
import {commitDraft,draftState,makeDraft,planAction,validateDraft,type Draft,type PlanAction} from '../src/architecture.ts';
import {entrance,findPath,topology,tickPassengers,type Passenger} from '../src/passengers.ts';
import {setHours} from '../src/commercial.ts';

function apply(s:ReturnType<typeof fresh>,draft:Draft,action:PlanAction){
 assert.equal(planAction(s,draft,action),undefined);
}

function withIndoorBoundary(){
 const s=fresh(),draft=makeDraft(s);
 apply(s,draft,{tool:'wall',a:{x:19,y:14},b:{x:39,y:14}});
 apply(s,draft,{tool:'wall',a:{x:42,y:14},b:{x:64,y:14}});
 apply(s,draft,{tool:'ticketBoundary',a:{x:40,y:14},b:{x:40,y:14}});
 apply(s,draft,{tool:'zone',zone:'area',access:'ticket',a:{x:37,y:15},b:{x:48,y:19}});
 apply(s,draft,{tool:'zone',zone:'hall',access:'public',a:{x:23,y:10},b:{x:48,y:13}});
 assert.deepEqual(validateDraft(s,draft),[]);
 assert.ok(commitDraft(s,draft));
 return s;
}

function person(kind:Passenger['kind'],id:number,pos:Passenger['pos'],ticket:boolean):Passenger{
 return {
  id,kind,appearance:'casual_man',personality:'practical',destination:'Kirana',
  serviceId:1,scheduled:540,phase:kind==='transit'&&!ticket?'ticket':'wait',
  pos:{...pos},prev:{...pos},dir:'south',path:[],routeVersion:'',
  ticket,paid:ticket?10:0,serviceProgress:0,satisfaction:85,hunger:0,fatigue:30,
  thirst:95,budget:90,emotion:'waiting',seated:false,walked:false,spawned:480,
 };
}

test('the default plan installs one gate, preserves public shops and protects each platform',()=>{
 const s=fresh(),draft=makeDraft(s),gate={x:40,y:20};
 const old=migrate(JSON.parse(JSON.stringify(s)))!;
 assert.ok(findPath(topology(old),entrance,{x:42,y:23}));
 assert.ok(addLane(s));
 assert.ok(setPlatform(s,2,48));
 apply(s,draft,{tool:'ticketBoundary',a:gate,b:gate});
 assert.deepEqual(validateDraft(s,draft),[]);
 assert.equal(draft.cost,220);
 assert.ok(commitDraft(s,draft));
 const restored=migrate(JSON.parse(JSON.stringify(s)))!;
 const publicNav=topology(restored),trainNav=topology(restored,'passenger');
 assert.ok(findPath(publicNav,entrance,{x:33,y:12}));
 for(const y of [23,28]){
  assert.equal(findPath(publicNav,entrance,{x:42,y}),undefined);
  assert.ok(findPath(trainNav,entrance,{x:42,y}));
  assert.ok(findPath(trainNav,{x:42,y},entrance));
 }
 assert.ok(findPath(topology(restored,'porter'),entrance,{x:42,y:28}));
 assert.equal(remove(restored,restored.items.find(item=>item.kind==='ticketGate')!.id),false);
});

test('the editor checks the gate boundary, public ticket sales, room type and exit per platform',()=>{
 const s=withIndoorBoundary();
 let draft=makeDraft(s);
 apply(s,draft,{tool:'open',a:{x:35,y:14},b:{x:35,y:14}});
 assert.ok(validateDraft(s,draft).includes('gateBoundary'));
 assert.ok(validateDraft(s,draft).includes('platformBypass:1'));
 assert.ok(validateDraft(s,draft).includes('ticketZone:1'));
 assert.equal(commitDraft(s,draft),false);

 draft=makeDraft(s);
 draft.items.find(item=>item.kind==='ticket')!.y=16;
 assert.ok(validateDraft(s,draft).includes('publicTicket:1'));
 apply(s,draft,{tool:'zoneAccess',a:{x:40,y:17},b:{x:40,y:17},access:'public'});
 assert.ok(validateDraft(s,draft).includes('publicZone:1'));

 draft=makeDraft(s);
 apply(s,draft,{tool:'wall',a:{x:40,y:21},b:{x:41,y:21}});
 assert.ok(validateDraft(s,draft).includes('platformExit:1'));
});

test('residents stay in the hall while a rider can scan and buy from a paid-area shop',()=>{
 const s=withIndoorBoundary();
 const service={...s.rail.services[0],id:1,days:[],preferred:1};
 s.rail.services=[service];
 s.minute=s.passengers.lastTick=480;
 assert.ok(setHours(s,2,0,0));
 assert.ok(setHours(s,3,0,0));
 assert.ok(build(s,'vendingDecor',43,16));
 const shop=s.commerce.shops[s.items.at(-1)!.id];
 shop.stock.water=20;
 const rider=person('departure',101,{x:41,y:13},true);
 const resident=person('visitor',102,{x:40,y:13},false);
 s.passengers.people=[rider,resident];
 const before=s.money;
 for(let minute=481;minute<=522;minute++){
  tickPassengers(s,minute);
  assert.ok(resident.pos.y<14);
 }
 const scans=rider.events?.filter(e=>e.reason==='ticket_gate_checked')??[];
 const purchase=rider.events?.find(e=>e.reason==='purchase');
 assert.ok(scans.some(scan=>purchase&&scan.at<=purchase.at));
 assert.ok(!resident.events?.some(e=>e.reason==='purchase'||e.reason==='ticket_gate_checked'));
 assert.equal(rider.paid,10);
 assert.equal(s.passengers.tickets,0);
 assert.equal(shop.sales,1);
 assert.equal(s.money,before+shop.prices.water);
});

test('arrivals can leave and ticketless transfers reach the public ticket counter',()=>{
 const s=withIndoorBoundary();
 s.minute=s.passengers.lastTick=480;
 s.rail.services=[{...s.rail.services[0],days:[],preferred:1}];
 const arrival=person('arrival',101,{x:40,y:22},false);
 arrival.phase='exit';
 const transit=person('transit',102,{x:40,y:22},false);
 s.passengers.people=[arrival,transit];
 advance(s,30,1);
 assert.ok(s.passengers.history.some(p=>p.id===arrival.id&&p.outcome==='arrived'));
 assert.ok(!arrival.events?.some(e=>e.reason==='ticket_gate_checked'));
 assert.equal(transit.ticket,true);
 assert.ok(transit.events?.some(e=>e.reason==='ticket_purchased'));
});

test('disabling the boundary restores ordinary access without removing the gate or changing its room layout',()=>{
 const s=withIndoorBoundary(),draft=makeDraft(s);
 const gate=s.items.find(item=>item.kind==='ticketGate')!;
 const a={x:gate.x,y:gate.y};
 apply(s,draft,{tool:'disableTicketBoundary',a,b:a});
 assert.ok(findPath(topology(draftState(s,draft)),entrance,{x:42,y:23}));
 assert.ok(commitDraft(s,draft));
 assert.equal(s.items.find(item=>item.kind==='ticketGate')?.id,gate.id);
 assert.equal(s.progress.architecture?.zones.length,2);
});
