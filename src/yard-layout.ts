import type {DepotJob} from './depot.ts';

// Water tank, signal box, engine shed, warehouse, boiler, control tower.
// Positions are local to the bottom-centred sprites in the town sheet.
export const yardSprites=[
 {model:18,light:0},{model:16,light:.37},{model:8,light:.13},
 {model:19,light:.18},{model:17,light:.16},{model:20,light:.27},
];
export function chimneyMouth(overhead:boolean,side:number){
 return overhead ? {x:.275+side*.085,y:.94} : {x:side*.16,y:.89};
}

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
