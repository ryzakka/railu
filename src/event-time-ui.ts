import {nextWaveGoal,operatorGoal,nextDepartureGoal,nextRenewalGoal,readyRenewal,type TimeGoal} from './event-time';
import {stationPeriod} from './station-day';
import {el} from './presentation-ui';
import {clock,type State} from './state';

export function eventTimePanel(s:State,lang:string,start:(goal:TimeGoal)=>void,open:(route:string)=>void){
 const tr=(id:string,en:string)=>lang==='id'?id:en;
 const panel=el('section',undefined,'rail-panel event-time-panel');
 panel.id='event-time-menu';
 const head=el('div',undefined,'rail-head');
 const close=el('button','×');
 close.onclick=()=>panel.remove();
 head.append(el('h2',tr('Percepat waktu','Fast-forward')),close);
 panel.append(head);
 const [,id,en]=stationPeriod(s.minute);
 head.querySelector('h2')!.textContent=tr(id,en)+' · '+clock(s).time;
 for(const goal of [nextDepartureGoal(s),nextWaveGoal(s),nextRenewalGoal(s)]){
  if(!goal)continue;
  const label=goal.kind==='wave'?tr('Ke awal arus penumpang','Next wave of riders'):goal.kind==='departure'?tr('Ke keberangkatan berikutnya','Until next departure'):tr('Ke penawaran perpanjangan','Until next renewal offer');
  const expected=clock({...s,minute:goal.at});
  const button=el('button',label);
  button.type='button';
  button.className='game-primary';
  button.onclick=()=>{
   const current=goal.kind==='wave'?nextWaveGoal(s):goal.kind==='departure'?nextDepartureGoal(s):nextRenewalGoal(s);
   if(!current){button.disabled=true;return;}
   panel.remove();
   start(current);
  };
  panel.append(button,el('p',tr(`Perkiraan Hari ${expected.day} · ${expected.time}`,`Expected Day ${expected.day} · ${expected.time}`)));
 }
 const assignment=operatorGoal(s);
 if(assignment||s.rail.traffic?.job?.status==='offer'){
  const show=el('button',assignment?tr('Menjelang tugas operator','Before operator assignment')+' · '+clock({...s,minute:assignment.at}).time:
   tr('Lihat permintaan operator','View operator request'));
  show.onclick=()=>open(assignment?'time:operator':'rail:traffic');
  panel.append(show);
 }
 const renewal=readyRenewal(s);
 if(renewal){
  const button=el('button',tr('Lihat penawaran perpanjangan yang tersedia','View available renewal offer'));
  button.type='button';
  button.onclick=()=>open(`region:contract:${renewal.id}:renewal`);
  panel.append(button);
 }
 if(panel.children.length===1)panel.append(el('p',tr('Belum ada keberangkatan atau perpanjangan terjadwal.','No departures or renewals are scheduled yet.')));
 else panel.append(el('p',tr('Permainan berhenti otomatis saat kejadian tercapai.','The game pauses when the event is reached.')));
 return panel;
}
