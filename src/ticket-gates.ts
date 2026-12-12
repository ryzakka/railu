import type {Cell,Passenger} from './passengers.ts';

export const mainGateSite={x:40,y:20} as const;

export function ticketGateSite(walkable:(pos:Cell)=>boolean,x:number,y:number){
 return x===mainGateSite.x&&y===mainGateSite.y&&gateFits(walkable,{x,y});
}

export function gateFits(walkable:(pos:Cell)=>boolean,gate:Cell){
 return [gate.x,gate.x+1].every(x=>[gate.y-1,gate.y,gate.y+1].every(y=>walkable({x,y})));
}

export function gateTile(gate:Cell,pos:Cell){
 return pos.y===gate.y&&pos.x>=gate.x&&pos.x<gate.x+2;
}

export function ticketGateCorridor(gate:Cell,pos:Cell){
 return Math.abs(pos.y-gate.y)<=1&&pos.x>=gate.x&&pos.x<gate.x+2;
}

export function gatePassKey(p:Pick<Passenger,'serviceId'|'scheduled'>){
 return p.serviceId+':'+p.scheduled;
}

export function ticketGateOpen(gate:Cell,people:readonly Passenger[]){
 return people.some(p=>gateTile(gate,p.pos)||gateTile(gate,p.prev));
}
