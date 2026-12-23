import {action,el} from './presentation-ui';
import {dateEvent,prepareEvent} from './season';
import {clock,type State} from './state';
import type {Translate} from './station-studio';

export function seasonCard(s:State,tr:Translate,save:()=>void){
 const first=Math.floor(s.minute/1440);
 const card=el('article',undefined,'request-letter');
 card.append(el('h3',tr('Kalender stasiun','Station calendar')));
 for(let day=first,n=0;day<=first+14&&n<3;day++){
  const e=dateEvent(day);
  if(!e||day===first&&s.minute%1440>=e.end)continue;
  n++;
  const today=day===first;
  const label=(today?tr('Hari ini','Today'):tr('Hari ','Day ')+(day+1))+' · '+tr(e.id,e.en);
  const hours=clock({...s,minute:e.start}).time+'–'+clock({...s,minute:e.end}).time;
  const effect=e.extra?tr('Permintaan +','Demand +')+e.extra+'%':tr('Layanan tiket −30%','Ticket speed −30%');
  const paid=s.progress.book?.seasonDay===day;
  card.append(el(today?'strong':'p',label+' · '+hours+(!paid||e.extra?' · '+effect:'')));
  if(!today)continue;
  const plan=e.extra?tr('Petugas tambahan · loket +40%','Extra staff · counters +40%'):tr('Pulihkan layanan normal','Restore normal service');
  if(paid)card.append(el('p','✓ '+plan));
  else{
   const b=action(plan+' · '+e.price,()=>{if(prepareEvent(s,day))save();});
   b.disabled=s.money<e.price;
   card.append(b);
  }
 }
 return card;
}
