import {arrivalMode,routine} from './rider-routine';
import {regulars} from './regulars';
import {relative} from './family';
import {preferences} from './experience';
import {stationRoute} from './station-board';
import {action,stationPostcard} from './presentation-ui';
import {pagePicker} from './navigation';
import {actorPreview} from './asset-ui';
import {reputation,type Passenger,type Cell} from './passengers.ts';
import {passengerDensity} from './passenger-life.ts';
import {plannedLane} from './railway.ts';
import type {State} from './state.ts';
import {passengerDialogue,type StationDialogue} from './station-dialogue.ts';
export type PassengerOverlay='normal'|'density'|'satisfaction'|'service';
const phrases:Record<string,[string,string]>={family:['Keluarga','Families'],community:['Sambutan warga saat acara','Community welcome'],baggage_returned:['Bagasi dikembalikan sebelum berangkat','Baggage returned before departure'],information_kiosk_used:['Mencari peron di kios informasi','Looked up the platform at the kiosk'],ticket_machine_purchased:['Membeli tiket di mesin','Bought ticket at machine'],platform_board_read:['Membaca papan peron','Read platform board'],platform_board_changed:['Mengikuti perubahan peron','Followed platform change'],ticket_gate_checked:['Tiket diperiksa di gerbang','Ticket checked at gate'],facility:['Layanan stasiun','Station service'],dining:['Makan / duduk','Dining'],shop:['Berbelanja','Shopping'],visitor:['Pengunjung','Visitor'],visited:['Berkunjung','Visited'],ticket:['Antre tiket','Ticket queue'],wait:['Menunggu','Waiting'],platform:['Menuju peron','To platform'],exit:['Keluar','Leaving'],toilet:['Toilet','Restroom'],ticket_queue:['Antrean loket','Ticket queue'],ticket_pending:['Pembelian tiket belum selesai','Ticket purchase incomplete'],ticket_unavailable:['Layanan tiket tutup','Ticket service unavailable'],boarding_time:['Kehabisan waktu menuju kereta','Ran out of boarding time'],cancelled:['Perjalanan batal','Service cancelled'],platform_access:['Jalur ke peron terhalang','Platform access blocked'],capacity:['Kapasitas penuh','Capacity full'],capacity_or_access:['Akses / perjalanan batal','Access / cancelled service'],departure:['Keberangkatan','Departure'],arrival:['Kedatangan','Arrival'],transit:['Transit','Transfer'],punctual:['Tepat waktu','Punctual'],relaxed:['Santai','Relaxed'],thrifty:['Hemat','Thrifty'],premium:['Premium','Premium'],impulsive:['Impulsif','Impulsive'],practical:['Praktis','Practical'],impatient:['Tidak sabaran','Impatient'],explorer:['Penjelajah','Explorer'],boarded:['Naik kereta','Boarded'],arrived:['Tiba','Arrived'],missed:['Tertinggal','Missed'],entered:['Masuk stasiun','Entered station'],alighted:['Turun kereta','Alighted'],alternative_train:['Memilih kereta alternatif ke tujuan yang sama','Chose alternative train to same destination'],queue_changed:['Berpindah ke loket dengan estimasi lebih cepat','Changed to a faster estimated counter'],ticket_purchased:['Tiket dibeli di loket','Ticket purchased at counter'],connection_ticket:['Tiket lanjutan tersedia','Connection ticket issued'],shop_selected:['Memilih toko sesuai kebutuhan, waktu dan harga','Selected shop by need, time and price'],shop_unavailable:['Pelayanan tidak tersedia atau waktu tidak cukup','Service unavailable or insufficient time'],sold_out:['Produk habis','Product sold out'],purchase:['Pembelian berhasil','Purchase completed'],rain_wait:['Menunggu di bawah hujan','Waiting in rain'],long_queue:['Antrean lama','Long queue'],seat:['Mendapat tempat duduk','Found a seat'],delay:['Kereta terlambat','Train delayed'],clinic:['Pelayanan kesehatan','Clinic service'],lounge:['Ruang tunggu premium','Premium lounge'],baggage_stored:['Bagasi dititipkan','Baggage stored'],baggage_retrieved:['Bagasi diambil','Baggage retrieved']};
const clock=(n:number)=>`${String(Math.floor((n%1440)/60)).padStart(2,'0')}:${String(Math.floor(n%60)).padStart(2,'0')}`;
export function passengerPanel(s:State,lang:string,onClose:()=>void,focus?:(p:Cell)=>void,setOverlay?:(mode:PassengerOverlay)=>void,talk?:(scene:StationDialogue)=>void,focusQueue?:(id:number)=>void,navigate?:(route:string)=>void){
 const tr=(a:string,b:string)=>lang==='id'?a:b;const label=(k:string):string=>k.startsWith('phase_')?label(k.slice(6)):phrases[k]?.[lang==='id'?0:1]??k;
 const el=document.createElement('aside');el.className='rail-panel passenger-panel';const head=document.createElement('div');head.className='rail-head';const title=document.createElement('h2');title.textContent=tr('Kehidupan penumpang','Passenger life');const close=document.createElement('button');close.textContent='✕';close.setAttribute('aria-label',tr('Tutup','Close'));close.onclick=onClose;head.append(title,close);const body=document.createElement('div');const picker=document.createElement('nav');picker.className='rail-tabs';el.append(head,picker,body);let chosen:number|undefined;let tab='overview',detail='summary',filter='all',overlay:PassengerOverlay='normal';
 function line(a:string,b:string|number){const row=document.createElement('div');row.className='rail-row';const left=document.createElement('span'),right=document.createElement('strong');left.textContent=a;right.textContent=String(b);row.append(left,right);body.append(row);}
 function heading(s:string){const h=document.createElement('h3');h.textContent=s;body.append(h);}
 function button(text:string,act:()=>void){const b=document.createElement('button');b.textContent=text;b.onclick=act;body.append(b);return b;}
 function meter(name:string,value:number){const row=document.createElement('div');row.className='passenger-meter';const t=document.createElement('span');t.textContent=`${name} · ${Math.round(value)}%`;const m=document.createElement('progress');m.max=100;m.value=value;m.setAttribute('aria-label',name);row.append(t,m);body.append(row);}
 function riderRoute(p:Passenger,track?:number){
  if(p.phase==='exit')return;
  const step=p.phase==='platform'?2:p.ticket&&p.phase!=='ticket'?1:0;
  const counter=s.items.find(item=>item.id===p.counter&&(item.kind==='ticket'||item.kind==='ticketMachine'));
  const waiting=counter?s.passengers.people.filter(rider=>rider.phase==='ticket'&&rider.counter===counter.id).length:0;
  const ticketDetail=p.ticket?tr('Tiket siap','Ticket ready')
   :step===0&&counter?`#${counter.id} · ${waiting} ${tr('antre','queued')}`:undefined;
  body.append(stationRoute(tr('Perjalanan di stasiun','Station journey'),[
   {label:counter?.kind==='ticketMachine'||p.ticketSource==='machine'?tr('Mesin tiket','Ticket machine'):tr('Loket','Counter'),icon:'ticket',detail:ticketDetail},
   {label:tr('Ruang tunggu','Waiting area'),icon:'seat',detail:step===1?(p.seated?tr('Duduk','Seated'):label(p.phase)):undefined},
   {label:tr('Peron','Platform'),icon:'platform',detail:track===undefined?undefined:`${tr('Jalur','Track')} ${track}`},
  ],step));
  if(step===0&&counter&&waiting>=3&&focusQueue)button(counter.kind==='ticketMachine'?tr('Periksa mesin tiket','Check ticket machine'):tr('Periksa loket','Check counter'),()=>focusQueue(counter.id));
 }
 function profile(p:Passenger){
  button(tr('← Daftar penumpang','← Passenger list'),()=>{chosen=undefined;refresh();});
  const hero=document.createElement('div');
  hero.className='station-passenger-profile';
  const avatar=document.createElement('img');
  avatar.className='npc-profile-sprite';
  actorPreview(avatar,`p_${p.appearance}_idle_south_0`);
  avatar.alt='';
  const identity=document.createElement('div');
  const name=document.createElement('h3');
  name.textContent=`#${p.id} · ${label(p.kind)}`;
  const activity=document.createElement('small');
  activity.textContent=p.seated?tr('Duduk','Sitting'):label(p.phase);
  identity.append(name,activity);
  hero.append(avatar,identity);
  body.append(hero);
  const mode=arrivalMode(p);
  line(tr('Datang dengan','Transport'),tr(mode[0],mode[1]));
  const pastime=routine(p,s.minute);
  if(pastime)line(tr('Kegiatan','Activity'),tr(pastime[0],pastime[1]));
  if(p.regular!==undefined)line(tr('Pelanggan tetap','Regular'),regulars[p.regular].name);
  if(p.feeder)line(tr('Naik angkot dari','Minibus from'),p.feeder==='homes'?tr('Kampung Melati','Jasmine Village'):tr('Simpang Timur','East Junction'));
  const friend=p.companion;
  if(friend){
   const name=friend.group==='school'?tr('Teman sekolah','School friends'):tr('Rombongan wisata','Tour group');
   line(name,friend.met?tr('Bertemu · +2 kepuasan','Met · +2 satisfaction'):tr('Menuju kereta','Heading to train'));
   if(s.passengers.people.some(q=>q.id===friend.friend))button(tr('Lihat teman #','See friend #')+friend.friend,()=>{chosen=friend.friend;refresh();});
  }
  const partner=relative(p,s.passengers);
  if(p.family&&partner){
   const pair=document.createElement('div');
   pair.className='family-pass';
   const other=document.createElement('img');
   other.className='npc-profile-sprite';
   actorPreview(other,`p_${partner.appearance}_idle_south_0`);
   other.alt='';
   const title=document.createElement('strong');
   title.textContent=p.family.role==='parent'?tr('Bersama anak','With child'):tr('Bersama orang tua','With parent');
   const message=document.createElement('small');
   message.textContent=p.family.soldOut?tr('Kursi untuk berdua habis','Not enough seats for two'):
    p.phase==='exit'?tr('Kembali ke pintu keluar','Returning to exit'):
    !p.ticket?tr('Menunggu dua tiket','Waiting for two tickets'):
    p.seated&&partner.seated?tr('Duduk berdampingan','Sitting together'):tr('Menunggu untuk naik bersama','Waiting to board together');
   const copy=document.createElement('div');
   copy.append(title,message);
   pair.append(other,copy,action('#'+partner.id+' ›',()=>{chosen=partner.id;refresh();}));
   body.append(pair);
  }
  const actions=document.createElement('div');
  actions.className='station-passenger-actions';
  if(talk){
   const dialogue=passengerDialogue(p);
   if(dialogue)actions.append(action(tr('Ajak bicara','Talk'),()=>talk(dialogue)));
  }
  if(focus)actions.append(action(tr('Temukan di peta','Find on map'),()=>focus(p.pos)));
  if(actions.childElementCount)body.append(actions);
  const nav=document.createElement('nav');
  nav.className='rail-tabs';
  body.append(nav);
  pagePicker(nav,[['summary',tr('Perjalanan','Journey')],['needs',tr('Kebutuhan','Needs')],['events',tr('Aktivitas','Activity')]],detail,v=>{detail=v;refresh();},lang);
 if(detail==='summary'){const trip=s.rail.trips.find(t=>t.service.id===p.serviceId&&t.scheduled===p.scheduled),svc=trip?.service??s.rail.services.find(v=>v.id===p.serviceId);line(tr('Tujuan','Destination'),p.destination);if(p.kind==='departure'||p.kind==='transit'){const track=trip?.lane||(svc?plannedLane(s.rail,svc,trip):undefined);riderRoute(p,track);line(tr('Layanan','Service'),svc?.name??'—');line(tr('Jadwal kedatangan','Scheduled arrival'),`D${Math.floor(p.scheduled/1440)+1} · ${clock(p.scheduled)}`);if(p.phase==='exit')line(tr('Jalur','Track'),track??'—');line(tr('Tiket','Ticket'),p.ticket?`✓ ${p.ticketClass??''} ${p.ticketSource==='connection'?tr('Lanjutan','Connection'):p.ticketSource==='machine'?tr('Mesin tiket','Ticket machine'):''}`:'—');line(tr('Tarif dibayar','Fare paid'),p.paid);}line(tr('Kepribadian','Personality'),label(p.personality));line(tr('Anggaran','Budget'),p.budget);meter(tr('Kepuasan','Satisfaction'),p.satisfaction);if(p.missReason)line(tr('Masalah','Issue'),label(p.missReason));}
 else if(detail==='needs'){meter(tr('Lapar','Hunger'),p.hunger);meter(tr('Haus','Thirst'),p.thirst??40);meter(tr('Lelah','Fatigue'),p.fatigue);meter(tr('Toilet','Restroom'),p.toiletNeed??0);}
 else{for(const ev of [...(p.events??[])].reverse())line(`${clock(ev.at)} · ${label(ev.reason)}`,ev.delta===undefined?'':`${ev.delta>0?'+':''}${Math.round(ev.delta)}`);if(!p.events?.length)line(tr('Belum ada catatan aktivitas','No activity records yet'),'—');}}
 function refresh(){const scroll=el.scrollTop;body.replaceChildren();const ps=s.passengers;pagePicker(picker,[['overview',tr('Ringkasan','Overview')],['people',tr('Daftar','Directory')],['analysis',tr('Analisis','Analysis')],['history',tr('Riwayat','History')]],tab,v=>{tab=v;chosen=undefined;refresh();},lang);
 if(tab==='overview'){heading(tr('Saat ini','Now'));const groups=[['all',tr('Penumpang & tamu','Passengers & guests'),ps.people.length],['ticket',tr('Mengantre tiket','Ticket queue'),ps.people.filter(p=>p.phase==='ticket').length],['shop',tr('Berbelanja','Shopping'),ps.people.filter(p=>p.phase==='shop').length],['platform',tr('Menuju peron','To platform'),ps.people.filter(p=>p.phase==='platform').length]] as const;const cards=document.createElement('div');cards.className='passenger-summary';for(const [k,n,v] of groups){const b=document.createElement('button');b.dataset.group=k;const num=document.createElement('strong');num.textContent=String(v);const text=document.createElement('span');text.textContent=n;b.append(num,text);b.onclick=()=>{filter=k;tab='people';refresh();};cards.append(b);}body.append(cards);
 if(s.progress.level>=2||ps.familiesBoarded){
  const count=ps.people.filter(p=>p.family?.role==='parent').length;
  button(tr(`Keluarga di stasiun · ${count} ›`,`Families here · ${count} ›`),()=>{tab='people';filter='family';refresh();});
  line(tr('Keluarga naik bersama','Families boarded together'),ps.familiesBoarded??0);
  line(tr('Keluarga tertinggal','Families left behind'),ps.familiesMissed??0);
 }
 heading(tr('Hasil perjalanan','Journey outcomes'));line(tr('Naik kereta','Boarded'),ps.boarded);line(tr('Turun kereta','Alighted'),ps.alighted);line(tr('Tertinggal','Missed'),ps.missed);line(tr('Tiket terjual','Tickets issued'),ps.tickets);line(tr('Pendapatan tiket sendiri','Owned ticket revenue'),ps.ticketRevenue);line(tr('Reputasi 7 hari','7-day reputation'),`${reputation(ps)}%`);}
 else if(tab==='people'){const p=ps.people.find(p=>p.id===chosen);if(p)profile(p);else{chosen=undefined;const select=document.createElement('select');select.setAttribute('aria-label',tr('Filter penumpang','Filter passengers'));for(const k of ['all','family','departure','arrival','transit','visitor','ticket','shop','platform','wait','exit']){const o=document.createElement('option');o.value=k;o.textContent=k==='all'?tr('Semua','All'):label(k);select.append(o);}select.value=filter;select.onchange=()=>{filter=select.value;refresh();};body.append(select);const people=ps.people.filter(p=>filter==='all'||filter==='family'&&p.family||p.kind===filter||p.phase===filter);if(!people.length&&preferences.graphics==='refined'){
 if(ps.people.length)body.append(stationPostcard('passengers',tr('Tak ada yang cocok','No matches'),
  tr('Coba lihat semua penumpang di stasiun.','Try showing everyone at the station.'),
  [tr('Tampilkan semua','Show everyone'),()=>{filter='all';refresh();}]));
 else body.append(stationPostcard('passengers',tr('Peron masih sepi','The platform is quiet'),
  tr('Saat penumpang tiba, ketuk mereka di daftar ini untuk melihat tujuan dan kebutuhannya.',
     'When passengers arrive, tap a passenger in this list to see their destination and needs.'),
  navigate?[tr('Lihat jadwal kereta','View timetable'),()=>navigate('rail:schedule')]:undefined));
 }else heading(`${tr('Penumpang aktif','Active passengers')} · ${people.length}`);
 for(const p of people){const b=document.createElement('button');b.className='passenger-entry';b.textContent=(p.family?(p.family.role==='parent'?tr('Orang tua ','Parent '):tr('Anak ','Child ')):'')+`#${p.id} · ${p.destination} · ${label(p.phase)}`;b.onclick=()=>{chosen=p.id;detail='summary';refresh();};body.append(b);}}}
 else if(tab==='analysis'){heading(tr('Lapisan peta stasiun','Station map overlay'));const nav=document.createElement('nav');nav.className='rail-tabs';body.append(nav);pagePicker(nav,[['normal',tr('Normal','Normal')],['density',tr('Kepadatan','Density')],['satisfaction',tr('Kepuasan','Satisfaction')],['service',tr('Pelayanan','Service')]],overlay,v=>{overlay=v as PassengerOverlay;setOverlay?.(overlay);refresh();},lang);if(overlay!=='normal'){const desc=document.createElement('p');desc.className='muted';desc.textContent=overlay==='density'?tr('Hijau: 1–2 · kuning: 3–4 · merah: 5+ penumpang per petak.','Green: 1–2 · yellow: 3–4 · red: 5+ passengers per tile.'):overlay==='satisfaction'?tr('Hijau: ≥75% · kuning: 45–74% · merah: di bawah 45%.','Green: ≥75% · yellow: 45–74% · red: below 45%.'):tr('Hijau: 0–1 · kuning: 2–4 · merah: 5+ orang mengantre.','Green: 0–1 · yellow: 2–4 · red: 5+ queued.');body.append(desc);}line(tr('Petak terpadat','Busiest tile'),Math.max(0,...passengerDensity(ps.people).map(r=>r.count)));heading(tr('Loket & antrean','Counters & queues'));for(const a of s.items.filter(a=>a.kind==='ticket'||Object.hasOwn(s.commerce.shops,a.id)))line(`${a.kind} #${a.id}`,ps.people.filter(p=>p.phase==='ticket'&&p.counter===a.id||p.phase==='shop'&&p.shopId===a.id).length);heading(tr('Penyebab tertinggal','Missed-trip reasons'));for(const [k,v] of Object.entries(ps.byReason))line(label(k),v);heading(tr('Reputasi harian','Daily reputation'));for(const r of ps.reputationDays??[])line(`${tr('Hari','Day')} ${r.day+1} · ${r.count}`,`${Math.round(r.sum/Math.max(1,r.count))}%`);}
 else{
 if(!ps.history.length&&preferences.graphics==='refined'){
  body.append(stationPostcard('passengers',tr('Belum ada riwayat','No history yet'),
   tr('Setelah penumpang pergi, kamu bisa melihat hasil perjalanan dan kepuasan mereka di sini.',
      'After passengers leave, check their journey outcomes and satisfaction here.')));
 }else heading(tr('Riwayat terbaru','Recent history'));
 for(const h of ps.history.slice(0,30))line(`#${h.id} · ${h.destination}`,`${label(h.outcome)} · ${h.satisfaction}%`);}el.scrollTop=scroll;}
 refresh();return {panel:el,refresh,select(id:number){tab='people';chosen=id;detail='summary';refresh();}};
}
