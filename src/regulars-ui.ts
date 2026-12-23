import {acceptFavour,favourReward,biographies,regulars,chapter,type Regular} from './regulars';
import {el,action} from './presentation-ui';

export function regularLetter(r:Regular,index:number,tr:(id:string,en:string)=>string,
 talk:(key:typeof regulars[number]['key'],copy:string,happy?:boolean)=>HTMLElement,read:()=>void,now:()=>number,refresh:()=>void){
 const profile=regulars[index];
 const article=el('article',undefined,'request-letter');
 const when=[Math.floor(r.minute/60),r.minute%60].map(n=>String(n).padStart(2,'0')).join(':');
 article.append(el('h3',tr('Langganan ke ','Regular to ')+r.to+' · '+when),
  talk(profile.key,tr(profile.intro[0],profile.intro[1]),r.rides>=6),
  el('strong',tr(`${r.rides} kali naik · ${r.missed} tertinggal`,`${r.rides} rides · ${r.missed} missed`)));
 article.append(el('small',tr(biographies[index][0],biographies[index][1])));
 if(r.lastScore!==undefined)article.append(el('p',tr('Kesan terakhir ','Last experience ')+r.lastScore.toFixed(0)+'/100'));
 if(r.rides>=3)article.append(el('p',tr(profile.middle[0],profile.middle[1])));
 if(r.rides>=6)article.append(el('p',tr(profile.thanks[0],profile.thanks[1])));
 else article.append(el('small',tr('Cerita berikutnya setelah ','Next story after ')+(r.rides<3?3:6)+tr(' perjalanan.',' trips.')));
 if(r.lastResult==='missed')article.append(el('p',tr('Sayang sekali, tadi saya tertinggal. Semoga besok lebih lancar.','I missed my train. I hope tomorrow goes better.')));
 if((r.read??0)<chapter(r))article.append(action(tr('Baca surat','Mark as read'),read));
 if(r.rides){
  const f=r.favour;
  const request=[
   tr('Tolong bantu saya naik dua kali untuk mengantar pesanan sepeda.','Help me board twice for bike deliveries.'),
   tr('Saya ingin naik dengan kepuasan minimal 80 untuk menulis ulasan kampus.','Help me board with at least 80 satisfaction for my campus review.'),
   tr('Bolehkah saya duduk sebentar sebelum naik? Saya butuh bangku.','Could I rest on a bench before boarding?')
  ][index];
  article.append(el('p',request));
  if(f?.done)article.append(el('strong',tr('Terima kasih! Hadiah masuk ke jurnal.','Thanks! Reward added to your journal.')));
  else if(f&&f.until>now()){
   const due=[Math.floor(f.until/60)%24,f.until%60].map(n=>String(n).padStart(2,'0')).join(':');
   article.append(el('strong',f.count+'/'+(index===0?2:1)+tr(' · Sebelum hari ',' · Before day ')+(1+Math.floor(f.until/1440))+' · '+due));
  }else article.append(action((f?tr('Coba lagi','Retry'):tr('Bantu','Help'))+' · 7 '+tr('hari','days')+' · ◉ '+favourReward,()=>{
   acceptFavour(r,now());refresh();
  }));
 }
 return article;
}
