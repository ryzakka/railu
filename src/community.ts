import {regionalEvent} from './balancing.ts';
import {buyUnit,locoPrice} from './railway.ts';
import {goodsSold} from './progression.ts';
import {firstContractTripCompleted,busiestTicketQueue} from './opening-mission.ts';
import type {State} from './state.ts';
import type {TaskBook} from './task-book.ts';

export const neighbours=['ayu','ratri','bayu','nisa','intan','maya','damar'] as const;
export type Neighbour=typeof neighbours[number];
export type Occasion='festival'|'holiday'|'trade'|'queue'|'fog'|'litter';
export type Plan='rail'|'shop'|'help'|'pass';
export type Invitation={
 kind:Occasion; from:number; until:number; host:Neighbour;
 plan?:Plan; start?:number; goal?:number; value?:number; won?:boolean;
};
export type Community={
 hearts:Partial<Record<Neighbour,number>>;
 chats:Partial<Record<Neighbour,{day:number;chapter:number}>>;
 event?:Invitation;
 stamps:Occasion[];
 lastIssue?:number;
 bonus:number;
 wins:number;
 lastResult?:{kind:Occasion;won:boolean;plan:Plan;day:number};
 decor?:boolean;
 specialUnit?:number;
};
const dayLength=1440;
const dayOf=(s:State)=>Math.floor(s.minute/dayLength);
export function community(book:TaskBook):Community{
 return book.community??={hearts:{},chats:{},stamps:[],wins:0,bonus:0};
}
export function befriend(book:TaskBook,id:Neighbour,points:number){
 const c=community(book);
 c.hearts[id]=Math.min(5,(c.hearts[id]??0)+points);
}
export function chat(s:State,id:Neighbour){
 const book=s.progress.book;
 if(!book||!neighbours.includes(id))return false;
 const c=community(book),prior=c.chats[id];
 if(prior?.day===dayOf(s)||(prior?.chapter??0)>=3)return false;
 c.chats[id]={day:dayOf(s),chapter:(prior?.chapter??0)+1};
 befriend(book,id,1);
 return true;
}
export const incident=(kind:Occasion)=>kind==='queue'||kind==='litter'||kind==='fog';
function invite(s:State,c:Community):Invitation|undefined{
 const day=dayOf(s);
 // Regional dates use one-based days. An invitation spans the entire occurrence.
 const now=regionalEvent(day+1);
 const tomorrow=regionalEvent(day+2);
 const kind=now?.id??tomorrow?.id;
 if(kind){
  let first=now?day:day+1,last=first;
  while(first>0&&regionalEvent(first)?.id===kind)first--;
  while(regionalEvent(last+2)?.id===kind)last++;
  return {kind,host:kind==='festival'?'ratri':kind==='trade'?'intan':'maya',from:first*dayLength,until:(last+1)*dayLength};
 }
 if(c.lastIssue===day||s.minute%dayLength>1260)return;
 const issue=s.progress.weather==='fog'?'fog':s.staff.litter.length>=3?'litter':
  (busiestTicketQueue(s)?.count??0)>=3?'queue':undefined;
 if(!issue)return;
 c.lastIssue=day;
 return {kind:issue,host:issue==='queue'?'nisa':'bayu',from:Math.floor(s.minute),until:(day+1)*dayLength};
}
export function planTarget(e:Invitation,plan:Plan){
 if(plan==='rail')return 2;
 if(plan==='shop')return 8;
 if(plan==='help')return e.kind==='litter'?3:e.kind==='queue'?4:1;
 return 0;
}
export function planReward(e:Invitation){
 return incident(e.kind)?100:e.plan==='shop'?190:260;
}
function count(s:State,e:Invitation){
 if(e.plan==='shop')return goodsSold(s);
 if(e.kind==='queue')return s.passengers.tickets;
 if(e.kind==='litter')return s.staff.cleaned;
 return s.rail.completed-s.rail.delayed;
}
export function choosePlan(s:State,plan:Plan){
 const book=s.progress.book;
 const e=book?.community?.event;
 if(!book||!e||e.plan||s.minute>=e.until)return false;
 if(plan!=='pass'&&!(incident(e.kind)?plan==='help':plan==='rail'||plan==='shop'))return false;
 e.plan=plan;
 if(plan!=='pass'){
  e.goal=planTarget(e,plan);
  e.value=0;
  if(s.minute>=e.from)e.start=count(s,e);
  book.pin='event';
 }
 return true;
}
export function tickCommunity(s:State){
 const book=s.progress.book;
 if(!book)return;
 const c=community(book);
 const e=c.event;
 if(e&&s.minute>=e.until){
  if(e.plan&&e.plan!=='pass')c.lastResult={kind:e.kind,plan:e.plan,won:!!e.won,day:dayOf(s)};
  if(book.pin==='event')delete book.pin;
  delete c.event;
 }
 if(!c.event){
  if(firstContractTripCompleted(s))c.event=invite(s,c);
  return;
 }
 if(!e?.plan||e.plan==='pass'||e.won||s.minute<e.from)return;
 const total=count(s,e);
 e.start??=total;
 e.value=Math.max(0,total-e.start);
 if(e.value<(e.goal??Infinity))return;
 e.won=true;
 c.wins++;
 if(!c.stamps.includes(e.kind))c.stamps.push(e.kind);
 c.bonus+=planReward(e);
 befriend(book,e.host,2);
 if(book.pin==='event')delete book.pin;
}
// Reset counters before midnight's first tick, so pre-orders don't count as sales.
export function startOccasion(s:State,minute:number){
 const e=s.progress.book?.community?.event;
 if(e&&e.from===minute&&e.plan&&e.plan!=='pass')e.start=count(s,e);
}
export const heritagePrice=locoPrice.steam_heritage;
export function keepsakes(c:Community){
 const friends=neighbours.filter(id=>(c.hearts[id]??0)>=3).length;
 return {friends,flags:c.stamps.length>=1,garden:friends>=2,train:c.stamps.length>=3&&friends>=2};
}
export function orderHeritage(s:State){
 const c=s.progress.book?.community;
 if(!c||c.specialUnit!==undefined||!keepsakes(c).train)return false;
 if(!buyUnit(s,'steam_heritage','green_gold'))return false;
 c.specialUnit=s.rail.units!.at(-1)!.id;
 return true;
}
