import {length,laneSignal,type Lane,type Rail,type Trip} from './railway.ts';
import {depotWidth} from './depot.ts';
import {vehiclePose,trainMotion} from './train-motion.ts';

export const crossingX=81;
export const switchStart=87,switchLength=28;
export function turnoutY(row:number,x:number){
 const t=Math.max(0,Math.min(1,(x-switchStart)/switchLength));
 return row+1-5*t*t*(3-2*t);
}

// The sprite is anchored at the bottom, one tile below the rail centre.
// Measure the chord between bogies so adjacent vehicles yaw independently.
export function junctionPose(t:Trip,lane:Lane,x:number,width:number){
 if(!t.through?.approach)return {...vehiclePose(lane,x),span:width};
 const a=turnoutY(lane.row,x-width/2),b=turnoutY(lane.row,x+width/2);
 const angle=Math.atan2(b-a,width);
 return {x:x-Math.sin(angle),y:(a+b)/2+Math.cos(angle),angle,span:Math.hypot(width,b-a)};
}

export function crossingClosed(trips:Trip[],minute:number){
 return trips.some(t=>{
  if(t.phase==='waiting'||t.phase==='stopped'||t.since>minute)return false;
  const east=t.service.direction==='east';
  if(!t.through&&(t.phase==='entering')===east)return false;
  const motion=trainMotion(t,minute,depotWidth);
  const distance=(east?1:-1)*(crossingX-motion.center),half=length(t.service.cars)/2+2;
  return distance>=-half&&distance<=half+Math.max(10,motion.velocity*5);
 });
}

export function signalAspect(r:Rail,lane:Lane,eastEnd:boolean){
 const run=r.trips.find(t=>t.phase!=='waiting'&&t.lane===lane.id)
  ??r.traffic?.active.find(t=>t.lane===lane.id||t.through.approach===lane.id);
 if(!run)return laneSignal(r,lane.id)?'green':'red';
 if(run.through?.approach===lane.id)return 'red';
 const exit=(run.service.direction==='east')===eastEnd;
 if(!exit)return 'red';
 if(run.phase==='stopped'){
  const depart=Math.max(run.meeting?.until??0,run.since+run.service.dwell);
  return depart-r.lastTick<=3?'amber':'red';
 }
 return run.phase==='leaving'||run.through?'green':'amber';
}
