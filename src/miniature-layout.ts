// Window centres, measured up from the pavement as a fraction of the
// square sprite. Low houses and stalls only have a ground floor.
const upstairs:Record<number,number>={2:.38,3:.34,4:.38,5:.405,6:.35,7:.365};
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
 const size=Math.min(width,Math.max(0,clearance-2));
 // Reserve the full tile, including the back edge of the new roofs.
 const upper=upstairs[model]??0;
 return {model,size,height:size,ground:size*(upper ? .11 : .145),upper:size*upper};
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

// Stagger lights by address. Leave a few homes occupied overnight.
export function windowLight(minute:number,address:number,shop:boolean){
 const m=(minute%1440+1440)%1440;
 if(!shop&&address%3===1)return 1;
 const open=shop?360:265+address*17%85;
 const close=shop?1260:1280+address*26%140;
 return Math.max(0,Math.min(1,(m-open)/15,(close-m)/15));
}
