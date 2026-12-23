import {el} from './presentation-ui';
import {regulars} from './regulars';
import {clock,type State} from './state';
import {remarks,report} from './reviews';
import {windowPanel,type Translate} from './station-studio';

export function reviewsPanel(s:State,tr:Translate,go:(route:string)=>void){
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
 const list=el('section',undefined,'voice-list');
 const shown=new Set<string>();
 for(const r of s.passengers.feedback??[]){
  if(shown.has(r.key)||Math.floor(r.at/1440)<Math.floor(s.minute/1440)-6)continue;
  shown.add(r.key);
  const note=el('article',undefined,'game-profile');
  const {day,time}=clock({...s,minute:r.at});
  const name=r.regular===undefined?tr('Pengunjung #','Visitor #')+r.person:regulars[r.regular]?.name;
  note.append(el('strong','★ '+Math.max(1,Math.round(r.score/20))+' / 5 · '+name),
   el('p','“'+tr(...remarks[r.key])+'”'),el('small',tr('Hari ','Day ')+day+' · '+time));
  list.append(note);
  if(shown.size>=6)break;
 }
 if(!shown.size)list.append(el('p',tr('Ulasan muncul saat orang naik kereta atau meninggalkan stasiun.','Feedback appears when people board or leave the station.')));
 panel.append(list);
 return panel;
}
