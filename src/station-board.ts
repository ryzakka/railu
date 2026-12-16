import {markIcon} from './interface-icons';
import {el} from './presentation-ui';
import type {TrainBoardTimes} from './train-board-times';

const icons='./assets/Game_UI_Kit_V1/03_icons/icon_';
type RouteStop={label:string;detail?:string;icon:string;highlight?:boolean};
type Phase='upcoming'|'waiting'|'entering'|'stopped'|'leaving';

function boardIcon(key:string){
 const image=el('img');
 image.src=icons+key+'.png';
 markIcon(image);
 image.alt='';
 image.width=16;
 image.height=16;
 return image;
}

export function stationRoute(label:string,stops:readonly RouteStop[],current?:number){
 const route=el('ol',undefined,'station-route');
 route.setAttribute('aria-label',label);
 route.style.setProperty('--stops',String(stops.length));
 for(const [index,stop] of stops.entries()){
  const node=el('li',undefined,'station-stop');
  if(stop.highlight)node.classList.add('station-stop-home');
  if(index===current)node.setAttribute('aria-current','step');
  if(current!==undefined&&index<current)node.classList.add('station-stop-past');
  node.append(boardIcon(stop.icon),el('strong',stop.label));
  if(stop.detail)node.append(el('small',stop.detail));
  route.append(node);
 }
 return route;
}

export function contractRouteBoard(lang:string,station:string,origin?:string,destination?:string){
 const id=lang==='id';
 const stops:RouteStop[]=[];
 if(origin)stops.push({label:origin,detail:id?'Asal':'Origin',icon:'map'});
 stops.push({label:station,detail:id?'Stasiun ini':'Your station',icon:'rail',highlight:true});
 if(destination)stops.push({label:destination,detail:id?'Tujuan':'Destination',icon:'map'});
 return stationRoute(id?'Rute kontrak':'Contract route',stops);
}

export function trainTimeBoard(lang:string){
 const tr=(id:string,en:string)=>lang==='id'?id:en;
 const root=el('div',undefined,'train-time-board');
 root.setAttribute('role','group');
 root.setAttribute('aria-label',tr('Kedatangan dan keberangkatan','Arrival and departure'));
 const arrivalLabel=el('span',undefined,'train-time-label');
 const departureLabel=el('span',undefined,'train-time-label');
 const arrival=el('strong',undefined,'train-time-value');
 const departure=el('strong',undefined,'train-time-value');
 const path=el('div',undefined,'train-time-path');
 const marker=boardIcon('train');
 marker.className='train-time-marker';
 const dwell=el('small',undefined,'train-time-dwell');
 path.append(el('span',undefined,'train-time-line'),marker,dwell);
 const left=el('div',undefined,'train-time-end train-time-arrival');
 const right=el('div',undefined,'train-time-end train-time-departure');
 left.append(arrivalLabel,arrival);
 right.append(departureLabel,departure);
 root.append(left,path,right);
 function update(times:TrainBoardTimes,phase?:Phase){
  root.dataset.phase=phase??'schedule';
  function clock(at?:number){
   if(at===undefined||!Number.isFinite(at))return '—';
   const value=((Math.floor(at)%1440)+1440)%1440;
   const day=Math.floor(at/1440)-Math.floor(times.reference/1440);
   return `${String(Math.floor(value/60)).padStart(2,'0')}:${String(value%60).padStart(2,'0')}${day>0?` +${day}`:''}`;
  }
  function write(node:HTMLElement,text:string){if(node.textContent!==text)node.textContent=text;}
  const arrivalCopy=times.arrivalKind==='estimated'?tr('Perkiraan tiba','Est. arrival')
   :times.arrivalKind==='actual'?tr('Tiba di peron','Arrived'):phase==='waiting'||phase==='leaving'?tr('Jadwal tiba','Scheduled arrival'):tr('Tiba','Arrival');
  const departureCopy=times.departureKind==='actual'?tr('Sudah berangkat','Departed')
   :phase==='waiting'?tr('Jadwal berangkat','Scheduled departure')
   :times.departureKind==='earliest'?(times.departure===undefined?tr('Menunggu berangkat','Awaiting departure'):tr('Paling cepat berangkat','Earliest departure')):tr('Berangkat','Departure');
  write(arrivalLabel,arrivalCopy);
  write(departureLabel,departureCopy);
  write(arrival,clock(times.arrival));
  write(departure,clock(times.departure));
  write(dwell,times.passing?tr('Langsung lewat','Passing through'):Number.isFinite(times.stop)?`${times.stop} ${tr('menit','min')}`:'—');
  if(times.departure!==undefined){
   const offset=Math.floor(times.departure/1440)-Math.floor(times.reference/1440);
   departure.title=offset>0?tr(`+${offset} hari`,`+${offset} day(s)`):'';
  }else departure.title='';
 }
 return {root,update};
}
