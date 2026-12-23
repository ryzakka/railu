import {jobNames} from './dispatch.ts';
import type Phaser from 'phaser';
import type {State} from './state';
import {effectsContext,preferences} from './experience.ts';
import {patterns,windowFor} from './through-traffic.ts';

export function trafficNotice(world:HTMLElement,tr:(id:string,en:string)=>string,open:()=>void){
 const sign=document.createElement('button');
 sign.className='through-notice';
 sign.type='button';
 sign.hidden=true;
 sign.onclick=open;
 const title=document.createElement('strong'),caption=document.createElement('span');
 sign.append(title,caption);
 world.append(sign);
 return (s:State,visible:boolean)=>{
  const traffic=s.rail.traffic;
  sign.hidden=true;
  if(!visible||!traffic)return;
  const job=traffic.job;
  const run=traffic.active.find(t=>Math.abs(t.through.at-s.minute)<6);
  if(run){
   const name=patterns[run.through.kind].name;
   title.textContent=tr(...name)+' · '+tr('Jalur ','Track ')+run.lane+(run.service.direction==='east'?' →':' ←');
   const meet=traffic.slots.find(q=>q.at===run.scheduled)?.meet;
   caption.textContent=meet?(meet.kind==='pass'?tr('Menyusul ','Overtaking '):tr('Bersilang dengan ','Meeting '))+meet.name:
    tr('Melintas langsung. Jauhi tepi peron.','Nonstop train. Stand back from the edge.');
   sign.hidden=false;
  }else if(job?.finishedAt!==undefined&&s.minute-job.finishedAt<14){
   title.textContent=tr(...jobNames[job.kind]);
   caption.textContent=job.status==='won'?tr('Misi berhasil · +','Task complete · +')+job.reward+tr(' koin',' coins'):
    tr('Misi terlewat · tanpa denda','Missed · no penalty');
   sign.hidden=false;
  }else if(job?.status==='offer'&&(s.minute-job.announced<15||job.deadline-s.minute<=10)){
   title.textContent=tr(...jobNames[job.kind]);
   caption.textContent=tr('Permintaan operator · ','Operator request · ')+'+'+job.reward+' ›';
   sign.hidden=false;
  }else if(traffic.mode==='manual'){
   const slot=traffic.slots.find(row=>!row.used&&!row.result&&!row.permission&&windowFor(row).start<=s.minute);
   if(!slot)return;
   title.textContent=tr(...patterns[slot.kind].name);
   const left=windowFor(slot).deadline-Math.floor(s.minute);
   caption.textContent=tr('Beri izin · '+left+' menit lagi ›','Approve · '+left+' min left ›');
   sign.hidden=false;
  }
 };
}

// Spatial cues follow the simulated crossing, including pauses and speed changes.
export class PassingAudio{
 private heard=new Set<number>();
 private beat='';
 private voice?:SpeechSynthesisUtterance;
 private notes=new Set<OscillatorNode>();
 private tone(ctx:AudioContext,hz:number,end:number,seconds:number,volume:number){
  const wave=ctx.createOscillator(),gain=ctx.createGain(),now=ctx.currentTime;
  wave.type='triangle';
  wave.frequency.setValueAtTime(hz,now);
  wave.frequency.linearRampToValueAtTime(end,now+seconds);
  gain.gain.setValueAtTime(0,now);
  gain.gain.linearRampToValueAtTime(volume*preferences.volume/100,now+seconds*.15);
  gain.gain.exponentialRampToValueAtTime(.0001,now+seconds);
  wave.connect(gain).connect(ctx.destination);
  this.notes.add(wave);
  wave.onended=()=>this.notes.delete(wave);
  wave.start();wave.stop(now+seconds);
 }
 warning(ctx:AudioContext){
  for(const hz of [247,311,370])this.tone(ctx,hz,hz*.98,.85,.038);
 }
 update(s:State,speed:number,ring?:(lane:number)=>boolean){
  const active=s.rail.traffic?.active;
  for(const id of this.heard)if(!active?.some(t=>t.id===id))this.heard.delete(id);
  const run=active?.find(t=>Math.abs(t.through.at-s.minute)<=7);
  if(!active||!run||speed>5||speed<=0||!preferences.effects||!preferences.volume||document.hidden){
   if(this.voice||this.notes.size)this.stop();
   return;
  }
  const seconds=s.minute-run.through.at;
  const ctx=effectsContext();
  if(!ctx)return;
  for(const approaching of active){
   const eta=approaching.through.at-s.minute;
   if(eta<0||eta>7||this.heard.has(approaching.id))continue;
   this.heard.add(approaching.id);
   if(!ring?.(approaching.lane))this.warning(ctx);
   // Use an installed voice only. The visible notice works without speech.
   if(speed===1&&eta>4&&approaching.service.cars.length>=4&&'speechSynthesis' in window){
    const id=document.documentElement.lang.startsWith('id');
    const voice=speechSynthesis.getVoices().find(v=>v.localService&&v.lang.startsWith(id?'id':'en'));
    if(voice&&!speechSynthesis.speaking&&!speechSynthesis.pending){
     const line=new SpeechSynthesisUtterance(id?'Kereta langsung di jalur '+approaching.lane+'. Jauhi tepi peron.':'Through train on track '+approaching.lane+'. Stand back.');
     line.voice=voice;line.lang=voice.lang;line.volume=preferences.volume/100;line.rate=1.1;
     line.onend=line.onerror=()=>{if(this.voice===line)this.voice=undefined;};
     this.voice=line;
     speechSynthesis.speak(line);
    }
   }
  }
  const distance=Math.abs(seconds);
  const beat=run.id+'-'+Math.floor(seconds*run.through.speed/(4*speed));
  if(distance<5&&beat!==this.beat){
   this.beat=beat;
   const volume=.085*(1-distance/5);
   this.tone(ctx,seconds<0?145:117,65,.16,volume);
   this.tone(ctx,690,310,.055,volume*.32);
  }
 }
 stop(){
  for(const note of this.notes)note.stop();
  this.notes.clear();
  if(this.voice){speechSynthesis.cancel();this.voice=undefined;}
 }
}

export function signalStaff(g:Phaser.GameObjects.Graphics,s:State,actors:Map<number,{image:Phaser.GameObjects.Sprite}>){
 g.clear();
 const departures=s.rail.trips.filter(t=>t.phase==='leaving'&&!t.service.pass);
 for(const t of [...s.rail.traffic?.active??[],...departures]){
  const dt=s.minute-(t.through?.at??t.since);
  if(Math.abs(dt)>5)continue;
  const lane=s.rail.lanes.find(l=>l.id===t.lane);
  if(!lane)continue;
  for(const e of s.staff.employees){
   if(e.role!=='platform'||!e.active||e.resting||Math.abs(e.pos.y-lane.row)>4)continue;
   const image=actors.get(e.id)?.image;
   if(!image?.visible)continue;
   const x=image.x+6,y=image.y-9,dx=3+Math.sin(dt*2)*2;
   g.lineStyle(2,0x41334b).lineBetween(x,y,x+dx,y-13);
   g.fillStyle(0xfff3c7).fillCircle(x+dx,y-13,4);
   g.fillStyle(0x1b9761).fillCircle(x+dx,y-13,3);
  }
 }
}
