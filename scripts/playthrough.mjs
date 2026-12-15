// Reproducible first half-hour at normal and maximum manual speed. No time spent in menus.
import assert from 'node:assert/strict';
import {freshGame,advance} from '../src/state.ts';
import {acceptOffer,addContractService} from '../src/regional.ts';
import {campaignStatus,goodsSold,served,renovate} from '../src/progression.ts';
import {beginTasks,availableRewards,collectReward} from '../src/task-book.ts';
import {openingArrivalTime,recommendedOpeningOffer} from '../src/opening-mission.ts';
import {recommendedSecondOffer} from '../src/station-grants.ts';
import {movement,scheduleConflicts} from '../src/railway.ts';

function activate(s,o){
 assert.ok(acceptOffer(s,o.id));
 const c=s.regional.contracts.at(-1);
 for(const w of c.windows){
  const draft={name:o.operatorName,owner:'external',usage:'passenger',cars:o.cars,livery:o.livery,
   from:o.origin,to:o.destination,direction:o.direction,days:w.days,dwell:w.minDwell,
   travel:120,preferred:1,trackPolicy:'fixed',pass:false,fare:0,fee:o.fee,enabled:true};
  let minute=openingArrivalTime(w,s.minute,movement);
  while(minute<=w.endMinute&&scheduleConflicts(s.rail,{...draft,minute}).length)minute++;
  assert.ok(addContractService(s,c.id,w.id,{...draft,minute,enabled:false}));
 }
}
for(const speed of [1,5]){
 for(const strategy of ['idle','one','two']){
  const s=freshGame(),book=beginTasks(s);
  if(strategy!=='idle')activate(s,recommendedOpeningOffer(s));
  const start=s.minute;
  let first,levelUp,previous=start,maxGap=0,count=0,bonuses=0;
  for(let i=0;i<1800;i++){
   advance(s,1,speed);
   if(s.rail.completed!==count){
    maxGap=Math.max(maxGap,s.minute-previous);
    previous=s.minute;
    count=s.rail.completed;
    if(!first){
     first=i+1;
     if(strategy==='two')activate(s,recommendedSecondOffer(s));
    }
   }
   if(strategy!=='idle'&&i%30===29){
    for(const id of availableRewards(s,book).keys())bonuses+=collectReward(s,id);
    if(!levelUp&&renovate(s))levelUp=i+1;
   }
  }
  console.log(JSON.stringify({speed,strategy,first,levelUp,maxGapSeconds:maxGap/(2*speed),trips:count,people:served(s),sold:goodsSold(s),money:s.money,bonuses,chapter:campaignStatus(s).current?.id}));
 }
}
