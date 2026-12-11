import type {Service} from './railway.ts';
import type {State} from './state.ts';
import {carPrice,locoPrice,carCapacity,isCargoCar} from './railway.ts';
import {operatingReport} from './finance.ts';
import {campaignStatus} from './progression.ts';
export type VehicleCategory='all'|'heads'|'passenger'|'cargo'|'utility';
export function vehicleCatalog(category:VehicleCategory,query=''){
 const q=query.trim().toLowerCase().replaceAll('_',' ');
 return [...Object.entries(locoPrice).map(([key,price])=>({key,price,category:'heads' as const,seats:0})),...Object.entries(carPrice).map(([key,price])=>({key,price,category:isCargoCar(key as keyof typeof carPrice)?'cargo' as const:carCapacity[key as keyof typeof carCapacity]>0?'passenger' as const:'utility' as const,seats:carCapacity[key as keyof typeof carCapacity]}))].filter(v=>(category==='all'||v.category===category)&&v.key.replaceAll('_',' ').includes(q));
}
export function dailyTimetable(services:readonly Service[],day:number){return [...services].filter(v=>v.days.includes(((Math.floor(day)%7)+7)%7)).sort((a,b)=>a.minute-b.minute||a.id-b.id);}
export function nextArrival(services:readonly Service[],minute:number){const start=Math.floor(minute/1440);for(let d=0;d<=7;d++){const v=dailyTimetable(services,start+d).find(v=>v.enabled&&(start+d)*1440+v.minute>=minute);if(v)return {service:v,at:(start+d)*1440+v.minute};}return undefined;}
export function reportSummary(s:State,period:number){const rows=operatingReport(s,period);const income=rows.reduce((n,r)=>n+r.income,0),expense=rows.reduce((n,r)=>n+r.expenses,0);return {rows,income,expense,net:income-expense};}
const campaignRoutes:Record<string,string>={
 contract:'region:1','first-trip':'rail:schedule','contract-trips':'region:1','contract-punctuality':'region:1',passengers:'passenger:0','level-2':'progress:0',
 'two-contracts':'region:1','multi-window':'rail:schedule','two-destinations':'region:0','twenty-trips':'rail:control',
 'three-shops':'commerce:shops','supply-order':'commerce:order',sales:'commerce:shops','staffed-shops':'staff:0','level-3':'progress:0',
 'train-set':'rail:depot',depot:'rail:inventory',driver:'staff:1','owned-trips':'rail:schedule',
 'three-destinations':'region:0','three-services':'rail:schedule','passengers-1500':'passenger:0','punctuality-85':'rail:control','level-4':'progress:0',
 'four-destinations':'region:0','passengers-4000':'passenger:0','reputation-60':'passenger:0','level-5':'progress:0',
 'passengers-10000':'passenger:0','reputation-70':'passenger:0','highspeed-platform':'rail:infra','level-6':'progress:0',
};
export function campaignActionRoute(objectiveId:string){return campaignRoutes[objectiveId]??'progress:0';}
export function campaignTasks(s:State){
 const campaign=campaignStatus(s);
 if(!campaign.current)return [] as {id:string;route:string;done:boolean;labelId:string;labelEn:string}[];
 return campaign.current.objectives.map(objective=>{
  const pending=objective.id==='first-trip'||objective.id==='multi-window'
   ?s.regional.contracts.find(c=>c.status==='setup'&&(objective.id==='first-trip'?c.category!=='freight':(c.windows?.length??0)>1))
   :undefined;
  const next=pending?.windows?.find(w=>pending.windowServiceIds?.[w.id]===undefined);
  const route=pending&&next?`region:contract:${pending.id}:${next.id}`:campaignActionRoute(objective.id);
  return {id:objective.id,route,done:objective.value>=objective.target,labelId:objective.labelId,labelEn:objective.labelEn};
 });
}
export function tutorialTasks(s:State){return campaignTasks(s);}
