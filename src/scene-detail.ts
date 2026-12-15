// Visual decorations only. Permanent strips, never claim cells or modify pathfinding.
export const windowColumns=[18,24,30,36,48,54,60] as const;
export const streetLamps=[7,19,31,53,65,77] as const;
export const wallFixtures=[{x:23,key:'wallPoster'},{x:29,key:'wallClock'},{x:35,key:'wallMap'},{x:37,key:'wallLantern'},{x:44,key:'wallLantern'},{x:53,key:'wallSchedule'},{x:59,key:'wallClock'},{x:64,key:'wallNotice'}] as const;
export const gardenBeds=[{x:2,y:1,w:11,h:2},{x:16,y:1,w:12,h:2},{x:31,y:1,w:9,h:2},{x:44,y:1,w:10,h:2},{x:58,y:1,w:11,h:2},{x:72,y:1,w:10,h:2}] as const;
export function terrainHash(x:number,y:number,salt=0){return ((Math.imul(x+47,73856093)^Math.imul(y+61,19349663)^Math.imul(salt+1,83492791))>>>0)/4294967296;}
export function staffPose(activity:string|undefined,walking:boolean,resting:boolean,frame:number,minute:number,id:number,animate:boolean){
 if(walking)return {pose:activity==='carry'?'carry':'walk',frame};
 if(activity==='carry')return {pose:'carry',frame:0};
 if(activity==='rest'&&resting)return {pose:'idle',frame:0}; // Do not sit on a floor if no rest seat exists.
 if(activity==='service'||activity==='clean')return {pose:'work',frame:animate?Math.floor(minute*2+id*.71)%2:0};
 return {pose:'idle',frame:0};
}
export const actorFade=(minute:number,spawned:number)=>Math.max(0,Math.min(1,(minute-spawned)/.85));
