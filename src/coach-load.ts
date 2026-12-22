import {carCapacity,carClass,length,type Trip,type TicketClass} from './railway.ts';

// Physical index zero is the first coach behind the engine in either direction.
export function seatCoach(trip:Trip,x:number,cls?:TicketClass){
 const {cars,direction}=trip.service;
 const load=trip.coachLoad??=cars.map(()=>0);
 const offset=42-length(cars)/2+8;
 let nearest=-1,best=Infinity;
 for(let i=0;i<cars.length;i++){
  if(load[i]>=carCapacity[cars[i]]||cls&&carClass(cars[i])!==cls)continue;
  const center=offset+6+i*12;
  const distance=Math.abs((direction==='east'?84-center:center)-(x+.5));
  if(distance<best){best=distance;nearest=i;}
 }
 if(nearest>=0)load[nearest]++;
 return nearest;
}
