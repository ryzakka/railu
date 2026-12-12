import type {Cell,Passenger} from './passengers.ts';

export const mainGateSite={x:40,y:20} as const;

export function ticketGateSite(walkable:(pos:Cell)=>boolean,x:number,y:number){
 return x===mainGateSite.x&&y===mainGateSite.y
  &&[x,x+1].every(col=>[y-1,y,y+1].every(row=>walkable({x:col,y:row})));
}

export function ticketGateCorridor(gate:Cell,pos:Cell){
 return Math.abs(pos.y-gate.y)<=1&&pos.x>=gate.x&&pos.x<gate.x+2;
}

export function gatePassKey(p:Pick<Passenger,'serviceId'|'scheduled'>){
 return p.serviceId+':'+p.scheduled;
}

export function ticketGateOpen(gate:Cell,people:readonly Passenger[]){
 const inside=(pos:Cell)=>pos.y===gate.y&&pos.x>=gate.x&&pos.x<gate.x+2;
 return people.some(p=>inside(p.pos)||inside(p.prev));
}
