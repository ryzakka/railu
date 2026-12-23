import type {State} from './state';
import {calls,answer,deskWait,availableHelper} from './help-desk';
import {roleLabel} from './employees';
import {action,el} from './presentation-ui';
export function helpDesk(s:State,tr:(a:string,b:string)=>string,lang:string,save:()=>void,go:(route:string)=>void){
 const book=s.progress.book!,call=book.call;
 const card=el('article',undefined,'request-letter');
 card.append(el('h3',tr('Pos bantuan','Help desk')));
 const auto=action(book.autoDesk?tr('Otomatis · aktif','Automatic · on'):tr('Otomatis · mati','Automatic · off'),()=>{
  book.autoDesk=!book.autoDesk;
  if(book.autoDesk&&call)answer(s,call.day,'auto');
  save();
 });
 auto.setAttribute('aria-pressed',String(!!book.autoDesk));
 if(call&&call.day===Math.floor(s.minute/1440)){
  const [id,en,role,duration]=calls[call.kind];
  card.append(el('strong',tr(id,en)));
  const wait=deskWait(call,s.minute);
  if(call.mode==='open'){
   card.append(el('p',tr(`Piket mengambil alih dalam ${wait} menit gim.`,`Duty team takes over in ${wait} game minutes.`)));
   const helper=action(roleLabel(role,lang)+' · 10 min · +50',()=>{if(answer(s,call.day,'staff'))save();});
   helper.disabled=!availableHelper(s,role);
   card.append(action(tr('Tangani','Handle')+' · '+duration+' min · +65',()=>{if(answer(s,call.day,'manual'))save();}),helper);
  }else if(call.mode==='done')card.append(el('p',tr('Selesai · Hadiah +','Complete · Gifts +')+book.lastCallReward));
  else if(call.mode==='expired')card.append(el('p',tr('Waktu habis tanpa denda','Expired without penalty')));
  else{
   const who=call.worker??(call.mode==='manual'?tr('Anda','you'):tr('piket','duty team'));
   card.append(el('strong',tr('Ditangani oleh ','Assigned to ')+who),
    el('p',wait?tr(`Tutup buku dan jalankan waktu. Tersisa ${wait} menit gim.`,`Close the journal and resume play. ${wait} game minutes left.`):
     tr('Menunggu anak bertemu orang tuanya.','Waiting for the child to reunite with their parent.')));
  }
  if(s.passengers.people.some(p=>p.id===call.person))card.append(action(tr('Lihat penumpang','View rider'),()=>go('rider:'+call.person)));
 }else card.append(el('p',tr('Menunggu kabar dari aula','Waiting for a call from the hall')));
 card.append(auto);
 return card;
}
