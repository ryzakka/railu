import {action,el} from './presentation-ui';
import {cityRank,projects} from './city-projects';
import {identities,identityKeys,chooseIdentity,unlocked} from './station-identity';
import type {State} from './state';

export function identityChoices(s:State,tr:(id:string,en:string)=>string,save:()=>void){
 const city=s.progress.book!.city!;
 const choices=el('details',undefined,'task-detail');
 function draw(){
  const selected=city.identities??[];
  const names=selected.map(k=>tr(identities[k][0],identities[k][1])).join(' + ');
  const count=cityRank(city)>=3?2:1;
  choices.replaceChildren(el('summary',tr('Ciri stasiun','Station identity')+' · '+(names||selected.length+'/'+count)));
  choices.append(el('p',tr('Tuntaskan proyek untuk membuka ciri stasiun. Tiga proyek membuka pilihan kedua. Ketuk lagi untuk melepas.',
   'Complete projects to unlock identities. Finish three for a second slot. Tap again to remove.')));
  for(const k of identityKeys){
   const [id,en,benefit,english,color]=identities[k];
   const card=el('article');
   card.style.borderLeft='5px solid #'+color.toString(16);
   const on=selected.includes(k);
   const b=action((on?'✓ ':'')+tr(id,en),()=>{if(chooseIdentity(s,k)){save();draw();}});
   b.setAttribute('aria-pressed',String(on));
   b.disabled=!unlocked(city,k)||!on&&selected.length>=count;
   card.append(b,el('p',tr(benefit,english)));
   if(!unlocked(city,k))card.append(el('small',k==='heritage'?tr('Butuh 2 proyek','Needs 2 projects'):
    tr('Tuntaskan proyek ','Finish project ')+tr(projects[k].name[0],projects[k].name[1])));
   choices.append(card);
  }
 }
 draw();return choices;
}
