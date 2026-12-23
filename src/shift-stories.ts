import type {State} from './state.ts';
import {condition} from './unit-care.ts';
import {goodsSold} from './progression.ts';

export const incidents={
 school:['Kunjungan sekolah','School visit','Layani 12 tiket','Issue 12 tickets',12,'passenger:0'],
 late:['Sambungan terlambat','Late connection','Selesaikan 1 perjalanan tepat waktu','Complete one on-time trip',1,'rail:schedule'],
 lost:['Koper tertukar','Swapped suitcases','Tugaskan petugas keamanan selama 30 menit','Keep security on duty for 30 minutes',30,'staff:0'],
 rain:['Berteduh di aula','Rain shelter','Layani 6 penumpang naik','Board 6 passengers',6,'passenger:0'],
 festival:['Bazar di halaman','Station bazaar','Jual 8 produk','Sell 8 products',8,'commerce:shops'],
 repair:['Inspeksi armada','Fleet inspection','Rawat satu unit di bengkel','Service one unit',1,'rail:fleet'],
 relief:['Pergantian regu','Shift change','Jaga loket tetap bertugas selama 45 menit','Staff a ticket desk for 45 minutes',45,'staff:0'],
 tourist:['Wisata akhir pekan','Weekend visitors','Layani 10 penumpang turun','Welcome 10 arrivals',10,'rail:schedule'],
} as const;
type Kind=keyof typeof incidents;
export type ShiftStory={day:number;kind:Kind;status:'open'|'active'|'done'|'skip';start:number;at:number;value:number;helper:boolean};

function metric(s:State,kind:Kind,at:number){
 switch(kind){
  case 'school':return s.passengers.tickets;
  case 'late':return s.rail.completed-s.rail.delayed;
  case 'rain':return s.passengers.boarded;
  case 'festival':return goodsSold(s);
  case 'tourist':return s.passengers.alighted;
  case 'repair':return (s.rail.units??[]).some(u=>(u.condition?.last??-1)>at)?1:0;
  default:return 0;
 }
}

export function shiftChoice(s:State,day:number,choice:'help'|'solo'|'skip'){
 const story=s.progress.book?.shift;
 if(!story||day!==Math.floor(s.minute/1440)||story.day!==day||story.status!=='open')return false;
 if(choice==='help'&&s.money<35)return false;
 story.helper=choice==='help';
 if(story.helper)s.money-=35;
 story.status=choice==='skip'?'skip':'active';
 story.at=Math.floor(s.minute);
 story.start=metric(s,story.kind,story.at);
 return true;
}

export function shiftHelp(s:{progress?:State['progress']},now:number){
 const job=s.progress?.book?.shift;
 return !!job?.helper&&job.day===Math.floor(now/1440)&&job.status==='active';
}

export function shiftTick(s:State){
 const book=s.progress.book,day=Math.floor(s.minute/1440);
 if(!book||s.progress.level<2)return;
 if(book.shift?.day!==day){
  const options:Kind[]=['school','relief','festival','tourist'];
  if(s.staff.employees.some(e=>e.role==='security'))options.push('lost');
  const worn=s.rail.units?.some(u=>condition(u).clean<=40&&s.rail.fleet.some(f=>f.unitIds?.includes(u.id)));
  const kind=worn&&day%2===0?'repair':s.progress.weather==='rain'?'rain':
   s.rail.departures?.some(r=>r.at>=s.minute-1440&&r.delay)&&day%2?'late':options[day%options.length];
  book.shift={kind,day,status:'open',start:0,value:0,at:-1,helper:false};
 }
 const j=book.shift;
 if(j.status!=='active'||j.at>=Math.floor(s.minute))return;
 const now=Math.floor(s.minute);
 if(j.kind==='lost'||j.kind==='relief'){
  const role=j.kind==='lost'?'security':'ticket';
  if(s.staff.employees.some(e=>e.role===role&&e.active&&!e.resting&&(e.ready||role==='security'&&e.activity==='patrol')))j.value++;
  j.at=now;
 }else j.value=Math.max(0,metric(s,j.kind,j.at)-j.start);
 const goal=incidents[j.kind][4];
 if(j.value>=goal){
  j.status='done';j.value=goal;
  book.bank+=120;
 }
}
