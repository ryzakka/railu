import {challengeAvailable} from './through-traffic';
import {standings,choosePact,activePact} from './league';
import {action,el} from './presentation-ui';
import {regulars} from './regulars';
import {clock,type State} from './state';
import {remarks,report} from './reviews';
import {windowPanel,type Translate} from './station-studio';

export function reviewsPanel(s:State,tr:Translate,go:(route:string)=>void,changed:()=>void){
 const panel=windowPanel(tr('Suara warga','Passenger voices'),tr);
 panel.classList.add('voices');
 const info=report(s.passengers,s.progress,s.minute);
 const top=el('article',undefined,'game-profile');
 top.append(el('h3',tr('Tujuh hari terakhir','Last seven days')));
 for(const [title,n,value] of [
  [tr('Kepuasan','Satisfaction'),info.count,info.score],
  [tr('Tepat waktu','On time'),info.trips,info.punctual],
  [tr('Berhasil naik','Boarded'),info.riders,info.served],
 ] as const){
  const row=el('div',undefined,'voice-rating');
  const meter=el('meter');meter.max=100;meter.value=value;meter.setAttribute('aria-label',title);
  row.append(el('span',title+' · '+n),meter,el('strong',n?value+'%':'—'));
  top.append(row);
 }
 if(info.qualified&&info.points>=85)top.append(el('strong',tr('★ Stasiun favorit warga','★ Local favourite')));
 panel.append(top);
 const {week,rivals,place,eligible,won}=standings(s);
 const table=el('article',undefined,'game-profile');
 const position=eligible?' · #'+place+' · '+info.points+'/100':'';
 table.append(el('h3',tr('Liga stasiun · Pekan ','Station league · Week ')+(week+1)+position));
 if(!eligible)table.append(el('p',tr('Syarat liga · Lv 2, 20 ulasan, 3 perjalanan dan 10 calon penumpang dalam 7 hari.','Entry · Lv 2, 20 reviews, 3 trips and 10 prospective riders in 7 days.')));
 const details=el('details');
 details.append(el('summary',tr('Pesaing teratas · ','Leader · ')+rivals[0]?.name+' · '+rivals[0]?.score),
  el('p',tr('Poin Anda dari kepuasan (50%), ketepatan waktu (25%) dan keberhasilan naik (25%).','Your score combines satisfaction (50%), punctuality (25%) and boarding (25%).')));
 for(const [i,c] of rivals.entries()){
  const focus=tr(['Industri','Wisata','Niaga'][c.focus],['Industry','Tourism','Trade'][c.focus]);
  details.append(el('p',(i+1+(eligible&&i>=place-1?1:0))+'. '+c.name+' · '+focus+' · '+c.score));
 }
 const pending=s.regional.offers.some(o=>o.specialEvent?.eventId==='league'&&o.expiresAt>s.minute);
 table.append(details,el('p',pending?tr('Undangan Lintas Juara tersedia!','Champions invitation available!'):
  s.progress.book?.invitedWeek===week?tr('Undangan pekan ini sudah diterbitkan.','Invitation already issued this week.'):
  tr('Juara berpeluang mendapat kontrak +25% saat penawaran diperbarui pukul 06.00. Sisakan satu slot kontrak.', 'First place can earn a +25% contract at the 06:00 refresh. Keep a contract slot free.')));
 if(won||pending)table.append(action(tr('Lihat kontrak','See contracts'),()=>go('region:1')));
 panel.append(table);
 if(s.progress.level>=2&&rivals.length&&s.progress.book){
  const pact=activePact(s);
  const deal=el('article',undefined,'game-profile');
  deal.append(el('h3',tr('Mitra lintas · ','Visiting operator · ')+(pact?.city??rivals[0].name)),
   el('small',tr('Satu slot lintas yang masih tersedia per hari. Pilihan berlaku sampai akhir pekan ini.','One available through slot a day. Your choice lasts until the end of this week.')));
  const partner=tr('Kerja sama · permintaan kota mitra +8%','Partnership · +8% demand for the partner city');
  const challenge=tr('Tantangan · layani 3 lintasan mitra untuk ◉ 180','Challenge · clear 3 visiting trains for ◉ 180');
  if(pact)deal.append(el('p',pact.kind==='partner'?partner:challenge+' · '+Math.min(3,pact.days.length)+'/3'));
  else{
   const choose=(kind:'partner'|'challenge')=>{
    if((kind!=='challenge'||challengeAvailable(s))&&choosePact(s,kind,week))changed();
    go('voices');
   };
   deal.append(action(partner,()=>choose('partner')));
   if(challengeAvailable(s))deal.append(action(challenge,()=>choose('challenge')));
   else deal.append(el('small',tr('Tantangan dibuka lagi pekan depan.','Challenges reopen next week.')));
  }
  panel.append(deal);
 }
 const list=el('section',undefined,'voice-list');
 const shown=new Set<string>();
 for(const r of s.passengers.feedback??[]){
  if(shown.has(r.key)||Math.floor(r.at/1440)<Math.floor(s.minute/1440)-6)continue;
  shown.add(r.key);
  const note=el('article',undefined,'game-profile');
  const {day,time}=clock({...s,minute:r.at});
  const name=r.regular===undefined?tr('Pengunjung #','Visitor #')+r.person:regulars[r.regular]?.name;
  note.classList.add('post-note');
  note.append(el('strong','★ '+Math.max(1,Math.round(r.score/20))+' / 5 · '+name),
   el('p','“'+tr(remarks[r.key][0],remarks[r.key][1])+'”'),el('small',tr('Hari ','Day ')+day+' · '+time));
  if(r.key.startsWith('ticket_')||r.key==='long_queue')
   note.append(action(tr('Mesin tiket','Ticket machine'),()=>go('build:ticket-machine')));
  if(['capacity','boarding_time','cancelled','delay'].includes(r.key))
   note.append(action(tr('Tinjau jadwal','Review timetable'),()=>go('rail:schedule')));
  if(r.key==='platform_access')note.append(action(tr('Lihat peron','Platforms'),()=>go('rail:infra')));
  if(r.key==='dirty_toilet')note.append(action(tr('Atur petugas','Manage staff'),()=>go('staff:0')));
  list.append(note);
  if(shown.size>=6)break;
 }
 if(!shown.size)list.append(el('p',tr('Ulasan muncul saat orang naik kereta atau meninggalkan stasiun.','Feedback appears when people board or leave the station.')));
 panel.append(list);
 return panel;
}
