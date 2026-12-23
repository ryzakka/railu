import {findPath,entrance,topology,type Cell} from './passengers.ts';
import {ticketMachineApproach} from './ticket-machines.ts';
import {platformStart} from './railway.ts';
import type {State,Item} from './state.ts';

// A walking minute is one tile at normal pace. Queueing, service and
// individual sprint/slowdown decisions are deliberately excluded.
export function studyWalk(s:State,item:Item){
 const world={...s,items:[...s.items.filter(i=>i.id!==item.id),item]};
 const front=item.kind==='ticketMachine'?ticketMachineApproach(item):{x:item.x+1,y:item.y+2};
 const approach=findPath(topology(world),entrance,front);
 const lane=s.rail.lanes.find(l=>l.platform&&l.usage!=='cargo');
 if(!approach||!lane)return;
 const end={x:Math.floor(platformStart(lane)+lane.platform/2),y:lane.row-2};
 const t=topology(world,'passenger'),gate=s.items.find(i=>i.kind==='ticketGate');
 const routes=(gate?[gate.x,gate.x+1].map(x=>({x,y:gate.y})):[front]).flatMap(stop=>{
  const a=findPath(t,front,stop),b=findPath(t,stop,end);
  return a&&b?[[...a,...b]]:[];
 }).sort((a,b)=>a.length-b.length);
 const onward=routes[0];
 if(!onward)return;
 const path=[...approach,...onward];
 const density=new Map<number,number>();
 for(const p of s.passengers.people){
  const id=p.pos.y*84+p.pos.x;
  density.set(id,1+(density.get(id)??0));
 }
 const crowded=(p:Cell)=>(density.get(p.y*84+p.x)??0)>=2;
 return {approach,onward,crowded,minutes:path.length,track:lane.id,hot:path.filter(crowded).length};
}
