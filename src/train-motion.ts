// Render-only fictional railway motion. No change to schedules, fares or dispatch.
import {length,movement,railPosition,type Lane,type Trip} from './railway.ts';
const clamp=(x:number)=>Math.max(0,Math.min(1,x));
const brakeStart=.48;
export const doorDuration=.7;
const ramp=1-brakeStart;
const norm=brakeStart+ramp/2;
// Integrated half-cosine speed ramp: continuous speed, zero acceleration at joins.
export function arrivalCurve(t:number){const f=clamp(t);if(f<=brakeStart)return f/norm;const u=(f-brakeStart)/ramp;return (brakeStart+ramp*(u/2+Math.sin(Math.PI*u)/(2*Math.PI)))/norm;}
export function departureCurve(t:number){return 1-arrivalCurve(1-clamp(t));}
export function arrivalSpeed(t:number){const f=clamp(t);return (f<=brakeStart?1:(1+Math.cos(Math.PI*(f-brakeStart)/ramp))/2)/norm;}
export function trainMotion(t:Trip,minute:number,eastEdge=84){const elapsed=Math.max(0,minute-t.since),f=clamp(elapsed/movement),east=t.service.direction==='east',dir=east?1:-1,half=length(t.service.cars)/2;
 if(t.through){
  const {speed,clear}=t.through;
  return {center:railPosition(t,minute),velocity:speed,progress:clamp(elapsed/(clear-t.since)),braking:false,departing:false};
 }
 const edgeDir=t.phase==='entering'?-dir:dir;
 const distance=(t.service.pass?Math.max(eastEdge-42,42):edgeDir>0?eastEdge-42:42)+half;
 const moving=t.phase==='entering'||t.phase==='leaving';
 const duration=t.phase==='leaving'&&!t.service.pass?movement-doorDuration:movement;
 const travelF=t.phase==='leaving'&&!t.service.pass?clamp((elapsed-doorDuration)/duration):f;
 const p=t.service.pass?f:t.phase==='entering'?arrivalCurve(f):departureCurve(travelF);
 const center=t.phase==='entering'?42-dir*distance*(1-p):t.phase==='leaving'?42+dir*distance*p:42;
 const velocity=!moving?0:t.service.pass?distance/movement:distance/duration*(t.phase==='entering'?arrivalSpeed(f):arrivalSpeed(1-travelF));
 return {center,velocity,progress:f,braking:t.phase==='entering'&&!t.service.pass&&f>brakeStart&&f<.97,departing:t.phase==='leaving'&&!t.service.pass&&f<.23};
}
export function vehiclePose(lane:Lane,center:number){return {x:center,y:lane.row+2,angle:0};}
export function orderedCars<T>(cars:readonly T[],east:boolean){return east?[...cars].reverse():[...cars];}
export function carIndex(index:number,count:number,east:boolean){return east?count-1-index:index-1;}
// Five discrete pixel frames; doors open once stopped and close before visible motion builds.
export function doorFrame(t:Trip,minute:number){if(t.service.pass)return 0;const elapsed=Math.max(0,minute-t.since);return t.phase==='stopped'?Math.min(4,Math.floor(elapsed*4/doorDuration)):t.phase==='leaving'?Math.max(0,4-Math.floor(elapsed*4/doorDuration)):0;}
export function doorTexture(frame:number){return frame===0?'closed':frame>=4?'open':`door${frame}`;}
