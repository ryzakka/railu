import {edition} from './day-paper';
import {districtName} from './district-ui';
import {action,el} from './presentation-ui';
import type {State} from './state';

export function dailyPaper(s:State,tr:(id:string,en:string)=>string,go:(route:string)=>void){
 const latest=Math.floor(s.minute/1440);
 if(latest<1||!s.progress.performance?.some(r=>r.day===latest))return;
 const root=el('details',undefined,'day-paper');
 const summary=el('summary',tr('Kabar stasiun · Hari ','Station gazette · Day ')+latest);
 const body=el('section');
 root.append(summary,body);
 function draw(day:number){
  const news=edition(s,day);
  if(!news)return;
  const heading=el('div',undefined,'paper-head');
  const back=action('‹',()=>draw(day-1)),next=action('›',()=>draw(day+1));
  back.setAttribute('aria-label',tr('Edisi lalu','Older edition'));
  next.setAttribute('aria-label',tr('Edisi berikut','Newer edition'));
  back.disabled=day<=Math.max(1,latest-5)||!s.progress.performance?.some(r=>r.day===day-1);
  next.disabled=day>=latest||!s.progress.performance?.some(r=>r.day===day+1);
  heading.append(back,el('strong',s.name+tr(' · Hari ',' · Day ')+day),next);
  const grid=el('div',undefined,'paper-stats');
  function item(title:string,n:number|string){
   const block=el('div');block.append(el('b',String(n)),el('small',title));grid.append(block);
  }
  item(tr('Naik','Boarded'),news.boarded);
  item(tr('Turun','Arrivals'),news.alighted);
  item(tr('Tertinggal','Missed'),news.missed);
  item(tr('Produk terjual','Sales'),news.sales);
  item(tr('Kepuasan','Satisfaction'),news.satisfaction===undefined?'—':news.satisfaction+'%');
  item(tr('Laba operasi','Operating net'),news.net===undefined?'—':Math.round(news.net).toLocaleString());
  body.replaceChildren(heading,el('h3',tr(`${news.punctual} dari ${news.completed} perjalanan tepat waktu`,`${news.punctual} of ${news.completed} runs on time`)),grid);
  if(news.change!==undefined)body.append(el('p',tr('Perubahan jumlah yang naik ','Boardings change ')+(news.change>0?'+':'')+news.change));
  if(news.stamps.length)body.append(el('strong',tr('Cap baru · ','New stamps · ')+news.stamps.map(k=>districtName(k,tr)).join(', ')));
  if(news.missed>0)body.append(el('p',tr('Antrean tiket terpanjang · ','Peak ticket queue · ')+news.queue));
  if(day===latest){
   if(news.tomorrow)body.append(el('p',tr('Besok lebih ramai · ','Busy tomorrow · ')+news.tomorrow.cities.join(', ')));
   body.append(news.missed?action(tr('Periksa layanan','Check service'),()=>go('passenger:0')):
    action(tr('Lihat keuangan','View finances'),()=>go('commerce:finance')));
  }
 }
 root.ontoggle=()=>{if(root.open)draw(latest);};
 return root;
}
