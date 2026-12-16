import {preferences} from './experience';
import {el,stationPostcard,tile} from './presentation-ui';
import {missionPanel} from './mission-ui';
import {renovationBudget} from './renovation-budget';
import {secondDailyContractRoute,stationGrantProgress} from './station-grants.ts';
import {pagePicker,localized} from './navigation';
import {campaignTasks} from './game-flow';
import {assetIcon,portraitCard} from './asset-ui';
import {regionalEvent,performanceSummary} from './balancing.ts';
import {refreshOffers} from './regional.ts';
import {themes,levels,served,renovate,renovationReady,campaignStatus,techs,research,parcels,landPrice,buyLand,type MissionCategory,type CampaignMetrics,type Tech} from './progression';
import type {State} from './state';
function stationGrantsPanel(s:State,lang:string,metrics:CampaignMetrics,navigate:(route:string)=>void){
 const tr=(id:string,en:string)=>lang==='id'?id:en;
 const format=new Intl.NumberFormat(tr('id-ID','en-US'));
 const grants=stationGrantProgress(s,metrics);
 if(!grants.length)return;
 const section=document.createElement('section');
 section.className='station-grants';
 const heading=document.createElement('h4');
 heading.textContent=tr('Bantuan renovasi','Renovation grants');
 section.append(heading);
 for(const {grant,goals,paid} of grants){
  const card=document.createElement('article');
  card.className='station-grant';
  const head=document.createElement('div');
  head.className='station-grant-head';
  const title=document.createElement('strong');
  title.textContent=tr(...grant.title);
  const amount=document.createElement('span');
  amount.textContent=paid?tr(`Diterima +${format.format(grant.amount)}`,`Received +${format.format(grant.amount)}`):`+${format.format(grant.amount)}`;
  head.append(title,amount);
  card.append(head);
  if(!paid){
   const list=document.createElement('ul');
   for(const goal of goals){
    const row=document.createElement('li');
    const label=document.createElement('span');
    label.textContent=tr(goal.id,goal.en);
    const value=document.createElement('strong');
    value.textContent=`${format.format(Math.min(goal.value,goal.target))} / ${format.format(goal.target)}`;
    row.append(label,value);
    list.append(row);
   }
   card.append(list);
   const route=grant.level===1&&metrics.completedContractTrips>0?secondDailyContractRoute(s):undefined;
   const action=grant.action??(route&&route!=='progress:0'?['Kelola kontrak harian','Manage daily contracts',route] as const:undefined);
   if(action){
    const button=document.createElement('button');
    button.type='button';
    button.className='campaign-action';
    button.textContent=tr(action[0],action[1]);
    button.onclick=()=>navigate(action[2]);
    card.append(button);
   }
  }
  section.append(card);
 }
 return section;
}
function campaignPanel(s:State,lang:string,navigate:(route:string)=>void){
 const tr=(id:string,en:string)=>lang==='id'?id:en,status=campaignStatus(s),wrap=document.createElement('section');wrap.className='campaign-overview';
 const top=document.createElement('div');top.className='campaign-top';
 const kicker=document.createElement('small');kicker.className='campaign-kicker';kicker.textContent=status.complete?tr('KAMPANYE UTAMA','MAIN CAMPAIGN'):tr(`BAB ${status.completedStages+1} DARI 8`,`CHAPTER ${status.completedStages+1} OF 8`);
 const progress=document.createElement('progress');progress.className='campaign-total-progress';progress.max=8;progress.value=status.completedStages;progress.setAttribute('aria-label',tr('Kemajuan kampanye utama','Main campaign progress'));
 top.append(kicker,progress);wrap.append(top);
 if(status.current){
  const title=document.createElement('h3');title.className='campaign-title';title.textContent=tr(status.current.titleId,status.current.titleEn);
  const summary=document.createElement('p');summary.className='campaign-summary';summary.textContent=tr(status.current.summaryId,status.current.summaryEn);wrap.append(title,summary);
  const grants=stationGrantsPanel(s,lang,status.metrics,navigate);if(grants)wrap.append(grants);
  const activePassengerContracts=s.regional.contracts.filter(c=>(c.category??'passenger')==='passenger'&&(c.status==='setup'||c.status==='active')).length;
  const pendingRenewal=s.regional.contracts.find(c=>c.renewalOffer?.status==='pending');
  const missionReady=(s.passengers.boarded+s.passengers.alighted)>=100&&!s.progress.claimed.includes('first');
  const shops=Object.values(s.commerce.shops),shopsEmpty=shops.length>0&&shops.every(sh=>Object.keys(sh.stock).length===0);
  let tip:{copy:string,button:string,route:string}|undefined;
  if(pendingRenewal)tip={copy:tr('Penawaran perpanjangan kontrak menunggu keputusan. Perpanjang sebelum masa kontrak habis atau siapkan pengganti.','A contract renewal is waiting for your decision. Renew before it expires or prepare a replacement.'),button:tr('Lihat perpanjangan','View renewal'),route:`region:contract:${pendingRenewal.id}:renewal`};
  else if(missionReady)tip={copy:tr('Hadiah misi Awal Perjalanan (+1.200) siap diklaim. Hadiah ini membantu dana renovasi.','The First Journey mission reward (+1,200) is ready to claim. It helps fund your first renovation.'),button:tr('Buka misi','Open missions'),route:'progress:3'};
  else if(shopsEmpty&&status.completedStages<3&&activePassengerContracts>0)tip={copy:tr('Stok awal toko habis. Pesan pasokan agar kafe dan minimarket tetap menarik pengunjung.','The opening shop stock is depleted. Order supplies to keep the cafe and market attracting visitors.'),button:tr('Pesan stok','Order supplies'),route:'commerce:order'};
  if(tip){const box=document.createElement('div');box.className='campaign-tip';const copy=document.createElement('p');copy.textContent=tip.copy;const action=document.createElement('button');action.type='button';action.className='campaign-action';action.textContent=tip.button;action.onclick=()=>navigate(tip!.route);box.append(copy,action);wrap.append(box);}
  const tasks=campaignTasks(s),focus=tasks.find(task=>!task.done);
  if(focus){
   const next=document.createElement('div');next.className='campaign-focus';
   const label=document.createElement('small');label.textContent=tr('LANGKAH BERIKUTNYA','NEXT STEP');
   const name=document.createElement('strong');name.textContent=tr(focus.labelId,focus.labelEn);
   next.append(label,name);
   if(focus.id.startsWith('level-')){
    const hint=document.createElement('p');hint.textContent=tr('Periksa persyaratan renovasi pada bagian tingkat stasiun di bawah.','Check the station-level renovation requirements below.');next.append(hint);
   }else{
    const action=document.createElement('button');action.type='button';action.className='campaign-action';action.textContent=tr('Buka tujuan','Open objective');action.onclick=()=>navigate(focus.route);next.append(action);
   }
   wrap.append(next);
  }
  const list=document.createElement('div');list.className='campaign-objectives';
  for(const objective of status.current.objectives){
   const row=document.createElement('div');row.className='campaign-objective';
   const head=document.createElement('div');head.className='campaign-objective-head';
   const label=document.createElement('span');label.textContent=tr(objective.labelId,objective.labelEn);
   const value=document.createElement('strong');value.textContent=objective.unit==='%'?`${Math.round(objective.value)}% / ${objective.target}%`:`${Math.floor(objective.value).toLocaleString()} / ${objective.target.toLocaleString()}`;
   const bar=document.createElement('progress');bar.max=objective.target;bar.value=Math.min(objective.target,Math.max(0,objective.value));bar.setAttribute('aria-label',tr(objective.labelId,objective.labelEn));
   if(objective.value>=objective.target)row.classList.add('is-complete');
   head.append(label,value);row.append(head,bar);list.append(row);
  }
  wrap.append(list);
  if(status.next){const next=document.createElement('div');next.className='campaign-next';const label=document.createElement('small');label.textContent=tr('TAHAP BERIKUTNYA','NEXT CHAPTER');const name=document.createElement('strong');name.textContent=tr(status.next.titleId,status.next.titleEn);const description=document.createElement('p');description.textContent=tr(status.next.summaryId,status.next.summaryEn);next.append(label,name,description);wrap.append(next);}
 }else{const title=document.createElement('h3');title.className='campaign-title';title.textContent=tr('Kampanye utama selesai','Main campaign complete');const summary=document.createElement('p');summary.className='campaign-summary';summary.textContent=tr('Stasiun telah mencapai standar terminal nasional. Kontrak tingkat tertinggi dan pengembangan sandbox tetap dapat dilanjutkan.','The station has reached national-terminal standards. Top-tier contracts and sandbox development remain available.');wrap.append(title,summary);}
 const branch=document.createElement('div');branch.className='campaign-branch';const branchLabel=document.createElement('small');branchLabel.textContent=tr('JALUR OPSIONAL','OPTIONAL BRANCH');const branchTitle=document.createElement('strong');branchTitle.textContent=tr('Logistik & angkutan barang','Logistics & freight');const branchCopy=document.createElement('p');branchCopy.textContent=tr('Kontrak barang, manifest, gudang, dan pengiriman dapat dikembangkan terpisah. Jalur ini tidak wajib untuk menuntaskan kampanye utama.','Freight contracts, manifests, warehouse operations, and deliveries can be developed separately. This branch is not required to complete the main campaign.');branch.append(branchLabel,branchTitle,branchCopy);wrap.append(branch);
 return wrap;
}
function renovationCard(s:State,lang:string,navigate:(route:string)=>void,apply:()=>void){
 const tr=(id:string,en:string)=>lang==='id'?id:en;
 const budget=renovationBudget(s);
 if(!budget)return;
 const number=new Intl.NumberFormat(tr('id-ID','en-US'),{maximumFractionDigits:0});
 const card=document.createElement('section');
 card.className='renovation-budget';
 const title=document.createElement('h3');
 title.textContent=`${tr('Renovasi','Renovation')} · Lv.${s.progress.level+1} · ${themes[s.progress.level]}`;
 const totals=document.createElement('p');
 totals.textContent=budget.remaining
  ?tr(`Kurang ${number.format(budget.remaining)} dari ${number.format(budget.cost)} koin`,`${number.format(budget.remaining)} coins left of ${number.format(budget.cost)}`)
  :tr(`Dana siap · ${number.format(budget.cost)} koin`,`Funds ready · ${number.format(budget.cost)} coins`);
 const progress=document.createElement('progress');
 progress.max=budget.cost;
 progress.value=Math.max(0,budget.cost-budget.remaining);
 progress.setAttribute('aria-label',tr('Dana renovasi','Renovation funds'));
 const profit=document.createElement('p');
 profit.textContent=budget.days?tr(`Laba operasi · ${budget.days} hari penuh terakhir · ${number.format(budget.net)} koin`,
  `Operating profit · Last ${budget.days} full day(s) · ${number.format(budget.net)} coins`)
  :tr('Laba operasi tersedia setelah satu hari penuh.','Operating profit is available after a full day.');
 card.append(title,totals,progress,profit);
 if(budget.remaining&&budget.days){
  const estimate=document.createElement('p');
  estimate.textContent=budget.estimate!==undefined
   ?tr(`Perkiraan dana cukup dalam ${budget.estimate} hari gim.`,`Estimated funding in ${budget.estimate} game day(s).`)
   :tr('Perkiraan tersedia saat laba operasi positif.','An estimate is available once operating profit is positive.');
  card.append(estimate);
 }
 const activity=document.createElement('p');
 const required=levels[s.progress.level].people;
 activity.textContent=tr(`${Math.min(served(s),required)}/${required} aktivitas penumpang`,`${Math.min(served(s),required)}/${required} passenger activity`);
 card.append(activity);
 const ready=renovationReady(s);
 if(!budget.remaining&&!ready){
  const hint=document.createElement('p');
  hint.textContent=tr('Dana siap. Tuntaskan target kampanye untuk membuka renovasi.','Funds are ready. Complete the campaign objectives to unlock renovation.');
  card.append(hint);
 }
 const wages=s.staff.employees.reduce((sum,employee)=>sum+employee.wage,0);
 if(!budget.remaining){
  const reserve=document.createElement('strong');
  reserve.textContent=tr('Sisa kas ','Cash left ')+number.format(s.money-budget.cost)+tr(' · Gaji harian ',' · Daily wages ')+number.format(wages);
  card.append(reserve);
 }
 if(s.progress.level===1){
  const grant=document.createElement('p');
  grant.textContent=tr('Setelah renovasi, raih bantuan gaji hingga 150 koin pada tiga hari pertama dengan perjalanan tepat waktu.','After renovation, earn up to 150 coins in wage support on each of your first three days with on-time trips.');
  card.append(grant);
 }
 if(!budget.remaining&&s.money-budget.cost<wages*2){
  const warning=document.createElement('p');
  warning.textContent=tr('Sisa kas setelah renovasi kurang dari dua hari gaji.','Cash after renovation covers less than two days of wages.');
  card.append(warning);
 }
 const renovateButton=document.createElement('button');
 renovateButton.type='button';
 renovateButton.className='game-primary';
 renovateButton.disabled=!ready;
 renovateButton.textContent=tr('Renovasi','Renovate');
 renovateButton.onclick=apply;
 card.append(renovateButton);
 const footer=document.createElement('div');
 footer.className='budget-actions';
 for(const [label,route] of [[tr('Lihat laba-rugi','View profit and loss'),'commerce:finance'],[tr('Percepat ke kejadian','Fast-forward to event'),'time:events']]){
  const button=document.createElement('button');
  button.type='button';
  button.textContent=label;
  button.onclick=()=>navigate(route);
  footer.append(button);
 }
 card.append(footer);
 return card;
}
function performancePage(body:HTMLElement,s:State,tr:(id:string,en:string)=>string,navigate:(route:string)=>void){
 const today=Math.floor(s.minute/1440)+1;
 const rows=(s.progress.performance??[]).filter(r=>r.day>today-7);
 const k=performanceSummary(rows);
 const refined=preferences.graphics==='refined';
 if(!refined)body.append(el('h3',tr('Kinerja 7 hari terakhir (tercatat sejak RC9)','Last 7 days (recorded since RC9)')));
 if(!rows.length){
  body.append(refined?stationPostcard('operations',tr('Menanti laporan pertama','Awaiting the first report'),
   tr('Jalankan waktu dengan tombol 1×. Di sini kamu bisa memantau antrean tiket dan ketepatan kereta selama tujuh hari.',
   'Press 1× to run the clock. Track ticket queues and punctuality here over seven days.'),
   [tr('Lihat jadwal kereta','View timetable'),()=>navigate('rail:schedule')])
   :el('p',tr('Belum ada sampel. Jalankan waktu permainan.','No samples yet. Resume simulation.')));
  return;
 }
 const pct=(v:number|null)=>v===null?'—':v+'%';
 const summary=refined?el('div',undefined,'game-kpis performance-stats'):document.createDocumentFragment();
 if(refined){
  const banner=el('h3',tr('Kinerja 7 hari terakhir','Last 7 days'),'station-scene');
  banner.dataset.scene='operations';
  body.append(banner);
 }
 const stat=(name:string,value:string)=>summary.append(refined?tile(name,value):el('p',name+': '+value));
 stat(tr('Naik / tertinggal','Boarded / missed'),k.boarded+' / '+k.missed);
 stat(tr('Keberhasilan naik kereta','Boarding success'),pct(k.boardingRate));
 stat(tr('Perjalanan selesai / batal','Completed / cancelled services'),k.completed+' / '+k.cancelled);
 stat(tr('Ketepatan perjalanan','On-time completion'),pct(k.onTimeRate));
 body.append(summary);
 const line=(label:string,value:string|number)=>{
  const row=el(refined?'div':'p');
  if(refined){
   row.className='rail-row';
   row.append(el('span',label),el('strong',String(value)));
  }else row.textContent=label+': '+value;
  body.append(row);
 };
 line(refined?tr('Pengunjung / antrean teramai','Peak crowd / queue'):tr('Puncak NPC / antrean tiket','Peak NPCs / ticket queue'),k.peakPeople+' / '+k.peakQueue);
 line(tr('Menit tanpa petugas loket siap saat ada antrean','Minutes with queues and no ready clerk'),k.staffGapMinutes);
 line(refined?tr('Penumpang yang tak muncul karena batas kapasitas simulasi','Passengers omitted at the simulation limit'):tr('Permintaan tidak disimulasikan (batas NPC)','Demand omitted (NPC limit)'),k.blockedSpawns);
 if(k.peakQueue>12)body.append(el('p',tr('Saran: tambah loket dan petugas, atau renggangkan jadwal.','Tip: add counters and staff, or stagger services.')));
 if(k.staffGapMinutes>15)body.append(el('p',tr('Saran: periksa shift, penugasan dan energi petugas loket.','Tip: check clerk shifts, assignments and energy.')));
 if(k.cancelled>0||k.delayed>k.completed*.2)body.append(el('p',tr('Saran: periksa jalur, peron, masinis dan pengatur perjalanan.','Tip: check tracks, platforms, drivers and dispatchers.')));
 if(refined)body.append(el('h3',tr('Penumpang per hari','Daily passengers')));
 const peak=Math.max(1,...rows.map(r=>r.boarded+r.missed));
 for(const r of rows.slice().reverse()){
  const row=el('p',tr('Hari','Day')+' '+r.day+' · '+tr('Naik','Boarded')+' '+r.boarded+' · '+tr('Tertinggal','Missed')+' '+r.missed+' · '+tr('Puncak antrean','Peak queue')+' '+r.peakQueue);
  if(refined){
   const track=el('span',undefined,'boarding-track');
   track.style.setProperty('--boarded',100*r.boarded/peak+'%');
   track.style.setProperty('--total',100*(r.boarded+r.missed)/peak+'%');
   row.append(track);
  }
  body.append(row);
 }
}

export function progressionPanel(s:State,lang:string,changed:()=>void,close:()=>void,initialTab=0,navigate:(route:string)=>void=()=>{}){const tr=(a:string,b:string)=>lang==='id'?a:b;const panel=document.createElement('section');panel.className='rail-panel management-skin';const header=document.createElement('div');header.className='rail-head';const h=document.createElement('h2');h.textContent=tr('Perkembangan & manajemen','Progress & management');const x=document.createElement('button');x.textContent='×';x.onclick=close;header.append(h,x);const tabs=document.createElement('div');tabs.className='rail-tabs';const body=document.createElement('div');const msg=document.createElement('p');msg.className='rail-note';panel.append(header,tabs,msg,body);let tab=initialTab;const missionGroups=new Set<MissionCategory|'claimed'>();msg.setAttribute('role','status');const titles=[tr('Kampanye','Campaign'),tr('Lahan','Land'),tr('Riset','Research'),tr('Misi','Missions'),tr('Keuangan','Finance'),tr('Kinerja','Performance'),tr('Agenda','Events')];const text=(v:string,tag='p')=>{const p=document.createElement(tag);p.textContent=v;body.append(p);return p;};const action=(label:string,fn:()=>boolean,disabled=false)=>{const b=document.createElement('button');b.textContent=label;b.disabled=disabled;b.onclick=()=>{if(fn()){msg.textContent=tr('Berhasil','Done');changed();}else msg.textContent=tr('Syarat belum terpenuhi.','Requirements not met.');refresh();};body.append(b);};function refresh(){body.replaceChildren();pagePicker(tabs,titles.map((t,i):[string,string]=>[String(i),t]).filter(([id])=>id!=='4'&&id!=='5'),String(tab),v=>{tab=Number(v);msg.textContent='';refresh();},lang);const p=s.progress;if(tab===0){const budget=renovationCard(s,lang,navigate,()=>{
 if(!renovate(s))return;
 refreshOffers(s,s.minute);
 changed();
 if(s.progress.level===2)close();
 else refresh();
});if(budget)body.append(budget);else text(tr('Tingkat tertinggi','Maximum level'));
 body.append(campaignPanel(s,lang,navigate));text(tr('Cuaca','Weather')+': '+p.weather);const event=regionalEvent(Math.floor(s.minute/1440)+1);if(event)text(`${tr('Acara regional','Regional event')}: ${event.cities.join(', ')} · ×${event.multiplier}`);const notice=p.notices.at(-1);if(notice){const img=document.createElement('img');img.src='./assets/Character_Popup_Kit_V1/characters/staff/platform_officer.png';img.className='notice-portrait';body.append(img);text(notice.id==='rain'?tr('Hujan hari ini. Kenyamanan di peron dapat menurun.','Rain today. Platform comfort may fall.'):notice.id==='fog'?tr('Kabut dapat memperlambat perjalanan.','Fog may delay services.'):tr('Operasional hari ini berjalan normal.','Normal operations today.'));}}else if(tab===1){parcels.forEach((a,i)=>{text(`${tr('Petak','Parcel')} ${i+1} · ${a.w}×${a.h} · (${a.x},${a.y})`);action(p.land.includes(i)?tr('Dimiliki','Owned'):`${tr('Beli','Buy')} · ${landPrice(p)}`,()=>buyLand(s,i),p.land.includes(i)||i===1&&!p.land.includes(0)||i===3&&!p.land.includes(2)||s.money<landPrice(p));});}else if(tab===2){for(const [k,v] of Object.entries(techs)){text(localized(v.name,lang));action(p.research.includes(k as Tech)?tr('Diteliti','Researched'):`${tr('Teliti','Research')} · ${v.cost}`,()=>research(s,k as Tech),p.research.includes(k as Tech)||s.money<v.cost);}}else if(tab===3){body.append(missionPanel(s,lang,missionGroups,reward=>{
 msg.textContent=tr('Hadiah diterima','Reward collected')+' · +'+reward.toLocaleString(tr('id-ID','en-US'));
 changed();
 refresh();
}));}else if(tab===5){
 performancePage(body,s,tr,navigate);
}else if(tab===6){const today=Math.floor(s.minute/1440);const names={festival:tr('Festival kota','City festival'),trade:tr('Pameran perdagangan','Trade fair'),holiday:tr('Liburan regional','Regional holiday')};text(tr('Agenda 7 hari ke depan','Next 7 days'),'h3');for(let d=today;d<today+7;d++){const e=regionalEvent(d);if(e)text(`${tr('Hari','Day')} ${d+1} · ${names[e.id]} · ${e.cities.join(', ')} · ${tr('Pengali permintaan regional','Regional demand multiplier')} ×${e.multiplier}`);else text(`${tr('Hari','Day')} ${d+1} · ${tr('Tidak ada acara khusus','No special event')}`);}text(tr('Informasi saja. Tarif, kapasitas dan jadwal tetap ditentukan pemain.','Information only. Fares, capacity and schedules remain player-controlled.'));}}refresh();return {panel,refresh};}
