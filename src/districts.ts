import type {State} from './state.ts';
import type {City} from './city-projects.ts';

export const districts=['homes','market','junction'] as const;
export type District=typeof districts[number];
type RecordDay={day:number;boarded:number;missed:number;sales:number;punctual:number;earned:District[]};
export type DistrictPlan={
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
 for(const key of earned)plan.stamps[key]++;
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

// Separate the extra visitors from the existing 40-minute visitor cadence.
export function marketVisit(plan:DistrictPlan|undefined,minute:number){
 const m=minute%1440;
 return !!plan&&m>=500&&m<500+240*plan.levels.market&&(m-500)%120===0;
}

export function plotDistrict(x:number):District{
 return x>42?'junction':x<8?'homes':'market';
}
