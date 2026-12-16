// All dimensions in tiles. Leave rail reserves, expansion plots and the
// access fan of the depot clear even when the player buys another track.
export function countryPlots(lanes:number){
 const plots:{model:number,x:number,y:number,w:number}[]=[];
 function place(model:number,x:number,y:number,w:number){plots.push({model,x,y,w});}
 if(lanes===1){
  for(const [i,model] of [3,1,0,3,2,1,3].entries())place(model,6+12*i,36.8,i%2?9:10);
 }
 // Across the river. The centre is kept open for the footbridge.
 for(const [x,model,w] of [[7,3,13],[20,4,15],[32,2,10],[50,0,11],[65,1,17],[80,4,14]])
  place(model,x,65,w);
 for(const x of [5,15,26,36,49,60,71,83])place(x%2?5:3,x,73,10);
 for(const x of [5,18,30,54,66,78])place(x%3===0?5:3,x,riverLine(x)-3.1,8);
 // The upper lane continues past the old edge of the station map.
 for(const [i,model] of [3,2,4,1,5,3,0,4].entries()){
  const x=90+i*12;
  place(model,x,lanes===3?12:15-(i%2)*.25,lanes===3?6:10-i%3);
  if(lanes!==3)place([5,3,1,3,4,1,5,3][i],x+(i%2?2:-1),22.8-i%3*.6,9-i%2);
  if(i%2===0)place(5,x+6,lanes===3?11.8:16.8,4);
 }
 return plots;
}
export const riverLine=(x:number)=>49+1.4*Math.sin(x*.135)+.75*Math.cos(x*.23);
export function boatPose(elapsed:number){
 const phase=(elapsed%60000)/60000*2*Math.PI;
 const x=40-35*Math.cos(phase);
 return {x,y:riverLine(x)+.65*Math.sin(phase),east:phase<Math.PI};
}
