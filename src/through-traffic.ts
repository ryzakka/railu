// Visiting operators use the same tracks as scheduled services. Keep their
// manifests separate so they cannot generate tickets, freight or mission credit.
import {activePact,creditPassage} from './league.ts';
import {planMeetings,priority,updateJob,type DispatchJob} from './dispatch.ts';
import {depotWidth} from './depot.ts';
import {firstContractTripCompleted} from './opening-mission.ts';
import {approachLead,laneSignal,length,movement,trackOrder,type Car,type Livery,type LocoModel,type Rail,type Trip} from './railway.ts';
import type {State} from './state.ts';
import type {IncomeListener} from './station-income.ts';

type Pattern={name:[string,string],model:LocoModel,cars:Car[],speed:number,paint:Livery};
export const patterns:Record<string,Pattern>={
 express:{name:['Ekspres Arunika','Arunika Express'],model:'intercity_cab',cars:['executive','executive','dining','business','business'],speed:13,paint:'blue_cream'},
 commuter:{name:['Komuter Kirana','Kirana Commuter'],model:'commuter_cab',cars:['commuter','commuter','commuter'],speed:10,paint:'green_gold'},
 goods:{name:['Barang Lembah','Lembah Freight'],model:'diesel_hood',cars:['box_van','freight','open_hopper','box_van','freight'],speed:7,paint:'green_gold'},
 fuel:{name:['BBM Pesisir','Pesisir Fuel'],model:'diesel_hood',cars:['tank_wagon','tank_wagon','tank_wagon','tank_wagon'],speed:7,paint:'red_cream'},
 containers:{name:['Kontainer Samudra','Samudra Containers'],model:'electric',cars:['container_flat','container_flat','container_flat','container_flat','container_flat'],speed:8,paint:'blue_cream'},
 engine:{name:['Lokomotif dinas','Light engine'],model:'diesel_shunter',cars:[],speed:9,paint:'red_cream'},
 empty:{name:['Rangkaian kosong','Empty stock'],model:'heritage_diesel',cars:['economy','economy','business','baggage'],speed:9,paint:'green_gold'},
 heritage:{name:['Wisata Wana','Wana Scenic'],model:'steam_heritage',cars:['heritage_wood','panorama_observation','dome_lounge'],speed:8,paint:'green_gold'},
 inspection:{name:['Inspeksi jalur','Track inspection'],model:'heritage_diesel',cars:['panorama_observation'],speed:8,paint:'red_cream'},
 night:{name:['Malam Savana','Savana Night'],model:'electric',cars:['sleeper','sleeper','dining','executive'],speed:11,paint:'blue_cream'},
};
export type Frequency='quiet'|'normal'|'busy';
export type Slot={operator?:string,special?:boolean,avoid?:number,meet?:{kind:'pass'|'cross',name:string,until:number},at:number,kind:string,east:boolean,track?:number,permission?:'hold'|'go',result?:'done'|'missed',used?:number};
export type Passage={approach?:number,kind:string,speed:number,at:number,clear:number};
export type PassingTrip=Trip & {through:Passage};
export type Traffic={
 job?:DispatchJob,meets?:boolean,
 mode:'auto'|'manual',frequency:Frequency,preferred:number,
 day:number,level:number,slots:Slot[],active:PassingTrip[],
 income:number,daily:Record<number,number>,
};
export function trafficUnlocked(s:State){
 return (s.rail.traffic?.day??-1)>=0||s.progress.level>1||firstContractTripCompleted(s);
}
export function trafficDefaults():Traffic{
 return {mode:'auto',frequency:'normal',preferred:0,day:-1,level:0,slots:[],active:[],income:0,daily:{}};
}
export function trafficCount(level:number,frequency:Frequency){
 const range=[[3,4,5],[5,6,8],[8,10,12],[12,15,18],[18,21,24],[24,28,32]];
 return range[Math.min(6,Math.max(1,level))-1][frequency==='quiet'?0:frequency==='busy'?2:1];
}

// Base slots first, then infill. Changing frequency preserves the existing
// trains' identities, direction and decisions. Day 1 starts at 06:00.
const times=[455,735,1050,1325,565,905,385,1170,655,980,835,1250,510,610,1105,785,330,950,1210,420,1285,695,870,1365,540,755,1020,1135,480,805,635,940];
export function trafficPlan(day:number,level:number,frequency:Frequency):Slot[]{
 const rotation=['express','goods','containers','fuel','empty','engine','express','goods'];
 return times.slice(0,trafficCount(level,frequency)).map((m,i)=>{
  const kind=m>=1260?'night':m===735&&day%7>=5?'heritage':
   m===735&&day%7===3?'inspection':m===1050||m===385||m===420||m===1105?'commuter':
   rotation[(day*3+i)%rotation.length];
  return {at:day*1440+m,kind,east:(day+i)%2===0};
 }).sort((a,b)=>a.at-b.at);
}

export function accessFee(slot:Slot){return 6+2*patterns[slot.kind].cars.length;}
export function windowFor(slot:Slot){
 const {speed,cars}=patterns[slot.kind],half=length(cars)/2;
 const west=Math.ceil((42+half)/speed),east=Math.ceil((depotWidth-42+half)/speed);
 const lead=slot.east?west:east;
 return {start:slot.at-lead,lead,duration:west+east,deadline:slot.at-lead+30};
}
// Tag one available path, preserving the timetable and the player's signals.
function availableSlot(row:Slot,minute:number){
 return !row.used&&!row.result&&!row.special&&windowFor(row).start>=minute;
}
export function challengeAvailable(s:State){
 const day=Math.floor(s.minute/1440),t=s.rail.traffic;
 if(day%7!==4)return day%7<4;
 // On Friday the last three visits require an unused slot today.
 const slots=t?.day===day?t.slots:trafficPlan(day,s.progress.level,t?.frequency??'normal');
 return slots.some(row=>availableSlot(row,s.minute));
}
function nominate(s:State,t:Traffic){
 const pact=activePact(s);
 if(!pact||t.slots.some(slot=>slot.operator)||pact.days.includes(t.day))return;
 const slot=t.slots.find(row=>availableSlot(row,s.minute));
 if(slot)slot.operator=pact.city;
}
export function prepareTraffic(s:State,frequency?:Frequency){
 const traffic=s.rail.traffic??=trafficDefaults();
 const day=Math.floor(s.minute/1440);
 const changed=frequency!==undefined&&frequency!==traffic.frequency;
 if(frequency)traffic.frequency=frequency;
 if(!trafficUnlocked(s))return traffic;
 if(traffic.day===day&&!changed&&traffic.level===s.progress.level){nominate(s,traffic);return traffic;}
 if(traffic.day!==day)delete traffic.job;
 const old=traffic.day===day?traffic.slots:[];
 const keep=old.filter(slot=>windowFor(slot).start<=s.minute||slot.permission||slot.track||slot.special);
 const next=trafficPlan(day,s.progress.level,traffic.frequency).filter(slot=>
  windowFor(slot).start>=Math.floor(s.minute)&&traffic.job?.slot?.at!==slot.at&&!keep.some(k=>k.at===slot.at));
 traffic.slots=[...keep,...next].sort((a,b)=>a.at-b.at);
 traffic.day=day;
 traffic.level=s.progress.level;
 nominate(s,traffic);
 return traffic;
}

export function trafficTracks(r:Rail,slot:Slot){
 if(slot.track)return slot.track===slot.avoid?[]:[slot.track];
 const preferred=r.traffic?.preferred;
 const rank=(l:Rail['lanes'][number])=>l.id===preferred?3:l.bypass?2:l.platform?0:1;
 return r.lanes.filter(l=>l.id!==slot.avoid).sort((a,b)=>rank(b)-rank(a)).map(l=>l.id);
}
// Reserve a stopping train's approach, including its depot transfer and
// tomorrow's first arrival. A queued service also keeps its eligible tracks.
export function trackBlock(r:Rail,lane:number,now:number,duration:number){
 if(!laneSignal(r,lane))return 'busy';
 if(r.trips.some(t=>t.phase==='waiting'&&trackOrder(r,t.service).includes(lane)))return 'priority';
 for(const v of r.services){
  if(!v.enabled)continue;
  const lead=approachLead(r,v);
  const day=Math.floor(now/1440);
  for(const d of [day,day+1]){
   const arrival=d*1440+v.minute;
   // A staged fleet can depart later than a parked one.
   if(arrival-movement>now&&arrival-lead<now+duration&&v.days.includes(d%7)&&trackOrder(r,v).includes(lane))return 'priority';
  }
 }
}

export function tickTraffic(s:State,now:number,onIncome?:IncomeListener){
 if(!trafficUnlocked(s))return;
 const r=s.rail,traffic=prepareTraffic(s);
 for(const t of [...traffic.active]){
  if(now>=t.through.at)t.phase='leaving';
  if(now<t.through.clear)continue;
  traffic.active.splice(traffic.active.indexOf(t),1);
  const row=traffic.slots.find(slot=>slot.at===t.scheduled);
  if(row?.operator)creditPassage(s,row.operator,row.at);
  if(row)row.result='done';
  const fee=t.service.fee,day=Math.floor(now/1440)+1;
  traffic.income+=fee;
  traffic.daily[day]=(traffic.daily[day]??0)+fee;
  s.money+=fee;
  onIncome?.({kind:'transit',lane:t.lane,amount:fee});
 }
 const queue=traffic.slots.filter(slot=>!slot.used&&!slot.result&&windowFor(slot).start<=now);
 queue.sort((a,b)=>priority(b)-priority(a)||a.at-b.at);
 for(const slot of queue){
  const {lead,duration,deadline}=windowFor(slot);
  if(now>deadline){slot.result='missed';continue;}
  if(slot.permission==='hold'||(traffic.mode==='manual'&&slot.permission!=='go'))continue;
  const lane=trafficTracks(r,slot).find(id=>!trackBlock(r,id,now,duration));
  if(!lane)continue;
  const p=patterns[slot.kind],id=-slot.at;
  const [from,to]=slot.east?['Lembah','Kirana']:['Kirana','Lembah'];
  // A dedicated bypass can borrow the adjacent eastern approach only
  // when its entire movement fits before the next scheduled reservation.
  const approach=lane>1&&r.lanes.find(l=>l.id===lane)?.bypass&&lane-1!==slot.avoid
   &&!trackBlock(r,lane-1,now,duration)
   &&!queue.some(q=>q!==slot&&!q.used&&!q.result&&q.permission!=='hold')?lane-1:undefined;
  slot.used=lane;
  traffic.active.push({id,lane,phase:'entering',since:now,scheduled:slot.at,
   through:{approach,kind:slot.kind,speed:p.speed,at:now+lead,clear:now+duration},
   service:{id,name:slot.operator?slot.operator+' · '+p.name[0]:p.name[0],owner:'external',direction:slot.east?'east':'west',from,to,
    minute:slot.at%1440,days:[traffic.day%7],dwell:0,travel:duration,preferred:lane,pass:true,
    fare:0,fee:accessFee(slot),enabled:true,livery:slot.operator?'red_cream':p.paint,locoModel:p.model,cars:[...p.cars]}});
 }
 planMeetings(r,now);
 updateJob(s,now,onIncome);
}
export function visibleTrips(r:Rail):Trip[]{
 return r.traffic?.active.length?r.trips.concat(r.traffic.active):r.trips;
}
