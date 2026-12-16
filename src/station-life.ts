import {coachWindows,transitDoors} from './coach-layout.ts';
import {carCapacity,type Car} from './railway.ts';

// The unbuilt track reserve can shrink to a single tile. All bounds use
// logical pixels relative to the far rail. Each patch is anchored at its base.
export function vergePlan(lastRow:number,width:number,height:number,tile:number){
 const edge=(lastRow+2)*tile,room=height-edge;
 const patches:{kind:number,x:number,y:number,w:number,h:number}[]=[];
 if(room<12)return patches;
 const shallow=room<48;
 const order=[4,3,1,5,2,7,0,4,1,3,5,2,0,6,3,4];
 for(let j=0,x=0;x<width;j++){
  const w=shallow?64+j%3*8:112+(j*7%5)*12;
  const kind=shallow?6+j%2:order[j%order.length];
  const h=shallow?10:Math.min(room-8,Math.round(w*[.28,.28,.31,.22,.29,.28,.22,.22][kind]));
  const y=shallow?height-1:Math.min(height-2,edge+26+Math.floor(j*17%13)+h);
  if(width<w||width-x<w/2)break;
  patches.push({kind,x:Math.min(x+w/2,width-w/2),y,w,h});
  x+=w+(shallow?43:j%3===0?-16:8);
 }
 if(room>=120)for(let i=0;104+i*199<=width;i++){
  patches.push({kind:6+i%2,x:55+i*199,y:height-14-i%3*9,w:98,h:20});
 }
 return patches;
}

export type Pane={x:number,y:number,w:number,h:number};
const counts:Partial<Record<Car,number>>={economy:8,...coachWindows};
const panes=new Map<Car,Pane[]>();
// Match the window recesses drawn by refined-fleet.mjs. Doorways, sills
// and curtains are excluded so a rider cannot be painted across a door.
export function coachPanes(kind:Car):readonly Pane[]{
 const cached=panes.get(kind);
 if(cached)return cached;
 const n=counts[kind]??0,result:Pane[]=[];
 if(!n||kind==='baggage'||kind==='postal_express')return [];
 const pitch=Math.floor(576/n);
 const doors=transitDoors[kind]??[];
 for(let i=0;i<n;i++){
  if(kind==='economy'){
   result.push({x:37.75+i*15,y:22.25,w:10.25,h:7.5});
   continue;
  }
  const trim=kind==='sleeper'?19:6;
  const l=96+i*pitch+trim,r=96+(i+1)*pitch-4-trim;
  if(doors.some(d=>l<d+102&&r>d))continue;
  const top=kind==='panorama_observation'?68:kind==='highspeed_middle'?89:85;
  for(const y of kind==='double_deck'?[52,99]:[top]){
   const h=kind==='double_deck'?41:kind==='panorama_observation'?71:kind==='highspeed_middle'?36:kind==='dining'?30:47;
   result.push({x:l/4,y:(y+6)/4,w:(r-l)/4,h:(h-11)/4});
  }
 }
 panes.set(kind,result);
 return result;
}

// A few silhouettes suggest the train's occupancy. The simulation records
// boarding totals per trip, so no seat or car assignment is persisted.
export function occupiedPanes(cars:readonly Car[],boarded:number){
 const seats=cars.map(kind=>carCapacity[kind]?coachPanes(kind).length:0);
 const total=seats.reduce((a,b)=>a+b,0);
 const capacity=cars.reduce((a,k)=>a+carCapacity[k],0);
 const output=seats.map(()=>0);
 if(!boarded||!total||!capacity)return output;
 const visible=Math.min(total,Math.ceil(total*Math.sqrt(boarded/capacity)),boarded);
 for(let i=0,remaining=visible;remaining>0;i=(i+1)%cars.length){
  if(output[i]<seats[i]){output[i]++;remaining--;}
 }
 return output;
}
