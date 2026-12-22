import type {Rail,Unit} from './railway.ts';

export type Care='wash'|'service'|'overhaul';
export const burnsFuel=(u:Unit)=>u.kind==='loco'&&/diesel|steam/.test(u.model);
export type Condition={fuel?:number,runs:number;clean:number;wheels:number;engine:number;last?:number};
export function condition(u:Unit):Condition{
 return u.condition??{runs:0,clean:100,wheels:100,engine:100};
}
export function wear(r:Rail,id:number,travel:number){
 let extra=0;
 const ids=r.fleet.find(f=>f.id===id)?.unitIds??[];
 const wear=Math.max(1,Math.min(5,Math.ceil(travel/120)));
 for(const u of r.units??[]){
  if(!ids.includes(u.id))continue;
  const c=u.condition??={...condition(u)};
  c.runs++;
  if(burnsFuel(u)){
   const need=wear*5;
   if((c.fuel??100)<need){extra+=12;c.fuel=100;}
   c.fuel=(c.fuel??100)-need;
  }
  c.clean=Math.max(0,c.clean-4);
  c.wheels=Math.max(0,c.wheels-wear);
  if(u.kind==='loco')c.engine=Math.max(0,c.engine-wear-1);
  if(c.clean<40)extra+=2;
  if(Math.min(c.engine,c.wheels)<50)extra+=8;
 }
 return extra;
}

export function careOffer(u:Unit){
 const c=condition(u);
 const health=Math.min(c.wheels,c.engine);
 if(health<35)return {kind:'overhaul',minutes:60,cost:180} as const;
 if(health<=70)return {kind:'service',minutes:30,cost:85} as const;
 if(c.clean<100)return {kind:'wash',minutes:12,cost:24} as const;
}

export function finishCare(u:Unit,kind:Care,at:number){
 const c=u.condition??={...condition(u)};
 c.clean=100;c.last=at;
 if(burnsFuel(u))c.fuel=100;
 if(kind!=='wash')c.engine=c.wheels=100;
}
