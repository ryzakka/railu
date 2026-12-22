import {regulars,chapter,type Regular} from './regulars';
import {el,action} from './presentation-ui';
import {actorPreview} from './asset-ui';

export function regularLetter(r:Regular,index:number,tr:(id:string,en:string)=>string,read:()=>void){
 const profile=regulars[index];
 const article=el('article',undefined,'request-letter');
 const picture=el('img',undefined,'npc-profile-sprite');
 actorPreview(picture,'p_'+profile.look+'_idle_south_0');
 picture.alt='';
 const when=[Math.floor(r.minute/60),r.minute%60].map(n=>String(n).padStart(2,'0')).join(':');
 article.append(picture,el('strong',profile.name+' · '+r.to+' · '+when),
  el('p',tr(`${r.rides} kali naik · ${r.missed} tertinggal`,`${r.rides} rides · ${r.missed} missed`)),
  el('p',tr(profile.intro[0],profile.intro[1])));
 if(r.rides>=3)article.append(el('p',tr('Saya mulai mengenali petugas di sini. Sampai jumpa di kereta berikutnya!','I’m getting to know the staff. See you on the next train!')));
 if(r.rides>=6)article.append(el('p',tr(profile.thanks[0],profile.thanks[1])));
 else article.append(el('small',tr('Cerita berikutnya setelah ','Next story after ')+(r.rides<3?3:6)+tr(' perjalanan.',' trips.')));
 if(r.lastResult==='missed')article.append(el('p',tr('Sayang sekali, tadi saya tertinggal. Semoga besok lebih lancar.','I missed my train. I hope tomorrow goes better.')));
 if((r.read??0)<chapter(r))article.append(action(tr('Baca surat','Mark as read'),read));
 return article;
}
