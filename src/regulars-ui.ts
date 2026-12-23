import {biographies,regulars,chapter,type Regular} from './regulars';
import {el,action} from './presentation-ui';

export function regularLetter(r:Regular,index:number,tr:(id:string,en:string)=>string,
 talk:(key:typeof regulars[number]['key'],copy:string,happy?:boolean)=>HTMLElement,read:()=>void){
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
 return article;
}
