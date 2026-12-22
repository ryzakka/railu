import {eventSpeed} from './event-time';
import type {Focus} from './task-book-ui';
import {missedCount} from './departure-report';
import {openingMission,openingPassengers} from './opening-mission';
import {trainTimeBoard} from './station-board';
import {liveBoardTimes,scheduledBoardTimes} from './train-board-times';
import type {State} from './state';

export function openingMissionHud(lang:string,open:(route:string)=>void,fast:()=>void,focusPlatform:(lane:number)=>void){
 const tr=(id:string,en:string)=>lang==='id'?id:en;
 const root=document.createElement('aside');
 root.id='opening-mission';
 const title=document.createElement('strong');
 title.textContent=tr('Kereta Pertama','First Train');
 root.setAttribute('aria-label',title.textContent);
 const detail=document.createElement('p');
 const timing=trainTimeBoard(lang);
 const progress=document.createElement('span');
 progress.className='opening-mission-progress';
 const toggle=document.createElement('button');
 toggle.className='mission-toggle';
 toggle.type='button';
 toggle.append(title,progress);
 function collapse(collapsed:boolean){
  root.classList.toggle('collapsed',collapsed);
  toggle.setAttribute('aria-expanded',String(!collapsed));
  toggle.title=collapsed?tr('Tampilkan misi','Show mission'):tr('Ciutkan misi','Collapse mission');
 }
 collapse(false);
 let foldAt=Infinity;
 toggle.onclick=()=>{foldAt=Infinity;collapse(!root.classList.contains('collapsed'));};
 const objective=document.createElement('p');
 objective.className='opening-mission-objective';
 objective.setAttribute('role','status');
 const action=document.createElement('button');
 action.type='button';
 const actionRow=document.createElement('div');
 actionRow.className='opening-mission-action';
 const shortcut=document.createElement('button');
 shortcut.type='button';
 shortcut.className='mission-extra';
 shortcut.hidden=true;
 actionRow.append(action,shortcut);
 const flow=document.createElement('div');
 flow.className='boarding-flow';
 const counts=[tr('Beli tiket','No ticket'),tr('Bertiket','Ticketed'),tr('Sudah naik','On board')].map(label=>{
  const stop=document.createElement('span');
  const number=document.createElement('b');
  stop.append(number,label);
  flow.append(stop);
  return number;
 });
 root.append(toggle,objective,timing.root,detail,flow,actionRow);
 let runAction:()=>void=()=>{};
 action.onclick=()=>runAction();
 function text(el:HTMLElement,value:string){if(el.textContent!==value)el.textContent=value;}
 function update(s:State,speed:number,focus?:Focus){
  if(s.minute>=foldAt&&!root.contains(document.activeElement)){
   collapse(true);
   foldAt=Infinity;
  }
  const event=s.progress.book?.community?.event;
  const invite=event&&!event.plan;
  const jumping=speed===eventSpeed;
  const upcoming=event&&s.progress.book?.pin==='event'&&event.from>s.minute;
  const canSkip=upcoming||!!focus&&focus.route!=='time:next'&&s.rail.services.some(v=>v.enabled);
  shortcut.hidden=!focus||(!invite&&!canSkip&&!jumping)||(jumping&&focus.route==='time:next');
  text(shortcut,jumping?tr('Hentikan ■','Stop ■'):upcoming?tr('Ke awal acara »','Skip to start »'):invite?tr('Undangan warga ✦','Town invitation ✦'):tr('Ke keberangkatan »','Next departure »'));
  shortcut.onclick=()=>open(!jumping&&invite?'book:agenda':!jumping&&upcoming?'time:occasion':'time:next');
  if(focus){
   flow.hidden=true;
   if(root.dataset.step!=='task'||root.dataset.pin!==(s.progress.book?.pin??'')){
    root.dataset.pin=s.progress.book?.pin??'';
    collapse(false);
    foldAt=s.minute+30;
   }
   root.dataset.step='task';
   root.hidden=false;
   timing.root.hidden=true;
   detail.hidden=true;
   root.setAttribute('aria-label',focus.title);
   text(title,focus.title);
   text(progress,Math.floor(focus.value)+' / '+focus.target);
   text(objective,focus.objective);
   root.style.setProperty('--mission-progress',Math.min(100,focus.value/focus.target*100)+'%');
   text(action,jumping&&focus.route==='time:next'?tr('Hentikan ■','Stop ■'):focus.button);
   runAction=()=>open(focus.route);
   return;
  }
  if(root.dataset.step==='task'){
   detail.hidden=false;
   text(title,tr('Kereta Pertama','First Train'));
   root.setAttribute('aria-label',title.textContent!);
  }
  const mission=openingMission(s);
  root.hidden=!mission;
  if(!mission)return;
  timing.root.hidden=mission.step!=='run';
  if(mission.step!=='run')flow.hidden=true;
  if(root.dataset.step!==mission.step){
   root.dataset.step=mission.step;
   const step=mission.step==='contract'?1:mission.step==='schedule'?2:3;
   text(progress,`${step} / 3`);
   root.style.setProperty('--mission-progress',step/3*100+'%');
   collapse(false);
  }
  action.disabled=false;
  if(mission.step==='contract'){
   text(objective,tr('Terima kontrak penumpang','Accept a passenger contract'));
   text(detail,tr('Operator mitra menyediakan kereta dan awak.','Your partner supplies the train and crew.'));
   text(action,tr('Pilih kontrak','Choose contract'));
   runAction=()=>open(mission.route);
  }else if(mission.step==='schedule'){
   text(objective,tr('Aktifkan jadwal','Activate the timetable'));
   text(detail,mission.window?`${mission.operator??''} · ${mission.window}`:tr('Periksa layanan yang belum aktif.','Check services that aren’t running yet.'));
   text(action,tr('Atur jadwal','Set timetable'));
   runAction=()=>open(mission.route);
  }else{
   const times=mission.phase!=='upcoming'
    ?liveBoardTimes(mission.trip,s.minute)
    :scheduledBoardTimes(mission.at,mission.service.dwell,mission.service.pass);
   timing.update(times,mission.phase);
   const {unticketed,ticketed,boarded}=openingPassengers(s,mission.service.id,mission.at);
   flow.hidden=mission.phase==='leaving'||unticketed+ticketed+boarded===0;
   if(!flow.hidden){
    [unticketed,ticketed,boarded].forEach((n,i)=>{
     text(counts[i],String(n));
     counts[i].classList.toggle('active',n>0);
    });
   }
   const timetable=`${tr('Hari','Day')} ${Math.floor(mission.at/1440)+1} · ${tr('Jalur','Track')} ${mission.lane}`;
   if(mission.phase==='upcoming'){
    text(objective,tr('Tunggu kereta tiba','Wait for the train'));
    const remaining=Math.max(0,Math.ceil(mission.at-s.minute));
    text(detail,`${timetable}\n${tr(`Tiba dalam ${remaining} menit gim`,`Arrives in ${remaining} game minutes`)}`);
    text(action,speed===5?tr('Lihat peron','View platform'):tr('Percepat menuju kedatangan','Fast-forward to arrival'));
    runAction=speed===5?()=>focusPlatform(mission.lane):fast;
   }else if(mission.phase==='waiting'){
    text(objective,tr('Kereta menunggu jalur','Train awaiting a track'));
    text(detail,timetable);
    text(action,tr('Periksa jalur','Check track'));
    runAction=()=>open(`rail:trip-${mission.tripId}`);
   }else{
    const phases={
     entering:tr('Kereta sedang masuk','Train approaching'),
     stopped:times.departure===undefined?tr('Menunggu izin berangkat','Waiting to depart'):tr('Layani penumpang di peron','Boarding at the platform'),
     leaving:tr('Kereta sedang berangkat','Train departing'),
    };
    text(objective,phases[mission.phase]);
    if(mission.phase==='leaving'){
     const missed=missedCount({misses:mission.trip.passengerMisses??{}});
     text(detail,tr(`${boarded} naik · ${missed} tertinggal`,`${boarded} boarded · ${missed} left behind`));
    }else text(detail,`${mission.service.name} · ${tr('Jalur','Track')} ${mission.lane}`);
    text(action,tr('Lihat peron','View platform'));
    runAction=()=>{collapse(true);focusPlatform(mission.lane);};
   }
  }
 }
 return {root,update};
}
