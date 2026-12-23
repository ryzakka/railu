import {PlatformSound} from './platform-sound.ts';
import {PassingAudio} from './traffic-life.ts';
// Optional local recordings take precedence over synthesized station sounds.
import {audioTransition} from './atmosphere.ts';
import type {State} from './state.ts';
import {BellPlayer,readBell,tripBell,type Bell} from './lane-bells.ts';
import {effectsContext,preferences} from './experience.ts';
export type AudioSlot='stationLoop'|'rainLoop'|'trainArrival'|'doorOpen'|'trainDeparture';
type AudioManifest=Partial<Record<AudioSlot,string|null>>;
let manifest:AudioManifest={},loaded:Promise<void>|undefined,ready=false;
const slots:AudioSlot[]=['stationLoop','rainLoop','trainArrival','doorOpen','trainDeparture'];
export function localAudioPath(value:unknown){return typeof value==='string'&&/^[\w-]+\.(ogg|mp3|wav|m4a)$/i.test(value)?'./audio/'+value:null;}
function loadManifest(){return loaded??=fetch('./audio/world-audio.json').then(r=>r.ok?r.json():{}).then((r:unknown)=>{if(!r||typeof r!=='object')return;const raw=r as Record<string,unknown>;for(const k of slots)if(localAudioPath(raw[k]))manifest[k]=String(raw[k]);}).catch(()=>{}).finally(()=>{ready=true;});}
export class WorldAudio{
 private bells=new BellPlayer();
 private ring(lane:number,bell:Bell|undefined,pan:number){
  if(!bell)return false;
  if(bell.voice==='mute')return true;
  const ctx=effectsContext();
  if(ctx)this.bells.play(ctx,lane,bell,preferences.volume,pan);
  return true;
 }
 private whistles=new Set<number>();
 private lastCalls=new Set<number>();
 private shunt?:number;
 private fallback=new PlatformSound();
 private passing=new PassingAudio();
 private previous=new Map<number,string>();private initialized=false;private loop?:HTMLAudioElement;private current='';private shots=new Set<HTMLAudioElement>();private failed=new Set<string>();
 constructor(){void loadManifest();}
 private play(slot:AudioSlot,loop=false){const path=localAudioPath(manifest[slot]);if(!path||this.failed.has(path))return;const a=new Audio(path);a.loop=loop;a.volume=preferences.volume/100*(loop ? .25 : .5);a.preload='none';a.addEventListener('error',()=>{this.failed.add(path);this.shots.delete(a);},{once:true});if(!loop){this.shots.add(a);a.addEventListener('ended',()=>this.shots.delete(a),{once:true});}void a.play().catch(()=>{this.shots.delete(a);if(loop&&this.loop===a)this.loop=undefined;});return a;}
 update(s:State,speed:number,pan=0){
  this.passing.update(s,speed,lane=>this.ring(lane,readBell(s.rail.lanes.find(l=>l.id===lane),'passing'),pan));
  const active=preferences.effects&&preferences.volume>0&&!document.hidden&&speed>0&&speed<=5;const next=new Map(s.rail.trips.map(t=>[t.id,t.phase]));if(!active){this.stop();this.previous=next;this.initialized=false;return;}
  if(!ready){this.previous=next;this.initialized=false;return;}const wanted=s.progress.weather==='rain'&&localAudioPath(manifest.rainLoop)?'rainLoop':'stationLoop';if(wanted!==this.current){this.loop?.pause();this.loop=undefined;this.current=wanted;this.loop=this.play(wanted,true);}
  if(!localAudioPath(manifest[wanted]))this.fallback.mix(s,s.progress.weather==='rain');
  else this.fallback.stopBed();
  if(this.loop)this.loop.volume=preferences.volume/100*.25;
  for(const id of this.whistles)if(!next.has(id))this.whistles.delete(id);
  for(const id of this.lastCalls)if(!next.has(id))this.lastCalls.delete(id);
  for(const t of s.rail.trips){
   const left=Math.max(t.meeting?.until??0,t.since+t.service.dwell)-s.minute;
   if(t.phase==='stopped'&&!t.service.pass&&left>0&&left<=1&&!this.whistles.has(t.id)){
    this.whistles.add(t.id);
    if(this.initialized)this.fallback.signal('whistle',pan);
   }
   if(t.phase==='stopped'&&!t.service.pass&&left<=4&&left>0&&!this.lastCalls.has(t.id)){
    this.lastCalls.add(t.id);
    if(this.initialized&&!this.ring(t.lane,tripBell(s.rail,t,'lastCall'),pan))this.fallback.signal('lastCall',pan);
   }
  }
  const shunt=s.rail.depot?.lastCoupling;
  if(shunt&&this.shunt!==shunt.at&&s.minute-shunt.at<1&&this.initialized&&shunt.result==='done')this.fallback.signal('coupler',pan);
  this.shunt=shunt?.at;
  if(this.initialized)for(const t of s.rail.trips){
   const slot=audioTransition(this.previous.get(t.id)??'waiting',t.phase);
   if(!slot)continue;
   if(slot!=='doorOpen'&&this.ring(t.lane,tripBell(s.rail,t,slot),pan))continue;
   if(this.shots.size>=4)continue;
   if(localAudioPath(manifest[slot]))this.play(slot);
   else this.fallback.signal(slot,pan);
  }
  this.previous=next;this.initialized=true;
 }
 stop(){this.bells.stop();this.fallback.stop();this.passing.stop();this.loop?.pause();this.loop=undefined;this.current='';for(const a of this.shots)a.pause();this.shots.clear();}
}
