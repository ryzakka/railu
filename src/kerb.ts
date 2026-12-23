import type {Passenger} from './passengers.ts';
export type Kerb='taxi'|'bus'|'car';
export function vehicleFor(p:Passenger):Kerb|undefined{
 if(p.feeder||p.kind!=='departure')return;
 if(p.family)return 'car';
 return ([undefined,'taxi','bus','car'] as const)[p.id%4];
}
// Public pavement, one cell a minute. Parties share a stop and enter together.
export function dropOff(p:Passenger,lead:number){
 const vehicle=vehicleFor(p);
 if(!vehicle||lead<64)return;
 const x=vehicle==='bus'?36:44;
 p.vehicle=vehicle;
 p.pos={x,y:8};p.prev={...p.pos};p.phase='wait';
}
export function walkFromKerb(p:Passenger,now:number){
 if(!p.vehicle||p.spawned+4<now)return false;
 const d=p.vehicle==='bus'?-1:1;
 const left=Math.max(0,p.spawned+4-now);
 p.pos={x:40+d*left,y:8};
 p.dir=d>0?'west':'east';p.walked=left<4;p.emotion='waiting';
 if(!left){p.phase='ticket';p.queueSince=now;}
 return true;
}
