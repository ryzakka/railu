// Render-only movement: simulation still advances in whole game minutes.
import type {Cell,Dir} from './passengers.ts';
const copy=(p:Cell):Cell=>({x:p.x,y:p.y});
const dist=(a:Cell,b:Cell)=>Math.abs(a.x-b.x)+Math.abs(a.y-b.y);
const clamp=(v:number)=>Math.max(0,Math.min(1,v));
const direction=(a:Cell,b:Cell,fallback:Dir):Dir=>b.x>a.x?'east':b.x<a.x?'west':b.y>a.y?'south':b.y<a.y?'north':fallback;
type Segment={from:Cell,to:Cell,dir:Dir,length:number};
type Track={target:Cell,segments:Segment[],distance:number,phase:number,dir:Dir,seatFrom:number,seatTo:number};
export type ActorPose={x:number,y:number,dir:Dir,walking:boolean,frame:number,seatBlend:number,seated:boolean};
export class ActorMotion {
 private tracks=new Map<number,Track>();
 ensure(id:number,pos:Cell,dir:Dir='south',seated=false){if(!this.tracks.has(id))this.tracks.set(id,{target:copy(pos),segments:[],distance:0,phase:0,dir,seatFrom:Number(seated),seatTo:Number(seated)});}
 forget(id:number){this.tracks.delete(id);}
 retain(ids:Set<number>){for(const id of this.tracks.keys())if(!ids.has(id))this.tracks.delete(id);}
 // Called once per simulation tick, never per render frame.
 record(id:number,pos:Cell,dir:Dir|undefined=undefined,seated=false,route:readonly Cell[]=[],spawnFrom?:Cell){
  this.ensure(id,spawnFrom??pos,dir,spawnFrom?false:seated);const t=this.tracks.get(id)!;
  const start=t.target,segments:Segment[]=[];let from=start,lastDir=t.dir,total=0;
  // An actual two-cell porter route preserves the corner instead of cutting diagonally.
  const points=[...route,pos];
  for(const p of points){const n=dist(from,p);if(!n)continue;
   // Unexpected teleports (e.g. administrative relocation) snap, not slide through walls.
   if(n>2||from.x!==p.x&&from.y!==p.y){this.tracks.delete(id);this.ensure(id,pos,dir??t.dir,seated);return;}
   lastDir=direction(from,p,lastDir);segments.push({from:copy(from),to:copy(p),dir:lastDir,length:n});total+=n;from=p;
  }
  const phase=t.phase+t.distance;
  // Finish arriving before switching to the seated pose. Leaving a seat blends back to standing.
  this.tracks.set(id,{target:copy(pos),segments,distance:total,phase,dir:total?lastDir:(dir??t.dir),seatFrom:t.seatTo,seatTo:total?0:Number(seated)});
 }
 sample(id:number,fraction:number,strideScale=1):ActorPose|undefined {
  const t=this.tracks.get(id);if(!t)return;const f=clamp(fraction),travel=t.distance*f;
  let x=t.target.x,y=t.target.y,dir=t.dir,left=travel;
  for(const seg of t.segments){if(left<=seg.length){const a=clamp(left/seg.length);x=seg.from.x+(seg.to.x-seg.from.x)*a;y=seg.from.y+(seg.to.y-seg.from.y)*a;dir=seg.dir;break;}left-=seg.length;}
  const seatBlend=t.seatFrom+(t.seatTo-t.seatFrom)*clamp(f*4);
  return {x,y,dir,walking:t.distance>0,frame:Math.floor((t.phase+travel)*4/Math.max(1,strideScale)+1e-8)%4,seatBlend,seated:t.distance===0&&seatBlend>=.5};
 }
}
