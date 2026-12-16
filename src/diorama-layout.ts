import {platformStart,platformUsage,type Lane,type Trip} from './railway.ts';
import {doorTargets} from './living-motion.ts';
import {bridgeX} from './passengers.ts';

// The side lawns are 18 tiles wide. Leave the outer six tiles visible even
// when the player has purchased both six-tile extensions on a side.
export function neighbourhood(level:number,land:readonly number[]){
 const buildings:{x:number,y:number,size:number,model:number}[]=[];
 for(const right of [false,true]){
  const inner=right?2:0;
  const room=land.includes(inner+1)?6:land.includes(inner)?12:18;
  // The eastern level crossing occupies columns 79–83.
  const plots=right?(room===18?[[12,18,10]]:room===12?[[8.5,17,5]]:[]):room===18?[[4,15,7],[12.5,18,9]]:room===12?[[5.5,18,10]]:[[3,14,5]];
  for(const [i,[u,y,size]] of plots.entries()){
   const variety=(level-1+(right?1:0)+(i===1?2:0))%6;
   buildings.push({x:right?84-u:u,y,size,model:variety});
  }
 }
 return buildings;
}

// Reserve clear space for the route board, platform number, doors,
// crossing, marker posts and any lamps placed by the player.
export function platformDecor(lane:Lane,items:readonly {x:number,y:number}[]){
 const start=platformStart(lane),end=start+lane.platform,center=(start+end)/2;
 const blocked=[start+3.5,end-2.5,center,bridgeX+.5,41];
 for(const item of items)if(item.y>=lane.row-3&&item.y<lane.row)blocked.push(item.x+.5);
 const fixtures:{x:number,kind:'clock'|'flowers'|'freight'}[]=[];
 for(const x of [center+8,center-10,center+15,center-16,center+24,center-24]){
  if(x<start+3||x>end-3||blocked.some(b=>Math.abs(b-x)<2.5))continue;
  const cargo=platformUsage(lane)==='cargo';
  fixtures.push({x,kind:!fixtures.length?'clock':cargo?'freight':'flowers'});
  blocked.push(x);
 }
 return fixtures;
}

export function boardingMarks(trip:Trip,lane:Lane){
 if(!lane.platform||trip.lane!==lane.id||platformUsage(lane)==='cargo')return [];
 const start=platformStart(lane);
 return doorTargets(trip,lane).map(cell=>cell.x+.5).filter(x=>
  x>=start+.5&&x<=start+lane.platform-.5&&Math.abs(x-bridgeX-.5)>=1);
}

// Long pools of light at dawn and dusk, short ones around noon. Each pane
// moves by whole pixels and keeps the nearest wall free of spill.
export function windowProjection(minute:number,animate:boolean){
 const fromNoon=animate?minute%1440-720:0;
 const stretch=Math.min(12,Math.round(Math.abs(fromNoon)/30));
 return {dx:fromNoon>0?-stretch:stretch,dy:16+stretch};
}
