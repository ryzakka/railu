import {settleDistricts,newDistrictPlan,type DistrictPlan} from './districts.ts';
import type {State} from './state.ts';
import {goodsSold} from './progression.ts';

export const projects={
 commuter:{name:['Komuter','Commuter'],goal:['Naik pukul 06–09 atau 16–19','Boardings 06–09 or 16–19'],target:80,route:'rail:schedule',color:0x268572},
 tourism:{name:['Wisata','Tourism'],goal:['Produk terjual di toko','Products sold in shops'],target:90,route:'commerce:shops',color:0xe18039},
 freight:{name:['Logistik','Logistics'],goal:['Pengiriman kargo selesai','Cargo deliveries completed'],target:3,route:'region:1',color:0x93604b},
 express:{name:['Ekspres','Express'],goal:['Perjalanan tepat waktu','On-time services'],target:10,route:'rail:control',color:0x4263a1},
 hub:{name:['Terpadu','Interchange'],goal:['Tepat waktu setelah toko menjual barang hari itu','On-time trips after the first sale of the day'],target:12,route:'rail:schedule',color:0xa24d65},
} as const;
export type Project=keyof typeof projects;
export const projectKeys=Object.keys(projects) as Project[];
export type City={
 identities?:import('./station-identity.ts').Identity[];
 districts?:DistrictPlan;
 active:Project;
 progress:Partial<Record<Project,number>>;
 baseline:number;
 bonus:number;
 news?:{project:Project;day:number};
};
function metric(s:State,key:Project){
 const punctual=s.rail.completed-s.rail.delayed;
 switch(key){
  case 'commuter':return s.passengers.boarded;
  case 'tourism':return goodsSold(s);
  case 'freight':return s.regional.completedCargo;
  case 'express':return punctual;
  case 'hub':return punctual;
 }
}
export function startProject(s:State,key:Project){
 const book=s.progress.book;
 if(!book||s.progress.level<2||!projectKeys.includes(key)||book.city?.active===key)return false;
 const city:City=book.city??={active:key,baseline:0,progress:{},bonus:0};
 if((city.progress[key]??0)>=projects[key].target)return false;
 city.districts??=newDistrictPlan(s.minute);
 city.active=key;
 city.baseline=metric(s,key);
 book.pin='city';
 return true;
}
export function cityRank(city?:City){
 return projectKeys.filter(key=>(city?.progress[key]??0)>=projects[key].target).length;
}
export function updateCity(s:State,city:City){
 settleDistricts(s,city);
 const key=city.active;
 const goal=projects[key].target;
 const value=city.progress[key]??0;
 if(value>=goal)return;
 const current=metric(s,key);
 const delta=current-city.baseline;
 city.baseline=current;
 if(delta<=0)return;
 const m=s.minute%1440;
 if(key==='commuter'&&!(m>=360&&m<540||m>=960&&m<1140))return;
 if(key==='hub'){
  const today=s.commerce.ledger.find(r=>r.day===Math.floor(s.minute/1440)+1);
  if(!today?.sales)return;
 }
 city.progress[key]=Math.min(goal,value+delta);
 if(city.progress[key]===goal){
  city.bonus+=450;
  city.news={project:key,day:Math.floor(s.minute/1440)+1};
  if(s.progress.book?.pin==='city')delete s.progress.book.pin;
 }
}
