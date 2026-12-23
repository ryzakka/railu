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

export type Pact={week:number;city:string;kind:'partner'|'challenge';days:number[]};
export function activePact(w:CampaignWorld){
 const pact=w.progress?.book?.pact;
 if(pact?.week===Math.floor(w.minute/10080))return pact;
}
export function choosePact(w:CampaignWorld,kind:Pact['kind'],expectedWeek:number){
 const book=w.progress?.book;
 if(!book||activePact(w)||w.progress!.level<2)return false;
 const {week,rivals}=standings(w);
 const city=rivals[0]?.name;
 if(!city||week!==expectedWeek)return false;
 book.pact={week,city,kind,days:[]};
 return true;
}
export function networkDemand(w:CampaignWorld,city:string){
 const pact=activePact(w);
 return pact?.kind==='partner'&&pact.city===city?1.08:1;
}
export function creditPassage(w:CampaignWorld,city:string,scheduled:number){
 const pact=activePact(w),day=Math.floor(scheduled/1440);
 if(!pact||pact.city!==city||Math.floor(day/7)!==pact.week||pact.days.includes(day))return;
 pact.days.push(day);
 if(pact.kind==='challenge'&&pact.days.length===3)w.progress!.book!.bank+=180;
}
