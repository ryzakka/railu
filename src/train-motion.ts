// Render-only fictional railway motion. No change to schedules, fares or dispatch.
import {length,movement,trackRow,type Lane,type Trip} from './railway.ts';
const clamp=(x:number)=>Math.max(0,Math.min(1,x));
const brakeStart=.48;
export const doorDuration=.7;
const ramp=1-brakeStart;
const norm=brakeStart+ramp/2;
// Integrated half-cosine speed ramp: continuous speed, zero acceleration at joins.
export function arrivalCurve(t:number){const f=clamp(t);if(f<=brakeStart)return f/norm;const u=(f-brakeStart)/ramp;return (brakeStart+ramp*(u/2+Math.sin(Math.PI*u)/(2*Math.PI)))/norm;}
export function departureCurve(t:number){return 1-arrivalCurve(1-clamp(t));}
export function arrivalSpeed(t:number){const f=clamp(t);return (f<=brakeStart?1:(1+Math.cos(Math.PI*(f-brakeStart)/ramp))/2)/norm;}
export function trainMotion(t:Trip,minute:number){const elapsed=Math.max(0,minute-t.since),f=clamp(elapsed/movement),east=t.service.direction==='east',dir=east?1:-1,half=length(t.service.cars)/2,distance=42+half;
 const moving=t.phase==='entering'||t.phase==='leaving';
 const duration=t.phase==='leaving'&&!t.service.pass?movement-doorDuration:movement;
 const travelF=t.phase==='leaving'&&!t.service.pass?clamp((elapsed-doorDuration)/duration):f;
 const p=t.service.pass?f:t.phase==='entering'?arrivalCurve(f):departureCurve(travelF);
 const center=t.phase==='entering'?42-dir*distance*(1-p):t.phase==='leaving'?42+dir*distance*p:42;
 const velocity=!moving?0:t.service.pass?distance/movement:distance/duration*(t.phase==='entering'?arrivalSpeed(f):arrivalSpeed(1-travelF));
 return {center,velocity,progress:f,braking:t.phase==='entering'&&!t.service.pass&&f>brakeStart&&f<.97,departing:t.phase==='leaving'&&!t.service.pass&&f<.23};
}
// The centre of a rigid vehicle follows the chord between both ends of the bend.
export function vehiclePose(lane:Lane,center:number,width:number){const a=trackRow(lane,center-width/2),b=trackRow(lane,center+width/2);return {x:center,y:(a+b)/2+2,angle:Math.atan2(b-a,width)};}
export function orderedCars<T>(cars:readonly T[],east:boolean){return east?[...cars].reverse():[...cars];}
export function carIndex(index:number,count:number,east:boolean){return east?count-1-index:index-1;}
// Five discrete pixel frames; doors open once stopped and close before visible motion builds.
export function doorFrame(t:Trip,minute:number){if(t.service.pass)return 0;const elapsed=Math.max(0,minute-t.since);return t.phase==='stopped'?Math.min(4,Math.floor(elapsed*4/doorDuration)):t.phase==='leaving'?Math.max(0,4-Math.floor(elapsed*4/doorDuration)):0;}
export function doorTexture(frame:number){return frame===0?'closed':frame>=4?'open':`door${frame}`;}
