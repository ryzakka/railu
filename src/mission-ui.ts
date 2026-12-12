import {localized} from './navigation';
import {action,el,meter} from './presentation-ui';
import {claim,missions,type MissionCategory} from './progression';
import type {State} from './state';

type MissionGroup=MissionCategory|'claimed';

export function missionPanel(s:State,lang:string,openGroups:Set<MissionGroup>,afterClaim:(reward:number)=>void){
 const tr=(id:string,en:string)=>lang==='id'?id:en;
 const format=new Intl.NumberFormat(tr('id-ID','en-US'));
 const groups:[MissionCategory,string][]=[
  ['rail',tr('Kereta dan penumpang','Rail and passengers')],
  ['commerce',tr('Toko dan fasilitas','Shops and facilities')],
  ['station',tr('Pengembangan stasiun','Station development')],
 ];
 const states=missions.map(m=>({mission:m,value:Math.min(m.target,m.metric(s)),claimed:s.progress.claimed.includes(m.id)}));
 const ready=states.filter(row=>!row.claimed&&row.value>=row.mission.target);
 const pending=states.filter(row=>!row.claimed&&row.value<row.mission.target);
 const claimed=states.filter(row=>row.claimed);
 const panel=el('section',undefined,'achievement-panel');
 const head=el('div',undefined,'game-profile-head');
 head.append(el('h3',tr('Pencapaian','Achievements')),el('small',tr(
  `${claimed.length}/${missions.length} diklaim`,`${claimed.length}/${missions.length} claimed`)));
 panel.append(head);

 function row(entry:typeof states[number]){
  const {mission:m,value}=entry;
  const label=localized(m.name,lang);
  const item=el('article',undefined,'game-profile achievement-row');
  item.dataset.mission=m.id;
  const copy=el('div',undefined,'achievement-copy');
  copy.append(el('strong',label));
  const reward='+'+format.format(m.reward);
  if(!entry.claimed&&value<m.target){
   const progress=`${format.format(value)}/${format.format(m.target)} · ◉ ${reward}`;
   copy.append(el('small',progress),meter(value,m.target,label));
  }else if(entry.claimed){
   copy.append(el('small',tr(`${reward} diterima`,`${reward} collected`)));
  }else{
   item.append(copy,action(tr(`Klaim ${reward}`,`Claim ${reward}`),()=>{
    if(claim(s,m.id))afterClaim(m.reward);
   },'game-primary'));
   return item;
  }
  item.append(copy);
  return item;
 }
 function group(id:MissionGroup,title:string,entries:typeof states){
  if(!entries.length)return;
  const details=el('details',undefined,'task-detail achievement-group');
  const summary=el('summary');
  summary.append(el('strong',title),el('small',String(entries.length)));
  details.append(summary,...entries.map(row));
  details.open=openGroups.has(id);
  details.ontoggle=()=>{
   if(details.open)openGroups.add(id);
   else openGroups.delete(id);
  };
  panel.append(details);
 }
 if(ready.length){
  const queue=el('section',undefined,'achievement-ready');
  queue.append(el('h4',tr('Siap diklaim','Ready to claim')),...ready.map(row));
  panel.append(queue);
 }
 for(const [id,title] of groups)group(id,title,pending.filter(entry=>entry.mission.category===id));
 group('claimed',tr('Sudah diklaim','Claimed'),claimed);
 return panel;
}
