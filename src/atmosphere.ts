// RC8: visual-only helpers. Nothing here advances the simulation or changes a save.
export const lightingPeriods=[{minute:0,key:'night'},{minute:270,key:'predawn'},{minute:360,key:'dawn'},{minute:480,key:'morning'},{minute:600,key:'day'},{minute:1020,key:'day'},{minute:1110,key:'sunset'},{minute:1200,key:'night'},{minute:1440,key:'night'}] as const;
export function lightingAt(minute:number){const m=((minute%1440)+1440)%1440;const i=lightingPeriods.findIndex((p,j)=>j<lightingPeriods.length-1&&m>=p.minute&&m<lightingPeriods[j+1].minute);const a=lightingPeriods[Math.max(0,i)],b=lightingPeriods[Math.max(0,i)+1];const mix=(m-a.minute)/(b.minute-a.minute);const darkness:Record<string,number>={night:1,predawn:1,dawn:.3,morning:.12,day:0,sunset:.4};return {from:a.key,to:b.key,mix,night:darkness[a.key]*(1-mix)+darkness[b.key]*mix};}
export function frameAt(ms:number,count:number,interval:number,offset=0){return ((Math.floor(ms/interval)+offset)%count+count)%count;}
export const frameKey=(name:string,index:number)=>`fx_${name}_${String(index).padStart(2,'0')}`;
export function visualBudget(width:number,height:number){return width*height<500000?{birds:3,leaves:4,weatherScale:2.5}:{birds:5,leaves:7,weatherScale:2};}
export function trainVisual(phase:string,pass:boolean,night:number){return {doors:phase==='stopped'&&!pass?'green':phase==='leaving'&&!pass?'amber':null,headlight:night>.15,brake:phase==='entering'} as const;}
export function audioTransition(previous:string|undefined,next:string){if(!previous||previous===next)return null;return next==='entering'?'trainArrival':next==='stopped'?'doorOpen':next==='leaving'?'trainDeparture':null;}

// Weather belongs to the game clock. Pausing or reloading freezes the same shower.
export function showerStrength(minute:number){
 const pulse=.5+.5*Math.sin(minute*Math.PI/97);
 const front=.5+.5*Math.cos(minute*Math.PI/221);
 return .42+.36*pulse+.22*front;
}
