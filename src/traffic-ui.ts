import {dispatchBoard} from './dispatch-ui';
import type {State} from './state';
import {action,el} from './presentation-ui';
import {fleetPictures,trainStrip} from './fleet-ui';
import {accessFee,patterns,prepareTraffic,trafficCount,trafficPlan,trafficTracks,trackBlock,windowFor,type Frequency,type Slot} from './through-traffic';
import './traffic.css';

function clock(t:number){
 const m=t%1440;
 return [Math.floor(m/60),m%60].map(n=>String(n).padStart(2,'0')).join(':');
}
export function trafficPanel(parent:HTMLElement,s:State,lang:string,save:()=>void,focus?:(station?:boolean)=>void,follow?:(id:number)=>void){
 const tr=(id:string,en:string)=>lang==='id'?id:en;
 const root=el('section',undefined,'through-panel'),r=s.rail;
 parent.append(root);
 const traffic=prepareTraffic(s);
 const trackOptions:[string,string][]=[['0',tr('Otomatis','Automatic')],...r.lanes.map(l=>
  [String(l.id),tr('Jalur ','Track ')+l.id+ (l.bypass?tr(' · khusus',' · express'):l.platform?'':tr(' · tanpa peron',' · no platform'))] as [string,string])];
 function field(title:string,choices:[string,string][],value:string,change:(value:string)=>void){
  const label=el('label',title),input=el('select');
  for(const [key,text] of choices)input.add(new Option(text,key));
  input.value=value;
  input.onchange=()=>{change(input.value);commit();};
  label.append(input);
  return label;
 }
 const head=el('div',undefined,'through-head');
 const tally=el('strong'),date=el('span');
 head.append(date,tally);
 const form=el('div',undefined,'through-settings');
 const frequencies:Frequency[]=['quiet','normal','busy'];
 const frequencyLabel=(key:Frequency,i:number)=>tr(['Sepi','Normal','Ramai'][i],['Quiet','Normal','Busy'][i])
  +' · '+trafficCount(s.progress.level,key)+tr('/hari','/day');
 let shownLevel=s.progress.level;
 form.append(
  field(tr('Izin lintas','Clearance'),[['auto',tr('Otomatis','Automatic')],['manual','Manual']],traffic.mode,
   key=>{traffic.mode=key==='auto'?'auto':'manual';}),
  field(tr('Frekuensi','Frequency'),frequencies.map((key,i)=>[key,frequencyLabel(key,i)]),
   traffic.frequency,key=>prepareTraffic(s,key as Frequency)),
  field(tr('Jalur prioritas','Preferred track'),trackOptions,String(traffic.preferred),key=>traffic.preferred=Number(key)),
  field(tr('Persilangan & susul','Meets & overtakes'),[['yes',tr('Tunggu ≤ 6 mnt','Wait ≤ 6 min')],['no',tr('Ikuti jadwal','Keep schedule')]],
   traffic.meets===false?'no':'yes',key=>traffic.meets=key==='yes'));
 const help=el('p'),board=el('div',undefined,'through-board');
 const past=el('details'),history=el('summary'),finished=el('div');
 past.append(history,finished);
 const post=dispatchBoard(s,traffic,lang,commit,focus);
 const settings=el('details',undefined,'post-settings');
 settings.append(el('summary'),form,help);
 settings.open=traffic.day<0;
 root.append(head,post.root,settings,board,past);
 let signature='';
 const expanded=new Set<number>();
 function commit(){save();signature='';update();}
 function row(slot:Slot,preview:boolean){
  const p=patterns[slot.kind],{start,duration,deadline}=windowFor(slot);
  const t=traffic.active.find(t=>t.scheduled===slot.at);
  const waiting=!slot.used&&!slot.result&&!preview;
  const ready=waiting&&s.minute>=start;
  const held=slot.permission==='hold',approved=slot.permission==='go';
  const manual=traffic.mode==='manual'&&!approved;
  const lanes=trafficTracks(r,slot);
  const free=ready&&lanes.find(id=>!trackBlock(r,id,r.lastTick,duration));
  const lane=slot.used||slot.track||(ready?free:undefined);
  const state=slot.result==='done'?tr('Selesai','Cleared'):slot.result==='missed'?tr('Dialihkan','Rerouted'):
   t?tr('Melintas','Passing'):held?tr('Ditahan','Held'):manual?tr('Perlu izin','Needs clearance'):
   ready&&!free?tr('Menunggu jalur','Awaiting track'):approved?tr('Diizinkan','Approved'):slot.special?tr('Prioritas','Priority'):tr('Terjadwal','Scheduled');
  const card=el('details',undefined,'through-row'),title=el('summary');
  const name=el('span');
  name.append(el('strong',(slot.operator?slot.operator+' · ':'')+p.name[lang==='id'?0:1]),el('small',state+(lane?' · '+tr('Jalur ','Track ')+lane:'')));
  title.append(el('time',clock(slot.at)),name,el('b',slot.east?'→':'←'));
  card.dataset.status=t?'active':ready?'ready':'';
  card.open=expanded.has(slot.at);
  card.ontoggle=()=>{
   if(!card.isConnected)return;
   if(!card.open){expanded.delete(slot.at);return;}
   const opening=!expanded.has(slot.at);
   expanded.add(slot.at);
   if(card.querySelector('.train-strip'))return;
   const strip=trainStrip(fleetPictures({locoModel:p.model,livery:p.paint,cars:p.cars}));
   if(slot.east)strip.style.transform='scaleX(-1)';
   title.after(strip);
   if(opening)card.scrollIntoView({block:'nearest'});
  };
  card.append(title);
  const info=el('div',undefined,'through-detail');
  if(t&&follow)info.append(action(tr('Ikuti kereta','Follow train'),()=>follow(t.id)));
  const direction=slot.east?tr('Ke timur','Eastbound'):tr('Ke barat','Westbound');
  info.append(el('span',direction+' · '+tr('Hak lintas','Access fee')+' +'+accessFee(slot)));
  if(slot.meet)info.append(el('strong',(slot.meet.kind==='cross'?tr('Bersilang · ','Meeting · '):tr('Menyusul · ','Overtaking · '))+slot.meet.name));
  if(slot.special)info.append(el('small',tr('Permintaan operator · prioritas','Priority request')));
  if(t)info.append(el('strong',tr('Jalur bebas ','Track clears ')+clock(t.through.clear)));
  if(waiting){
   info.append(el('small',tr('Izin masuk ','Entry window ')+clock(start)+' – '+clock(deadline)+tr(' · Setelah itu dialihkan tanpa denda.',' · Then rerouted without penalty.')));
   const controls=el('div',undefined,'through-actions');
   controls.append(field(tr('Jalur tetap','Fixed track'),trackOptions.filter(([value])=>Number(value)!==slot.avoid),String(slot.track??0),key=>slot.track=Number(key)));
   const hold=action(held?tr('Lepas','Release'):tr('Tahan','Hold'),()=>{slot.permission=held?undefined:'hold';commit();});
   controls.append(hold);
   if(traffic.mode==='manual'){
    controls.append(action(approved?tr('Cabut izin','Revoke'):tr('Izinkan','Approve'),()=>{slot.permission=approved?undefined:'go';commit();},'game-primary'));
   }else hold.classList.add('game-primary');
   info.append(controls);
  }
  card.append(info);
  return card;
 }
 function update(){
  if(shownLevel!==s.progress.level){
   shownLevel=s.progress.level;
   const select=form.querySelectorAll('select')[1];
   for(const [i,key] of frequencies.entries()){
    select.options[i].text=frequencyLabel(key,i);
   }
  }
  prepareTraffic(s);
  post.update();
  const day=Math.floor(s.minute/1440);
  const locked=traffic.day<0;
  const active=traffic.slots.filter(slot=>!slot.result);
  const done=traffic.slots.filter(slot=>slot.result);
  const preview=locked||!active.length;
  date.textContent=tr('Hari ','Day ')+(day+1)+' · '+clock(Math.floor(s.minute));
  tally.textContent=tr('Hak lintas hari ini','Today’s fees')+'  +'+(traffic.daily[day+1]??0);
  // Do not replace controls while a native track picker is in use.
  const key=[day,locked,traffic.mode,traffic.meets,traffic.frequency,traffic.level,done.length,
   ...active.map(slot=>{
    if(slot.used)return 'active'+slot.used+slot.meet?.kind;
    const w=windowFor(slot);
    if(s.minute<w.start)return 'future';
    return 'ready'+(trafficTracks(r,slot).find(id=>!trackBlock(r,id,r.lastTick,w.duration))??0);
   })].join('/');
  if(signature===key||(signature&&board.querySelector('select:focus')))return;
  if(!traffic.slots.some(slot=>expanded.has(slot.at)))expanded.clear();
  signature=key;
  settings.querySelector('summary')!.textContent=tr('Pengaturan','Settings')+' · '+
   (traffic.mode==='manual'?'Manual':tr('Otomatis','Automatic'))+' · '+frequencyLabel(traffic.frequency,frequencies.indexOf(traffic.frequency));
  help.textContent=locked?tr('Kereta langsung mulai melintas setelah layanan penumpang pertama selesai. Pengaturanmu akan dipakai saat itu.','Through traffic begins after your first passenger service. Your settings will apply then.'):
   tr('Kereta yang berhenti didahulukan. ','Stopping trains have priority. ')+(traffic.mode==='manual'?
    tr('Buka baris kereta dan pilih Izinkan. Izin bisa diberikan lebih awal.','Open a train and approve its passage, even in advance.'):
    tr('Kereta langsung lewat otomatis. Buka baris untuk menahan atau memilih jalur.','Through trains run automatically. Open a row to hold a train or choose a track.'));
  const heading=el('h3',locked?tr('Contoh jadwal','Sample timetable'):preview?tr('Besok','Tomorrow'):tr('Lintas hari ini','Today’s traffic'));
  const list=preview?trafficPlan(day+Number(!locked),s.progress.level,traffic.frequency):active;
  board.replaceChildren(heading,...list.map(slot=>row(slot,preview)));
  history.textContent=tr('Riwayat hari ini','Today’s history')+' · '+done.length;
  past.hidden=!done.length;
  finished.replaceChildren(...done.map(slot=>row(slot,false)));
 }
 update();
 return update;
}
