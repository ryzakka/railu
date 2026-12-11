// RC9: deterministic fictional regional calendar, shared by forecast and simulation.
import {capacity,classCapacity,classFare,ticketClasses,type Service} from './railway.ts';
import type {State} from './state.ts';
export type RegionalEvent={id:'festival'|'trade'|'holiday',cities:string[],multiplier:number};
export function regionalEvent(day:number):RegionalEvent|undefined {
 if(!Number.isInteger(day)||day<2)return;
 const cycle=day%14;
 if(cycle===2||cycle===3)return {id:'festival',cities:['Nirmala','Samudra'],multiplier:1.45};
 if(cycle===4)return {id:'trade',cities:['Arunika','Sentana','Cakrawala'],multiplier:1.35};
 if(cycle===6||cycle===7)return {id:'holiday',cities:['Wana','Pesisir','Lembah','Nirmala','Samudra'],multiplier:1.25};
}
export function eventMultiplier(day:number,city:string){const e=regionalEvent(day);return e?.cities.includes(city)?e.multiplier:1;}
export function departureTarget(v:Service,services:Service[],day:number,regionalFactor:number){
 const cap=capacity(v.cars);if(!v.enabled||v.pass||!cap||!v.days.includes(day%7))return 0;
 const rush=v.minute>=360&&v.minute<=540||v.minute>=960&&v.minute<=1140;
 const base=rush?28:v.minute<300||v.minute>=1320?8:14;
 // Fare elasticity is based on available classes, not on a stale base fare.
 const price=v.owner==='owned'?Math.min(...ticketClasses.filter(c=>classCapacity(v,c)>0).map(c=>classFare(v,c)/({economy:1,business:1.5,executive:2.2}[c]))):25;
 const fareFactor=Math.max(.15,Math.min(1.15,1-(price-25)/150));
 const competitors=services.filter(o=>o.id!==v.id&&o.enabled&&!o.pass&&capacity(o.cars)>0&&o.to===v.to&&o.days.includes(day%7)&&Math.abs(o.minute-v.minute)<=90).length;
 return Math.max(1,Math.min(cap,Math.floor(Math.min(cap,base)*fareFactor*Math.max(.5,Math.min(2.5,regionalFactor))/Math.sqrt(1+competitors))));
}
export function spawnSlice(target:number,lead:number){if(lead<24||lead>84||lead%3!==0)return 0;return Math.floor((87-lead)/3*target/21)-Math.floor((84-lead)/3*target/21);}
export function journeyCost(v:Service,efficient=false){const travel=Math.max(30,Math.min(720,v.travel));return Math.round((80+v.cars.length*30)*(.65+.35*travel/120)*(efficient?.85:1));}
export type DayPerformance={day:number,boarded:number,alighted:number,missed:number,completed:number,delayed:number,cancelled:number,peakPeople:number,peakQueue:number,blockedSpawns:number,staffGapMinutes:number,minutes:number};
export function counters(s:State){return {boarded:s.passengers.boarded,alighted:s.passengers.alighted,missed:s.passengers.missed,completed:s.rail.completed,delayed:s.rail.delayed,cancelled:s.rail.missed,blockedSpawns:s.passengers.blockedSpawns??0};}
export function samplePerformance(s:State,now:number,before:ReturnType<typeof counters>){const day=Math.floor(now/1440)+1,rows=s.progress.performance??=[];let row=rows.at(-1);if(!row||row.day!==day){row={day,boarded:0,alighted:0,missed:0,completed:0,delayed:0,cancelled:0,peakPeople:0,peakQueue:0,blockedSpawns:0,staffGapMinutes:0,minutes:0};rows.push(row);if(rows.length>90)rows.splice(0,rows.length-90);}const after=counters(s);for(const k of Object.keys(before) as (keyof typeof before)[])row[k]+=Math.max(0,after[k]-before[k]);const waiting=s.passengers.people.filter(p=>p.phase==='ticket');row.peakPeople=Math.max(row.peakPeople,s.passengers.people.length);row.peakQueue=Math.max(row.peakQueue,waiting.length);if(waiting.length&&!s.staff.employees.some(e=>e.role==='ticket'&&e.ready&&e.active&&!e.resting))row.staffGapMinutes++;row.minutes++;}
export function performanceSummary(rows:DayPerformance[]){const sum=rows.reduce((a,r)=>({boarded:a.boarded+r.boarded,missed:a.missed+r.missed,completed:a.completed+r.completed,delayed:a.delayed+r.delayed,cancelled:a.cancelled+r.cancelled,peakPeople:Math.max(a.peakPeople,r.peakPeople),peakQueue:Math.max(a.peakQueue,r.peakQueue),blockedSpawns:a.blockedSpawns+r.blockedSpawns,staffGapMinutes:a.staffGapMinutes+r.staffGapMinutes}),{boarded:0,missed:0,completed:0,delayed:0,cancelled:0,peakPeople:0,peakQueue:0,blockedSpawns:0,staffGapMinutes:0});return {...sum,boardingRate:sum.boarded+sum.missed?Math.round(100*sum.boarded/(sum.boarded+sum.missed)):null,onTimeRate:sum.completed+sum.cancelled?Math.round(100*Math.max(0,sum.completed-sum.delayed)/(sum.completed+sum.cancelled)):null};}
