import assert from 'node:assert/strict';
import test from 'node:test';
import {fresh,migrate} from '../src/state.ts';
import {addLane,type Trip} from '../src/railway.ts';
import {bellScore,melodies,readBell,tripBell,type Bell} from '../src/lane-bells.ts';
import {WorldAudio} from '../src/world-audio.ts';
import {preferences} from '../src/experience.ts';

function chime(...notes:number[]):Bell{
 return {voice:'custom',notes,tempo:100,volume:75};
}
function setup(){
 const s=fresh();
 assert.ok(addLane(s));
 const [a,b]=s.rail.lanes;
 const service={...s.rail.services[0],preferred:2};
 const t:Trip={id:10,lane:1,service,scheduled:390,since:360,phase:'entering'};
 return {s,a,b,t};
}

test('lane bells follow the actual track and persist separately across saves',()=>{
 const {s,a,b,t}=setup();
 assert.equal(tripBell(s.rail,t,'trainArrival'),undefined);
 a.bells={trainArrival:chime(1,3,5),lastCall:chime(7)};
 b.bells={trainArrival:chime(8,0,2),trainDeparture:chime(4)};
 const r=migrate(JSON.parse(JSON.stringify(s)))!.rail;
 assert.deepEqual(tripBell(r,t,'trainArrival'),a.bells.trainArrival);
 assert.equal(tripBell(r,t,'trainDeparture'),undefined);
 t.lane=2;
 assert.deepEqual(tripBell(r,t,'trainArrival'),b.bells.trainArrival);
 assert.equal(tripBell(r,t,'lastCall'),undefined);
 assert.ok(addLane(s));
 assert.equal(s.rail.lanes[2].bells,undefined);
});

test('adjacent platforms supply a fallback except when explicitly silenced or passing',()=>{
 const {s,a,b,t}=setup();
 b.platform=a.platform;a.platform=0;
 b.bells={lastCall:chime(7),passing:chime(5)};
 assert.deepEqual(tripBell(s.rail,t,'lastCall'),chime(7));
 a.bells={lastCall:{...chime(),voice:'mute'}};
 assert.equal(tripBell(s.rail,t,'lastCall')?.voice,'mute');
 t.service.pass=true;
 assert.equal(tripBell(s.rail,t,'trainArrival'),undefined);
 a.bells.passing=chime(4);
 assert.deepEqual(tripBell(s.rail,t,'trainArrival'),chime(4));
 assert.equal(tripBell(s.rail,t,'trainDeparture')?.voice,'mute');
});

test('composed rests occupy beats and invalid save entries fall back safely',()=>{
 const {a}=setup();
 const b=chime(1,0,8);
 b.tempo=120;
 assert.deepEqual(bellScore(b),[{step:0,hz:523.25,offset:0},{step:2,hz:1046.5,offset:.4}]);
 for(const notes of [[],[0,0],[-1],[9],[2.5],Array(9).fill(2)]){
  a.bells={passing:chime(...notes)};
  assert.equal(readBell(a,'passing'),undefined);
 }
 a.bells={passing:{...chime(),voice:'melati',volume:999,tempo:0}};
 const copy=readBell(a,'passing')!;
 assert.deepEqual(copy.notes,melodies.melati[2]);
 assert.equal(copy.volume,100);
 assert.equal(copy.tempo,60);
 copy.notes.pop();
 assert.equal(readBell(a,'passing')?.notes.length,6);
});

test('automatic chimes play once per event, respect pause and leave the door cue intact',async t=>{
 const {s,a,b,t:train}=setup();
 a.bells={trainArrival:chime(1),lastCall:chime(2),trainDeparture:{...chime(),voice:'mute'},passing:chime(3)};
 b.bells={passing:chime(4)};
 const heard:number[]=[];
 const param={value:0,setValueAtTime(){},linearRampToValueAtTime(){},exponentialRampToValueAtTime(){},setTargetAtTime(){}};
 class Context{
  currentTime=1;state='running';sampleRate=100;
  createOscillator(){
   const frequency={...param};
   return {frequency,connect:link,start(){heard.push(frequency.value);},stop(){}};
  }
  createBuffer(){return {getChannelData:()=>[]};}
  createBufferSource(){return {connect:link,start(){},stop(){}};}
  createBiquadFilter(){return {frequency:param,connect:link};}
  createGain(){return {gain:param,connect:link};}
  createStereoPanner(){return {pan:param,connect:link};}
 }
 const link=(node:unknown)=>node;
 const globals={document:{hidden:false},AudioContext:Context,fetch:async()=>({ok:true,json:async()=>({})})};
 const initial=preferences.effects,fetchBefore=globalThis.fetch;
 t.after(()=>{
  for(const key of Object.keys(globals))Reflect.deleteProperty(globalThis,key);
  globalThis.fetch=fetchBefore;
  preferences.effects=initial;
 });
 Object.assign(globalThis,globals);
 preferences.effects=true;
 const sound=new WorldAudio();
 await new Promise(resolve=>setImmediate(resolve));
 const tick=()=>sound.update(s,2);
 tick();
 s.rail.trips=[train];tick();tick();
 assert.deepEqual(heard.splice(0),[523.25,523.25*2.71]);
 train.phase='stopped';tick();
 assert.deepEqual(heard.splice(0),[880,1109]);
 s.minute=train.since+train.service.dwell-4;
 tick();tick();
 assert.deepEqual(heard.splice(0),[587.33,587.33*2.71]);
 train.phase='leaving';tick();
 assert.equal(heard.length,0);
 s.rail.traffic={active:[1,2].map(lane=>({id:lane,lane,through:{at:s.minute+6}}))} as typeof s.rail.traffic;
 tick();tick();
 assert.deepEqual(heard.splice(0),[659.25,659.25*2.71,698.46,698.46*2.71]);
 train.phase='entering';sound.update(s,0);tick();
 assert.equal(heard.length,0);
 sound.stop();
});
