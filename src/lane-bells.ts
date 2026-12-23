import {servicePlatform,type Lane,type Rail,type Trip} from './railway.ts';

export const bellEvents={
 trainArrival:['Kereta masuk','Arrival'],
 lastCall:['Panggilan akhir','Last call'],
 trainDeparture:['Berangkat','Departure'],
 passing:['Melintas langsung','Through train']
} as const;
export type BellEvent=keyof typeof bellEvents;
export const melodies={
 embun:['Embun','Dew',[1,3,5,8]],
 senja:['Senja','Dusk',[8,5,6,3,1]],
 melati:['Melati','Jasmine',[3,5,0,6,5,3]],
 kilat:['Kilat','Flash',[5,5,0,8,8]]
} as const;
export type Bell={voice:keyof typeof melodies|'custom'|'mute';notes:number[];tempo:number;volume:number};
export type LaneBells=Partial<Record<BellEvent,Bell>>;
export const solfege=['–','Do','Re','Mi','Fa','Sol','La','Si','Do′'];
const frequencies=[0,523.25,587.33,659.25,698.46,783.99,880,987.77,1046.5];
const clamp=(n:number,min:number,max:number)=>Number.isFinite(n)?Math.min(max,Math.max(min,Math.round(n))):100;

// Absent or invalid entries leave the original audio pack in control.
export function readBell(lane:Lane|undefined,event:BellEvent):Bell|undefined{
 const b=lane?.bells?.[event];
 if(!b)return;
 const {voice}=b;
 if(typeof voice!=='string'||(voice!=='custom'&&voice!=='mute'&&!Object.hasOwn(melodies,voice)))return;
 const notes=voice==='mute'?[]:voice==='custom'?b.notes:melodies[voice][2];
 if(!Array.isArray(notes)||notes.length>8||notes.some(n=>!Number.isInteger(n)||n<0||n>8)||
    (voice!=='mute'&&!notes.some(Boolean)))return;
 return {voice,notes:[...notes],tempo:clamp(b.tempo,60,180),volume:clamp(b.volume,1,100)};
}

export function tripBell(rail:Rail,trip:Trip,event:Exclude<BellEvent,'passing'>){
 const lane=rail.lanes.find(l=>l.id===trip.lane);
 if(!trip.service.pass){
  // The assigned track takes priority over a shared platform on the next row.
  const own=readBell(lane,event);
  if(own)return own;
  const platform=servicePlatform(rail,trip.service,trip.lane);
  return platform===lane?undefined:readBell(platform,event);
 }
 // A timetabled nonstop service gets one warning as it enters.
 const passing=readBell(lane,'passing');
 if(passing&&event!=='trainArrival')return {...passing,voice:'mute' as const};
 return passing;
}

export function bellScore(b:Bell){
 const beat=24/b.tempo;
 return b.voice==='mute'?[]:b.notes.flatMap((n,i)=>n?[{step:i,hz:frequencies[n],offset:i*beat}]:[]);
}

// A short metallic overtone decays before the body of each struck note.
export class BellPlayer{
 private voices=new Map<number,Set<OscillatorNode>>();
 play(ctx:AudioContext,lane:number,bell:Bell,volume:number,pan=0){
  this.stop(lane);
  if(bell.voice==='mute'||volume<=0)return;
  const notes=new Set<OscillatorNode>();
  this.voices.set(lane,notes);
  const out=ctx.createStereoPanner();
  out.pan.value=Math.max(-.85,Math.min(.85,pan));
  out.connect(ctx.destination);
  const now=ctx.currentTime;
  for(const {hz,offset} of bellScore(bell)){
   for(const [ratio,level,duration] of [[1,.062,.68],[2.71,.016,.24]]){
    const osc=ctx.createOscillator(),gain=ctx.createGain(),at=now+offset;
    osc.frequency.value=hz*ratio;
    gain.gain.setValueAtTime(0,at);
    gain.gain.linearRampToValueAtTime(level*volume*bell.volume/10000,at+.009);
    gain.gain.exponentialRampToValueAtTime(.000001,at+duration);
    osc.connect(gain).connect(out);
    notes.add(osc);
    osc.onended=()=>{
     notes.delete(osc);
     if(!notes.size){
      out.disconnect();
      if(this.voices.get(lane)===notes)this.voices.delete(lane);
     }
    };
    osc.start(at);osc.stop(at+duration+.01);
   }
  }
 }
 stop(lane?:number){
  for(const [id,notes] of this.voices){
   if(lane!==undefined&&lane!==id)continue;
   for(const note of notes)note.stop();
   this.voices.delete(id);
  }
 }
}
