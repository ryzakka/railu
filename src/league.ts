import type {CampaignWorld} from './progression.ts';
import {report} from './reviews.ts';

// Each competing station has a local market and a rotating weekly specialty.
// This is a scoring model. It never allocates trains on the player's tracks.
export function standings(w:CampaignWorld,now=w.minute){
 const week=Math.floor(now/10080);
 const rivals=(w.regional?.cities??[]).map((c,i)=>{
  const focus=(week+i)%3;
  const strength=[c.industry,c.tourism,c.economy][focus];
  const score=55+Math.floor(strength/4)+(i*11+week*7)%9+Math.min(5,Math.floor(c.served/300));
  return {name:c.name,focus,score};
 }).sort((a,b)=>b.score-a.score);
 const info=report(w.passengers,w.progress,now);
 const eligible=(w.progress?.level??1)>=2&&info.qualified;
 const place=1+rivals.filter(r=>r.score>info.points).length;
 return {week,rivals,place,eligible,won:eligible&&place===1&&rivals.length>0};
}
