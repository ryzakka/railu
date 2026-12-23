import {effectsContext,preferences} from './experience.ts';
import {showerStrength} from './atmosphere.ts';
import type {State} from './state';

// Local fallback when the audio pack has no recording for a slot.
export class PlatformSound{
 private bed?:{source:AudioBufferSourceNode;filter:BiquadFilterNode;gain:GainNode};
 private notes=new Set<OscillatorNode>();
 private buffer?:AudioBuffer;
 private nextMix=0;
 mix(s:State,rain:boolean){
  const ctx=effectsContext();
  if(!ctx||ctx.state!=='running'||ctx.currentTime<this.nextMix)return;
  this.nextMix=ctx.currentTime+.2;
  if(!this.bed){
   const source=ctx.createBufferSource(),gain=ctx.createGain(),filter=ctx.createBiquadFilter();
   if(!this.buffer){
    this.buffer=ctx.createBuffer(1,3*ctx.sampleRate,ctx.sampleRate);
    const data=this.buffer.getChannelData(0);
    for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1;
   }
   source.buffer=this.buffer;
   source.loop=true;
   filter.type='bandpass';
   gain.gain.value=0;
   source.connect(filter).connect(gain).connect(ctx.destination);
   source.start();
   this.bed={source,gain,filter};
  }
  const {gain,filter}=this.bed;
  const crowd=Math.min(1,s.passengers.people.length/36);
  const m=s.minute%1440;
  const night=m<300||m>=1320,peak=m>=360&&m<540||m>=960&&m<1140;
  const volume=rain?.075*showerStrength(s.minute):(.004+.03*crowd)*(night?.4:peak?1.2:1);
  filter.frequency.setTargetAtTime(rain?2200:night?230:peak?580:430,ctx.currentTime,.24);
  gain.gain.setTargetAtTime(volume*preferences.volume/100,ctx.currentTime,.28);
 }
 signal(slot:string,pan:number){
  const ctx=effectsContext();
  if(!ctx||ctx.state!=='running'||this.notes.size>=6)return;
  const tones=slot==='coupler'?[128,78]:slot==='whistle'?[1530,1620]:slot==='lastCall'?[784,988,784]:slot==='trainArrival'?[659,494]:slot==='doorOpen'?[880,1109]:[392,523,659];
  const stereo=ctx.createStereoPanner();
  stereo.pan.value=Math.max(-.85,Math.min(.85,pan));
  stereo.connect(ctx.destination);
  for(const [i,hz] of tones.entries()){
   const note=ctx.createOscillator(),gain=ctx.createGain(),start=ctx.currentTime+i*.17;
   note.frequency.value=hz;
   gain.gain.setValueAtTime(0,start);
   gain.gain.linearRampToValueAtTime(.052*preferences.volume/100,start+.022);
   gain.gain.exponentialRampToValueAtTime(.0001,start+.54);
   note.connect(gain).connect(stereo);
   this.notes.add(note);
   note.onended=()=>this.notes.delete(note);
   note.start(start);note.stop(start+.55);
  }
 }
 stopBed(){
  this.bed?.source.stop();this.bed=undefined;
 }
 stop(){
  this.stopBed();
  for(const note of this.notes)note.stop();
  this.notes.clear();
 }
}
