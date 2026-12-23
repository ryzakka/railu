import type {State} from './state.ts';
import type {City} from './city-projects.ts';

export const districts=['homes','market','junction'] as const;
export type District=typeof districts[number];
type RecordDay={day:number;boarded:number;missed:number;sales:number;punctual:number;earned:District[]};
export type DistrictPlan={
 tenants?:Partial<Record<District,boolean>>;
 residents?:number; migration?:number;
 works?:{district:District;until:number};
 feeder?:import('./feeder.ts').Feeder;
 riders?:{day:number;homes:number;junction:number};
 since:number;
 levels:Record<District,number>;
 stamps:Record<District,number>;
 history:RecordDay[];
};

export function newDistrictPlan(minute:number):DistrictPlan{
 return {since:Math.floor(minute/1440)+1,levels:{homes:0,market:0,junction:0},stamps:{homes:0,market:0,junction:0},history:[]};
}

export const populationSteps=[0,1500,3000,6000,10000];
export function settlement(plan?:DistrictPlan){
 const count=plan?.residents??1000;
 const tier=populationSteps.filter(n=>count>=n).length-1;
 const capacity=1600+3000*(plan?.levels.homes??0);
 return {count,tier,capacity,next:populationSteps[tier+1]};
}

export function districtOffer(plan:DistrictPlan,key:District){
 const tier=plan.levels[key];
 const price=[450,900,1500][tier];
 return {tier,price,required:tier+1,ready:tier<3&&plan.stamps[key]>=tier+1};
}

export function districtStats(s:State,day=Math.floor(s.minute/1440)+1){
 const row=s.progress.performance?.find(r=>r.day===day);
 const boarded=row?.boarded??0,missed=row?.missed??0;
 const punctual=(row?.completed??0)-(row?.delayed??0);
 const sales=s.commerce.ledger.find(r=>r.day===day)?.units??0;
 const goals={homes:boarded>=20&&boarded>=3*missed,market:sales>=10,junction:punctual>=3};
 return {boarded,missed,punctual,sales,goals};
}

// Performance and shop ledgers use one-based calendar days. Settle once,
// even when a journal refresh and a simulation tick occur at the same time.
export function settleDistricts(s:State,city:City){
 const plan=city.districts??=newDistrictPlan(s.minute);
 const day=Math.floor(s.minute/1440);
 if(day<plan.since||day<=(plan.history.at(-1)?.day??0))return;
 const {boarded,missed,punctual,sales,goals}=districtStats(s,day);
 const earned=districts.filter(key=>{
  const {tier,required}=districtOffer(plan,key);
  return goals[key]&&tier<3&&plan.stamps[key]<required;
 });
 const {count,capacity}=settlement(plan);
 // Housing limits arrivals. Retail and reliable rail access attract more households.
 const arrivals=Math.min(180,Math.floor(boarded/2))+Math.min(70,sales)*(1+plan.levels.market)
  +Math.min(8,Math.max(0,punctual))*(5+plan.levels.junction*3);
 plan.residents=Math.max(750,Math.min(capacity,count+arrivals-Math.min(180,2*missed)));
 plan.migration=plan.residents-count;
 for(const key of earned)plan.stamps[key]++;
 // A lone bad day never closes a business. Compare only consecutive days.
 const yesterday=plan.history.at(-1);
 if(yesterday?.day===day-1){
  const prior={homes:yesterday.boarded>=20&&yesterday.boarded>=3*yesterday.missed,
   market:yesterday.sales>=10,junction:yesterday.punctual>=3};
  for(const k of districts)if(prior[k]===goals[k]){
   (plan.tenants??={})[k]=goals[k];
  }
 }
 plan.history.push({day,boarded,missed,sales,punctual,earned});
 if(plan.history.length>7)plan.history.shift();
}

export function developDistrict(s:State,key:District,expectedTier:number){
 const plan=s.progress.book?.city?.districts;
 if(!plan||s.progress.level<2||!districts.includes(key))return false;
 const {tier,price,ready}=districtOffer(plan,key);
 if(!ready||tier!==expectedTier||s.money<price)return false;
 s.money-=price;
 plan.stamps[key]=0;
 plan.levels[key]++;
 plan.works={district:key,until:s.minute+90};
 return true;
}

export function districtDemand(plan:DistrictPlan|undefined,minute:number){
 if(!plan)return 1;
 const m=minute%1440;
 const peak=m>=360&&m<540||m>=960&&m<1140;
 return 1+.06*(peak?plan.levels.homes:plan.levels.junction);
}

// A local business adds half a growth step, up to the existing district cap.
export function localDemand(plan:DistrictPlan|undefined,minute:number){
 const base=districtDemand(plan,minute);
 const m=minute%1440;
 const district=m>=360&&m<540||m>=960&&m<1140?'homes':'junction';
 return plan?.tenants?.[district]?Math.min(1.18,base+.03):base;
}

// Separate the extra visitors from the existing 40-minute visitor cadence.
export function marketVisit(plan:DistrictPlan|undefined,minute:number){
 const m=minute%1440;
 if(plan?.tenants?.market&&plan.levels.market<3&&(m===730||m===1090))return true;
 return !!plan&&m>=500&&m<500+240*plan.levels.market&&(m-500)%120===0;
}

export function plotDistrict(x:number):District{
 return x>42?'junction':x<8?'homes':'market';
}
