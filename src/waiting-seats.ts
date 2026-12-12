import {catalog,isWaitingSeat} from './catalog.ts';
import type {Cell,Passenger} from './passengers.ts';

type SeatFixture={kind:string;x:number;y:number};

export function waitingSeatCells(item:SeatFixture):Cell[]{
 if(!isWaitingSeat(item.kind))return [];
 return Array.from({length:catalog[item.kind].w},(_,col)=>({x:item.x+col,y:item.y+1}));
}

export function waitingSeatOccupied(item:SeatFixture,people:readonly Passenger[]){
 return waitingSeatCells(item).some(cell=>people.some(p=>p.seated&&p.pos.x===cell.x&&p.pos.y===cell.y));
}
