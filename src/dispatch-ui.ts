import type {State} from './state';
import {action,el} from './presentation-ui';
import {decideJob,jobNames,releaseMeeting,priority} from './dispatch';
import {patterns,trafficTracks,trackBlock,visibleTrips,windowFor,type Traffic} from './through-traffic';

export function dispatchBoard(s:State,a:Traffic,lang:string,commit:()=>void,focus?:(station?:boolean)=>void){
 const tr=(id:string,en:string)=>lang==='id'?id:en;
 const clock=(t:number)=>[Math.floor(t/60)%24,t%60].map(n=>String(n).padStart(2,'0')).join(':');
 const r=s.rail,root=el('section',undefined,'dispatch');
 const live=el('div',undefined,'post-live'),letter=el('div',undefined,'post-letter');
 const title=el('div',undefined,'post-title');
 title.append(el('strong',tr('Pos wesel','Signal box')));
 if(focus)title.append(action(tr('Perlintasan ›','Crossing ›'),()=>focus()),action(tr('Peron ›','Platform ›'),()=>focus(true)));
 root.append(title,live,letter);
 let last='',lastJob='';
 function update(){
  const runs=visibleTrips(r),job=a.job;
  const queue=a.slots.filter(slot=>!slot.result&&!slot.used&&windowFor(slot).start<=s.minute)
   .sort((x,y)=>priority(y)-priority(x)||x.at-y.at);
  const waiting=runs.filter(t=>t.phase==='waiting');
  const key=[a.mode,a.meets,...runs.map(t=>[t.id,t.lane,t.phase,t.meeting?.until,t.meeting&&r.lastTick>=t.since+t.service.dwell,t.service.name].join(',')),
   ...r.lanes.map(l=>[l.bypass,l.hold].join(',')),...queue.map(q=>[q.at,q.permission,q.track,r.lastTick].join(','))].join('/');
  if(key!==last){
   last=key;
   live.replaceChildren();
   for(const lane of r.lanes){
    const run=runs.find(t=>(t.lane===lane.id||t.through?.approach===lane.id)&&t.phase!=='waiting');
    const line=el('div',undefined,'post-track');
    const signal=el('b',String(lane.id));
    signal.dataset.aspect=lane.hold?'red':run?'amber':'green';
    const name=run?.through?tr(...patterns[run.through.kind].name):run?.service.name;
    const label=run?.through?.approach===lane.id?tr('Wesel → J','Points → T')+run.lane:run?(run.service.direction==='east'?'→ ':'← ')+name:
     lane.hold?tr('Ditutup','Closed'):lane.bypass?tr('Khusus lintas','Through only'):tr('Bebas','Clear');
    line.append(signal,el('span',label),el('small',run?.through?clock(run.through.clear):
     run?.phase==='stopped'?clock(Math.max(run.meeting?.until??0,run.since+run.service.dwell)):
     run?tr(run.phase==='entering'?'Masuk':'Keluar',run.phase==='entering'?'Inbound':'Outbound'):lane.hold?'×':'✓'));
    live.append(line);
    if(run?.meeting&&run.phase==='stopped'&&run.meeting.until>r.lastTick){
     const m=run.meeting;
     const text=m.kind==='cross'?tr('Bersilang dengan ','Meeting '):tr('Disusul ','Overtaken by ');
     const by=a.active.find(t=>t.lane===m.track);
     const note=el('div',undefined,'post-wait');
     note.append(el('span',text+(by?tr(...patterns[by.through.kind].name):m.other)+' · '+tr('hingga ','until ')+clock(m.until)),
      action(r.lastTick>=run.since+run.service.dwell?tr('Akhiri tunggu','End wait'):tr('Ikuti jadwal awal','Keep original time'),()=>{if(releaseMeeting(r,run))commit();}));
     live.append(note);
    }
   }
   for(const t of waiting)live.append(el('small',tr('Antrean masuk · ','Arrival queue · ')+t.service.name));
   for(const slot of queue){
    const w=windowFor(slot);
    const open=trafficTracks(r,slot).some(lane=>!trackBlock(r,lane,r.lastTick,w.duration));
    const why=slot.permission==='hold'?tr('Ditahan','Held'):a.mode==='manual'&&!slot.permission?tr('Perlu izin','Needs clearance'):
     open?tr('Siap masuk','Ready'):tr('Menunggu jalur','Awaiting track');
    live.append(el('small',tr(...patterns[slot.kind].name)+' · '+why+' · '+(w.deadline-r.lastTick)+' min'));
   }
  }
  const jobKey=[job?.at,job?.status,job?.paired?.met,a.meets].join('/');
  if(lastJob===jobKey)return;
  lastJob=jobKey;
  letter.hidden=!job||job.status==='declined'||job.status==='expired';
  letter.replaceChildren();
  if(!job||letter.hidden)return;
  const name=tr(...jobNames[job.kind]);
  const sender=job.operator==='local_network'?'Komuter Lokal':job.operator==='wisata_rail'?'Jelajah Wisata':'Rail Regional';
  const trust=job.trustGain??Number((s.regional.operatorTrust[job.operator]??50)<100);
  const prize='+'+job.reward+tr(' koin · ',' coins · ')+sender+(trust?tr(' · kepercayaan +1',' · trust +1'):'');
  if(job.status==='won'||job.status==='lost'){
   letter.append(el('strong',name+' · '+(job.status==='won'?tr('Berhasil','Completed'):tr('Terlewat','Missed'))));
   if(job.status==='won')letter.append(el('small',prize));
   return;
  }
  const offer=job.status==='offer';
  letter.append(el('strong',(offer?tr('Permintaan','Request'):tr('Misi aktif','Active task'))+' · '+name));
  const target=job.slot?tr(...patterns[job.slot.kind].name):job.name;
  const goal=job.kind==='rush'?tr('Ada 4 penumpang tambahan. Berangkatkan minimal 4 penumpang.','Four extra riders. Depart with at least four passengers.'):
   job.kind==='repair'?tr('Sinyal masuk J1 bermasalah. Lewatkan kereta inspeksi di jalur lain.','Track 1 signal fault. Send the inspection train via another track.'):
   job.name?tr('Lintasi jalur sebelah saat '+job.name+' berhenti di peron.','Pass on another track while '+job.name+' is stopped.'):
   tr('Pastikan kereta berhasil melintas.','Clear the train through the station.');
  letter.append(el('span',clock(job.at)+' · '+target+' · '+goal),el('small',prize));
  if(job.paired&&job.status==='accepted'){
   const result=job.paired.met;
   letter.append(el('small',result?tr('Kereta bertemu. Tunggu sampai jalur bebas.','Trains met. Wait for the track to clear.'):
    result===false?tr('Kedua kereta gagal bertemu.','The trains missed each other.'):
    a.meets===false?tr('Aktifkan persilangan di Pengaturan agar kereta lokal menunggu.','Enable meets in Settings to hold the local.'):
    tr('Gunakan dua jalur berbeda.','Use two separate tracks.')));
  }
  if(offer){
   const buttons=el('div',undefined,'post-buttons');
   for(const accept of [false,true])buttons.append(action(accept?tr('Terima','Accept'):tr('Tolak','Decline'),()=>{
    if(decideJob(s,accept))commit();
   },accept?'game-primary':''));
   letter.append(el('small',tr('Jawab sebelum ','Reply before ')+clock(job.deadline)+(job.slot?tr(' · Terima sekaligus beri izin.',' · Accepting grants clearance.'):'')),buttons);
  }
 }
 update();
 return {root,update};
}
