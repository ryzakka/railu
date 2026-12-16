// Heights of the opaque area within each square, bottom-aligned town sprite.
const heights=[.72,.77,1,1,1,1,1,1,.84,.89,.85,.72,1,.81,1,1,1,1];
const streets=[
  // Four lots around the hall, followed by four lots along the river.
  [0,1,9,10, 11,10,0,9],
  [0,1,9,2, 11,15,10,9],
  [3,1,11,2, 15,9,10,0],
  [3,4,15,2, 5,11,9,0],
  [4,5,3,6, 15,11,2,9],
  [6,4,5,7, 15,3,2,6],
 ];
export function townFacade(level:number,plot:number,width:number,clearance:number){
 const model=streets[Math.max(0,Math.min(5,level-1))][plot%8];
 // Keep the pavement, passing traffic and neighbours free even after expansion.
 const size=Math.min(width,(clearance-2)/heights[model]);
 return {model,size,height:size*heights[model]};
}

export function solarAngle(minute:number){
 const m=((minute%1440)+1440)%1440;
 const arc=Math.min(1,Math.max(0,(m-330)/780));
 return {dx:Math.round(24*Math.cos(Math.PI*arc)),dy:Math.round(5+7*Math.abs(Math.cos(Math.PI*arc))),
  strength:Math.max(0,Math.min(1,(m-295)/90,(1155-m)/90))};
}

export function residentPose(index:number,time:number){
 const cycle=(time/1000+index*9)%38;
 const east=cycle<19;
 const leg=cycle%19;
 const walking=leg<14;
 const distance=Math.min(1,leg/14);
 return {position:east?distance:1-distance,dir:walking?(east?'east':'west'):'north',
  action:walking?'walk':'idle',frame:walking?Math.floor(leg*6)%4:0};
}
