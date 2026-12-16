import type {DepotJob} from './depot.ts';

// The three main lines run across the full yard, including its lawn.
// Above two tracks, the last strip is too narrow even for small structures.
export function yardBuildings(lanes:number){
 const base=lanes>=3?22.75:37.7;
 const limit=lanes===2?5:10;
 return [
  {model:0,x:98,size:8},{model:2,x:111,size:10},{model:4,x:125,size:9},
  {model:3,x:139,size:10},{model:1,x:152,size:8},{model:5,x:164,size:8},
 ].map(b=>({...b,y:base,size:Math.min(limit,b.size)}));
}

export function workshopLights(job:DepotJob|undefined,elapsed:number,animate:boolean){
 if(!job||job.total<=0||job.remaining<=0)return;
 const used=Math.max(0,job.total-job.remaining);
 // The train spends the first five game minutes moving into the workshop.
 const assembling=used>=5;
 return {
  segments:Math.min(10,Math.floor(10*used/job.total)),
  assembling,
  phase:animate&&assembling?(elapsed%2800)/2800:0,
 };
}
