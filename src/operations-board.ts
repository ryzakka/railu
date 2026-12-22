import {platformCue} from './platform-sequence';
import {liveCounts} from './live-service';
import {allowsPassengers,carCapacity} from './railway';
import {watchService} from './event-time';
import {boardingAdvice} from './station-dialogue';
import {dialogueCast} from './dialogue-cast';
import {catalog} from './catalog';
import {missedCount,missCauses,occurrenceKey,recentDepartures,type DepartureReport,type MissCause} from './departure-report.ts';
import {nextArrival} from './game-flow';
import {servicePlatform,trackOrder,type Rail,type Trip} from './railway';
import {el} from './presentation-ui';
import {liveBoardTimes,scheduledBoardTimes} from './train-board-times';
import type {State} from './state';

const phasePriority:Record<Trip['phase'],number>={stopped:0,entering:1,waiting:2,leaving:3};

function currentService(rail:Rail,minute:number,id?:number){
 const trip=id!==undefined?rail.trips.find(t=>t.id===id):[...rail.trips].sort((a,b)=>phasePriority[a.phase]-phasePriority[b.phase]||a.scheduled-b.scheduled)[0];
 const next=trip?{service:trip.service,at:trip.scheduled}:nextArrival(rail.services,minute);
 if(!next)return;
 const {service,at}=next;
 const lane=trip?.lane||trackOrder(rail,service)[0];
 const platform=lane?servicePlatform(rail,service,lane)?.id:undefined;
 const times=trip?liveBoardTimes(trip,minute):scheduledBoardTimes(at,service.dwell,service.pass);
 const delayed=(trip?.phase==='waiting'&&minute>at)||times.arrival>at;
 const phase:keyof typeof phases=delayed?'delayed':trip?.phase??'upcoming';
 return {service,trip,platform,times,phase,lane,at};
}

function clock(at:number|undefined,reference:number){
 if(at===undefined)return '—';
 const m=Math.floor(at)%1440;
 const day=Math.floor(at/1440)-Math.floor(reference/1440);
 return `${String(Math.floor(m/60)).padStart(2,'0')}:${String(m%60).padStart(2,'0')}${day>0?` +${day}`:''}`;
}

function timeRange(times:ReturnType<typeof scheduledBoardTimes>,minute:number,tr:(id:string,en:string)=>string){
 const day=Math.floor(times.arrival/1440);
 const currentDay=Math.floor(minute/1440);
 const prefix=day===currentDay+1?tr('Besok · ','Tomorrow · '):day>currentDay?tr(`Hari ${day+1} · `,`Day ${day+1} · `):'';
 return `${prefix}${clock(times.arrival,times.arrival)} → ${clock(times.departure,times.arrival)}`;
}

function scheduleRoute(state:State,serviceId:number){
 const service=state.rail.services.find(item=>item.id===serviceId);
 return service?.contractId!==undefined&&service.contractWindowId
  ?`region:contract:${service.contractId}:${service.contractWindowId}`
  :service?`rail:service-${service.id}`:'rail:schedule';
}

const phases={
 upcoming:['Akan tiba','Upcoming'],waiting:['Menunggu jalur','Awaiting track'],
 entering:['Sedang masuk','Approaching'],stopped:['Di peron','At platform'],
 leaving:['Berangkat','Departing'],delayed:['Terlambat','Delayed'],
};
const causes:Record<MissCause,[string,string]>={
 ticket_queue:['Masih mengantre tiket','Still in the ticket queue'],
 ticket_pending:['Tiket belum terbeli','Ticket not purchased'],
 ticket_unavailable:['Layanan tiket tidak tersedia','Ticket service unavailable'],
 capacity:['Kereta penuh','Train full'],
 platform_access:['Jalur ke peron terhalang','Platform access blocked'],
 boarding_time:['Belum sampai saat kereta berangkat','Did not reach the train in time'],
 cancelled:['Perjalanan batal','Service cancelled'],
};

type BoardActions={follow?:(id:number)=>void;navigate:(route:string)=>void;focus:(platform:number,access?:boolean)=>void};

export function operationsHud(lang:string,open:(platform?:number,key?:string)=>void){
 const tr=(id:string,en:string)=>lang==='id'?id:en;
 const root=el('button',undefined,'operations-hud');
 root.type='button';
 const title=el('strong');
 const phase=el('span',undefined,'operations-phase');
 const times=el('span',undefined,'operations-times');
 root.append(title,phase,times);
 let shownPlatform:number|undefined;
 let highlight:string|undefined;
 root.onclick=()=>highlight?open(undefined,highlight):open(shownPlatform);
 function update(s:State){
  const current=currentService(s.rail,s.minute);
  shownPlatform=current?.platform;
  root.hidden=!current&&!recentDepartures(s.rail,s.minute).length;
  highlight=undefined;
  const latest=s.rail.departures?.at(-1);
  if(!current?.trip&&latest?.passengerService&&s.minute-latest.at<58){
   const count=missedCount(latest);
   const prior=previousRun(s,latest);
   if(count||prior&&missedCount(prior)){
    highlight=occurrenceKey(latest.serviceId,latest.scheduled);
    title.textContent=latest.name;
    phase.textContent=count?tr('Cek kendala','Review'):tr('Hasil','Results');
    times.textContent=tr(`${latest.boarded} naik · ${count} tertinggal ›`,`${latest.boarded} boarded · ${count} missed ›`);
    root.dataset.phase=count?'delayed':'stopped';
    return;
   }
  }
  if(!current){
   title.textContent=tr('Operasi stasiun','Station operations');
   phase.textContent='';
   times.textContent=tr('Lihat keberangkatan terakhir','View recent departures');
   root.dataset.phase='upcoming';
   return;
  }
  const {service,times:board,platform}=current;
  const live=allowsPassengers(service)&&!service.pass&&current.phase!=='leaving'?
   liveCounts(s,service,current.at,current.lane,board.departure):undefined;
   const announcement=current.trip&&platformCue(current.trip,s.minute,s.name);
  const copy=live?.risk?tr(live.risk+' berisiko',live.risk+' at risk'):announcement&&current.phase!=='delayed'?tr(announcement[0],announcement[1]):phases[current.phase][lang==='id'?0:1];
  const platformText=platform?tr(`Peron ${platform}`,`Platform ${platform}`):tr('Peron belum ditetapkan','Platform pending');
  const timing=`${timeRange(board,s.minute,tr)} · ${platformText}`;
  if(title.textContent!==service.name)title.textContent=service.name;
  if(phase.textContent!==copy)phase.textContent=copy;
  if(times.textContent!==timing)times.textContent=timing;
  root.dataset.phase=live?.risk?'delayed':current.phase;
 }
 return {root,update};
}

function previousRun(s:State,report:DepartureReport){
 return s.rail.departures?.filter(r=>r.serviceId===report.serviceId&&r.to===report.to&&r.passengerService&&r.scheduled<report.scheduled&&r.delay!==undefined).at(-1);
}

export function operationsPanel(s:State,lang:string,actions:BoardActions,selected?:string,tripId?:number){
 const tr=(id:string,en:string)=>lang==='id'?id:en;
 const panel=el('section',undefined,'rail-panel operations-panel');
 const head=el('div',undefined,'rail-head');
 const close=el('button','×');
 close.onclick=()=>panel.remove();
 head.append(el('h2',tr('Operasi stasiun','Station operations')),close);
 panel.append(head);
 function action(label:string,run:()=>void){
  const button=el('button',label);
  button.type='button';
  button.onclick=run;
  return button;
 }
 function focus(platform:number,access=false){
  panel.remove();
  actions.focus(platform,access);
 }
 const current=currentService(s.rail,s.minute,tripId);
 if(current){
  const {service,platform,times}=current;
  const card=el('article',undefined,'game-profile operations-current');
  const status=el('span',phases[current.phase][lang==='id'?0:1],'operations-phase');
  status.dataset.phase=current.phase;
  const schedule=el('p');
  const target=action(tr('Sorot peron','Highlight platform'),()=>{});
  function updateTimes(board:typeof times,number?:number){
   schedule.textContent=timeRange(board,s.minute,tr)+(number?' · '+tr('Peron ','Platform ')+number:'');
   target.hidden=!number;
   if(number)target.onclick=()=>focus(number);
  }
  updateTimes(times,platform);
  card.append(el('strong',`${service.name} · ${service.to}`),status,schedule);
  const manage=action(tr('Atur perjalanan','Manage trip'),()=>{});
  const follow=action(tr('Ikuti kereta','Follow train'),()=>{});
  const tracks=action(tr('Periksa jalur','Check tracks'),()=>{});
  const results=action(tr('Lihat laporan','View report'),()=>actions.navigate('departures:'+occurrenceKey(service.id,current.at)));
  let printCounts:(active:Trip|undefined,times:ReturnType<typeof liveBoardTimes>,report?:DepartureReport)=>void=()=>{};
  if(!service.pass&&allowsPassengers(service)){
   const info=el('section',undefined,'live-service');
   const counts=el('strong'),line=el('span'),risk=el('b');
   const coaches=el('small');
   const meter=el('progress');
   const locate=action(tr('Sorot antrean','Find queue'),()=>{});
   info.append(counts,meter,line,coaches,risk,locate);
   card.append(info);
   printCounts=(active,times,report)=>{
    if((!active&&report)||active?.phase==='leaving'){
     counts.textContent=tr('Perjalanan selesai','Run complete');
     meter.hidden=line.hidden=risk.hidden=locate.hidden=true;
     if(report)counts.textContent=tr(report.boarded+' naik · '+missedCount(report)+' tertinggal',report.boarded+' boarded · '+missedCount(report)+' missed');
     return;
    }
    const n=liveCounts(s,service,current.at,active?.lane||current.lane,times.departure);
    coaches.textContent=active?.coachLoad?.flatMap((n,i)=>{
     const seats=carCapacity[active.service.cars[i]];
     return seats?[tr('Gerbong ','Coach ')+(i+1)+' · '+n+'/'+seats]:[];
    }).join('    |    ')??'';
    counts.textContent=tr('Sudah naik ','Boarded ')+n.boarded+' / '+n.total;
    meter.max=Math.max(1,n.total);meter.value=n.boarded;
    meter.setAttribute('aria-label',counts.textContent);
    line.textContent=tr(`Loket ${n.tickets} · Aula ${n.hall} · Peron ${n.waiting}`,`Tickets ${n.tickets} · Hall ${n.hall} · Platform ${n.waiting}`);
    risk.hidden=!n.risk;
    risk.textContent=tr(n.risk+' berisiko tertinggal · cek akses dan loket',n.risk+' at risk · check access and ticket queues');
    const counter=n.counter;
    locate.hidden=counter===undefined;
    locate.onclick=()=>actions.navigate('queue:'+counter);
   };
  }
  const refresh=()=>{
   const active=s.rail.trips.find(t=>t.service.id===service.id&&t.scheduled===current.at);
   const report=s.rail.departures?.find(r=>r.serviceId===service.id&&r.scheduled===current.at);
   const times=active?liveBoardTimes(active,s.minute):current.times;
   manage.hidden=!active;
   follow.hidden=!actions.follow||!active||active.phase==='waiting'||s.minute<active.since;
   tracks.hidden=active?.phase!=='waiting';
   results.hidden=!!active||!report;
   if(active){
    const lane=active.lane||current.lane;
    updateTimes(times,lane?servicePlatform(s.rail,active.service,lane)?.id:undefined);
    const phase=active.phase==='waiting'&&s.minute>active.scheduled?'delayed':active.phase;
    const cue=platformCue(active,s.minute,s.name);
    status.dataset.phase=phase;
    status.textContent=cue?tr(cue[0],cue[1]):phases[phase][lang==='id'?0:1];
    manage.onclick=tracks.onclick=()=>actions.navigate('rail:trip-'+active.id);
    follow.onclick=()=>actions.follow?.(active.id);
   }else if(report){
    status.dataset.phase='leaving';
    status.textContent=report.misses.cancelled?tr('Dibatalkan','Cancelled'):tr('Berangkat','Departed');
   }
   printCounts(active,times,report);
  };
  refresh();
  panel.addEventListener('station-refresh',refresh);
  card.append(results,manage,follow,target,tracks);
  card.append(action(tr('Buka jadwal','Open timetable'),()=>actions.navigate(scheduleRoute(s,service.id))));
  panel.append(card);
 }
 const reports=recentDepartures(s.rail,s.minute);
 const selectedReport=selected&&reports.find(report=>occurrenceKey(report.serviceId,report.scheduled)===selected);
 if(selectedReport)reports.unshift(...reports.splice(reports.indexOf(selectedReport),1));
 panel.append(el('h3',tr('Keberangkatan · 24 jam terakhir','Departures · Last 24 hours')));
 if(!reports.length)panel.append(el('p',tr('Ringkasan tersedia setelah kereta berangkat.','A report appears after a train departs.')));

 function reportCard(report:DepartureReport){
  const count=missedCount(report);
  const departed=report.delay!==undefined;
  const result=report.passengerService?tr(`${report.boarded} naik · ${count} tertinggal`,`${report.boarded} boarded · ${count} missed`)
   :departed?tr('Berangkat','Departed'):tr('Batal','Cancelled');
  const when=clock(departed?report.at:report.scheduled,s.minute);
  const detail=el('details',undefined,'task-detail operations-report');
  detail.open=report===selectedReport;
  detail.append(el('summary',`${when} · ${report.name} · ${result}`));
  const status=departed
   ?report.delay?tr(`Terlambat ${report.delay} menit`,`Delayed ${report.delay} min`):tr('Tepat waktu','On time')
   :tr('Perjalanan batal','Service cancelled');
  detail.append(el('p',[report.to,status,report.platform&&`${tr('Peron','Platform')} ${report.platform}`].filter(Boolean).join(' · ')));
  for(const cause of missCauses){
   const value=report.misses[cause];
   if(value)detail.append(el('p',`${value} · ${causes[cause][lang==='id'?0:1]}`));
  }
  const prior=departed?previousRun(s,report):undefined;
  const cause=missCauses.filter(c=>report.misses[c]).sort((a,b)=>report.misses[b]!-report.misses[a]!)[0];
  if(report.passengerService&&(cause||prior&&missedCount(prior)&&report.boarded)){
   const advice=el('div',undefined,'bayu-note');
   const portrait=el('img');
   portrait.src=dialogueCast.bayu.url;
   portrait.alt='Bayu';
   const hasMachine=s.items.some(item=>item.kind==='ticketMachine');
   const message=cause==='ticket_queue'&&hasMachine?
    tr('Saat berangkat masih ada antrean. Pantau layanan berikutnya untuk menilai mesin tiket dan waktu berhenti.',
       'There was a queue at departure. Watch the next run to check ticket machines and dwell time.'):
    cause?tr(...boardingAdvice[cause]):
     tr(`Semua ${report.boarded} penumpang naik! Sebelumnya ada ${missedCount(prior!)} yang tertinggal.`,
        `All ${report.boarded} boarded! Last time ${missedCount(prior!)} missed this train.`);
   advice.append(portrait,el('span',message));
   detail.append(advice);
  }
  if(report.passengerService&&prior){
   const missed=missedCount(prior);
   detail.append(el('p',tr(`Perjalanan sebelumnya · ${prior.boarded} naik · ${missed} tertinggal`,
    `Previous trip · ${prior.boarded} boarded · ${missed} missed`)));
  }
  if(report.misses.ticket_queue||report.misses.ticket_pending||report.misses.ticket_unavailable){
   const point=s.items.find(item=>item.id===report.ticketPoint);
   detail.append(action(tr('Periksa layanan tiket','Check ticket service'),()=>actions.navigate(point?`queue:${point.id}`:'staff:0')));
   if(report.misses.ticket_queue&&!s.items.some(item=>item.kind==='ticketMachine')&&s.money>=catalog.ticketMachine.cost){
    detail.append(action(tr(`Bangun mesin tiket · ${catalog.ticketMachine.cost}`,`Build ticket machine · ${catalog.ticketMachine.cost}`),()=>actions.navigate('build:ticket-machine')));
   }
  }
  const platform=report.platform;
  if(platform)detail.append(action(tr('Sorot akses peron','Highlight platform access'),()=>focus(platform,true)));
  detail.append(action(tr('Buka jadwal','Open timetable'),()=>actions.navigate(scheduleRoute(s,report.serviceId))));
  const goal=report.passengerService&&watchService(s,report.serviceId);
  if(goal){
   const day=Math.floor(goal.at/1440)-Math.floor(s.minute/1440);
   const when=day===1?tr('besok ','tomorrow '):day?tr('hari ','day ')+(Math.floor(goal.at/1440)+1)+' · ':'';
   detail.append(action(tr('Pantau lagi','Watch next run')+' · '+when+clock(goal.at,goal.at)+' »',()=>actions.navigate('watch:'+report.serviceId)));
  }
  return detail;
 }
 for(const report of reports){
  const card=reportCard(report);
  if(report===selectedReport)head.after(card);
  else panel.append(card);
 }
 return panel;
}
