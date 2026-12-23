// All dimensions in tiles. Leave rail reserves, expansion plots and the
// access fan of the depot clear even when the player buys another track.
export function countryPlots(lanes:number){
 const plots:{model:number,x:number,y:number,w:number}[]=[];
 function place(model:number,x:number,y:number,w:number){plots.push({model,x,y,w});}
 if(lanes===1){
  for(const [x,model,w] of [[5,3,9],[16,1,12],[29,0,9],[40,5,7],[52,2,10],[65,4,10],[74.5,3,7]])
   place(model,x,36.8,w);
 }
 // Across the river. The centre is kept open for the footbridge.
 for(const [x,model,w] of [[7,3,13],[20,4,15],[32,2,10],[50,0,11],[65,1,17],[80,4,14]])
  place(model,x,65,w);
 for(const [x,w] of [[6,12],[16,7],[33,11],[49,8],[58,10],[76,12],[85,6]])
  place(x%2?5:3,x,72+(x%3)*.5,w);
 for(const x of [5,18,29,54,66,77])place(x%2?5:3,x,riverLine(x)-3.1,6+x%4);
 // The upper lane continues past the old edge of the station map.
 for(const [i,model] of [3,2,4,1,5,3,0,4].entries()){
  const x=90+i*12;
  place(model,x,lanes===3?12:15-(i%2)*.25,lanes===3?6:10-i%3);
  if(lanes!==3)place([5,3,1,3,4,1,5,3][i],x+(i%2?2:-1),22.8-i%3*.6,9-i%2);
  if(i%2===0)place(5,x+6,lanes===3?11.8:14.8,4);
 }
 return plots;
}
export const riverLine=(x:number)=>49+1.4*Math.sin(x*.135)+.75*Math.cos(x*.23);
// Cap the whole sprite on the far bank, including the back of the paddy
// shelter and the canopy of each grove below the pedestrian path.
export function countryClearance(x:number,y:number,upper:number){
 if(y>65)return y-66.25;
 if(y===65)return y-55;
 if(x>=84)return y-(y>upper?upper+1:7.5);
 return y-27.5;
}

export function boatPose(elapsed:number){
 const phase=(elapsed%60000)/60000*2*Math.PI;
 const x=40-35*Math.cos(phase);
 return {x,y:riverLine(x)+.65*Math.sin(phase),east:phase<Math.PI};
}

// All dimensions here are world pixels. Crops follow the size of the plot,
// while the hut, stream and rows keep the same scale across renovations.
export function ricePlot(width:number,room:number){
 const w=Math.floor(width*.86),h=Math.floor(Math.min(room-4,w*.68));
 const shed=42;
 const split=Math.floor(w*.44);
 return {w,h,shed,split,inlet:split+4};
}

// Width in world pixels. A narrow reach at the footbridge and an irregular
// reedy inlet keep the navigation centreline free for the boat.
export function bankWidth(x:number,side:number){
 const e=Math.max(0,Math.min(1,(x-80)/6));
 const bank=48+7*Math.sin(x*.36+side)+4*Math.cos(x*.79+side*2)+2*Math.sin(x*1.73);
 const approach=Math.min(1,Math.abs(x-41)/4);
 return Math.round((44+(bank-44)*approach)*Math.sqrt(1-e*e)*(1-.22*e));
}

// Setbacks are visual only. Deduct them from the roof allowance too.
export function villageLot(x:number,y:number,upper:number,tile:number){
 const room=countryClearance(x,y,upper)*tile;
 const setback=Math.min(Math.floor(room*.14),7+Math.abs(Math.floor(x*13+y*7))%15);
 return {base:y*tile-setback,room:room-setback};
}

export function shopSign(model:number,x:number,y:number,upper:number){
 if(![1,11,15].includes(model))return model;
 if(y>=55)return x<60?'bakery':1;
 if(x>84)return y>upper?'news':'flowers';
 return model;
}
