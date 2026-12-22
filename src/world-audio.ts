import {PlatformSound} from './platform-sound.ts';
import {PassingAudio} from './traffic-life.ts';
// Optional local recordings take precedence over synthesized station sounds.
import {audioTransition} from './atmosphere.ts';
import type {State} from './state.ts';
import {preferences} from './experience.ts';
export type AudioSlot='stationLoop'|'rainLoop'|'trainArrival'|'doorOpen'|'trainDeparture';
type AudioManifest=Partial<Record<AudioSlot,string|null>>;
let manifest:AudioManifest={},loaded:Promise<void>|undefined,ready=false;
const slots:AudioSlot[]=['stationLoop','rainLoop','trainArrival','doorOpen','trainDeparture'];
export function localAudioPath(value:unknown){return typeof value==='string'&&/^[\w-]+\.(ogg|mp3|wav|m4a)$/i.test(value)?'./audio/'+value:null;}
function loadManifest(){return loaded??=fetch('./audio/world-audio.json').then(r=>r.ok?r.json():{}).then((r:unknown)=>{if(!r||typeof r!=='object')return;const raw=r as Record<string,unknown>;for(const k of slots)if(localAudioPath(raw[k]))manifest[k]=String(raw[k]);}).catch(()=>{}).finally(()=>{ready=true;});}
export class WorldAudio{
 private fallback=new PlatformSound();
 private passing=new PassingAudio();
 private previous=new Map<number,string>();private initialized=false;private loop?:HTMLAudioElement;private current='';private shots=new Set<HTMLAudioElement>();private failed=new Set<string>();
 constructor(){void loadManifest();}
 private play(slot:AudioSlot,loop=false){const path=localAudioPath(manifest[slot]);if(!path||this.failed.has(path))return;const a=new Audio(path);a.loop=loop;a.volume=preferences.volume/100*(loop ? .25 : .5);a.preload='none';a.addEventListener('error',()=>{this.failed.add(path);this.shots.delete(a);},{once:true});if(!loop){this.shots.add(a);a.addEventListener('ended',()=>this.shots.delete(a),{once:true});}void a.play().catch(()=>{this.shots.delete(a);if(loop&&this.loop===a)this.loop=undefined;});return a;}
 update(s:State,speed:number,pan=0){this.passing.update(s,speed);const active=preferences.effects&&preferences.volume>0&&!document.hidden&&speed>0&&speed<=5;const next=new Map(s.rail.trips.map(t=>[t.id,t.phase]));if(!active){this.stop();this.previous=next;this.initialized=false;return;}
  if(!ready){this.previous=next;this.initialized=false;return;}const wanted=s.progress.weather==='rain'&&localAudioPath(manifest.rainLoop)?'rainLoop':'stationLoop';if(wanted!==this.current){this.loop?.pause();this.loop=undefined;this.current=wanted;this.loop=this.play(wanted,true);}
  if(!localAudioPath(manifest[wanted]))this.fallback.mix(s,s.progress.weather==='rain');
  else this.fallback.stopBed();
  if(this.loop)this.loop.volume=preferences.volume/100*.25;
  if(this.initialized)for(const [id,phase] of next){const slot=audioTransition(this.previous.get(id)??'waiting',phase);if(slot&&this.shots.size<4){
    if(localAudioPath(manifest[slot]))this.play(slot);
    else this.fallback.signal(slot,pan);
   }}
  this.previous=next;this.initialized=true;
 }
 stop(){this.fallback.stop();this.passing.stop();this.loop?.pause();this.loop=undefined;this.current='';for(const a of this.shots)a.pause();this.shots.clear();}
}
