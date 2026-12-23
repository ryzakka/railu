import {deskTick,type DeskCall} from './help-desk.ts';
import {shiftTick,type ShiftStory} from './shift-stories.ts';
import {updateCity,type City} from './city-projects.ts';
import {befriend,tickCommunity,type Community,type Neighbour} from './community.ts';
import {allowsPassengers} from './railway.ts';
import {regionalEvent} from './balancing.ts';
import {isWaitingSeat} from './catalog.ts';
import {busiestTicketQueue, firstContractTripCompleted} from './opening-mission.ts';
import {claim, goodsSold, missions, served} from './progression.ts';
import type {State} from './state.ts';

export type TextPair = readonly [string, string];
type Speaker = Neighbour;
type Request = {
  id:string; speaker:Speaker; title:TextPair; message:TextPair; goal:TextPair;
  route:string; reward:number; progress?:(s:State)=>[number,number]; available:(s:State)=>boolean; done:(s:State)=>boolean;
};
const has=(s:State,kind:string)=>s.items.some(item=>item.kind===kind);
const destinations=(s:State)=>new Set(s.rail.services.filter(v=>v.enabled&&!v.pass&&allowsPassengers(v)).map(v=>v.to)).size;
const seats=(s:State)=>s.items.filter(item=>item.kind==='bench'||item.kind==='premiumBench'||isWaitingSeat(item.kind)).length;

export const requests:Request[]=[
  {
    id:'bench', speaker:'ayu', title:['Tempat menunggu','A place to wait'],
    message:['Aku suka baca sambil menunggu kereta. Boleh tambah tempat duduk di aula?', 'I like reading while I wait. Could we have more seats in the hall?'],
    goal:['Sediakan 3 bangku di stasiun','Have 3 benches at the station'],
    route:'build:bench', reward:100, progress:s=>[seats(s),3], available:s=>seats(s)<3, done:s=>seats(s)>=3,
  },
  {
    id:'queue',speaker:'nisa',title:['Antrean mengular','The long line'],
    message:['Antrean sampai ke pintu! Bantu aku melayani penumpang lebih cepat, ya?', 'The queue reaches the door! Can we speed things up?'],
    goal:['Pasang mesin tiket','Install a ticket machine'],
    route:'build:ticket-machine', reward:200,
    available:s=>(busiestTicketQueue(s)?.count??0)>=3&&!has(s,'ticketMachine'),done:s=>has(s,'ticketMachine'),
  },
  {
    id:'bins',speaker:'bayu',title:['Peron nyaman','A tidy platform'],
    message:['Ada bungkus makanan tercecer. Tempat sampah di dekat bangku pasti membantu.', 'I found wrappers on the floor. A bin by the benches would help.'],
    goal:['Sediakan tempat sampah','Provide a waste bin'],route:'build:bin',reward:75,
    available:s=>s.staff.litter.length>0&&!has(s,'bin')&&!has(s,'recyclingDecor'),
    done:s=>has(s,'bin')||has(s,'recyclingDecor'),
  },
  {
    id:'coffee',speaker:'intan',title:['Secangkir lagi','One more cup'],
    message:['Biji kopi mulai menipis. Bisa kirim bahan untuk seduhan berikutnya?', 'I’m low on coffee beans. Could you send more for the next brew?'],
    goal:['Isi stok biji kopi di kafe','Stock coffee beans at a café'],route:'commerce:needs',reward:140,
    available:s=>Object.values(s.commerce.shops).some(shop=>shop.kind==='cafe'&&!shop.stock.beans),
    done:s=>{const cafes=Object.values(s.commerce.shops).filter(shop=>shop.kind==='cafe');return cafes.length>0&&cafes.every(shop=>shop.stock.beans>0);},
  },
  {
    id:'board',speaker:'maya',title:['Jangan salah peron','Which platform?'],
    message:['Ini kunjungan pertamaku. Kalau ada papan informasi, aku bisa cari keretaku sendiri!', 'It’s my first visit. A departures board would help me find my train!'],
    goal:['Pasang papan informasi peron','Install a platform board'],route:'build:platformBoard',reward:150,
    available:s=>firstContractTripCompleted(s)&&!has(s,'platformBoard'),done:s=>has(s,'platformBoard'),
  },
  {
    id:'cities',speaker:'ratri',title:['Kota tetangga','Our neighbours'],
    message:['Warga ingin berkunjung ke kota lain tanpa berganti kereta. Ayo perluas rute kita!', 'Our neighbours would love a direct train. Let’s connect another town!'],
    goal:['Layani dua tujuan aktif','Serve two active destinations'],route:'region:1',reward:300,progress:s=>[destinations(s),2],
    available:s=>firstContractTripCompleted(s)&&destinations(s)<2,
    done:s=>destinations(s)>=2,
  },
  {
    id:'family',speaker:'bayu',title:['Berangkat bersama','All aboard together'],
    message:['Ada keluarga yang mau naik kereta bersama. Bantu mereka dapat dua tiket dan cukup waktu menuju peron.',
     'A family wants to travel together. Help them get two tickets and reach the platform in time.'],
    goal:['Antar 3 keluarga naik bersama','Board 3 families together'],route:'passenger:0',reward:180,
    progress:s=>[s.passengers.familiesBoarded??0,3],
    available:s=>s.progress.level>=2&&(s.passengers.familiesBoarded??0)<3,
    done:s=>(s.passengers.familiesBoarded??0)>=3,
  },
  {
    id:'fleet',speaker:'damar',title:['Dari bengkel','From the workshop'],
    message:['Lokomotif kita sudah ada. Yuk, pasangkan gerbong dan rakit rangkaian pertama!', 'We have a locomotive. Let’s couple the cars and build our first train!'],
    goal:['Rakit satu rangkaian','Assemble a train'],route:'rail:assemble',reward:500,
    available:s=>!!s.rail.units?.some(u=>u.kind==='loco')&&!s.rail.fleet.length,done:s=>s.rail.fleet.length>0,
  },
];

const counts={
  passengers:served,
  trips:(s:State)=>Math.max(0,s.rail.completed-s.rail.delayed),
  sales:goodsSold,
  clean:(s:State)=>s.staff.cleaned,
  tickets:(s:State)=>s.passengers.tickets,
};
type Metric=keyof typeof counts;
const goals:Record<Metric,{title:TextPair;route:string;target:number}>={
  passengers:{title:['Penumpang naik & turun','Boardings & arrivals'],route:'passenger:0',target:20},
  trips:{title:['Perjalanan tepat waktu','On-time trips'],route:'rail:schedule',target:1},
  sales:{title:['Produk terjual','Products sold'],route:'commerce:shops',target:5},
  clean:{title:['Sampah dibersihkan','Litter cleaned'],route:'staff:0',target:3},
  tickets:{title:['Tiket terbit','Tickets issued'],route:'rail:schedule',target:10},
};
type Challenge={metric:Metric;start:number;target:number;paid:boolean};
type Period={index:number;tasks:Challenge[]};
export type TaskBook={
  call?:DeskCall;autoDesk?:boolean;lastCallReward?:number;
  regulars?:import('./regulars.ts').Regular[];
  shift?:ShiftStory;
  pact?:import('./league.ts').Pact;
  invitedWeek?:number;
  seasonDay?:number;
  city?:City;
  community?:Community;
  reopening?:{lastDay:number;onTime:number;days:number;bonus:number};
  daily:Period;weekly:Period;bank:number;pin?:string;nextMailAt?:number;
  letters:Record<string,'new'|'later'|'accepted'|'ready'|'paid'>;
};
function period(s:State,day:number,weekly:boolean):Period {
  const index=weekly?Math.floor(day/7):day;
  const options:Metric[]=[];
  const services=s.rail.services.filter(v=>v.enabled&&!v.pass&&(weekly?v.days.length>0:v.days.includes(day%7)));
  if(services.length)options.push('trips');
  if(services.some(allowsPassengers))options.push('passengers','tickets');
  if(Object.values(s.commerce.shops).some(shop=>shop.open!==shop.close))options.push('sales');
  if(s.staff.employees.some(e=>e.role==='cleaner'))options.push('clean');
  const offset=options.length?index%options.length:0;
  const rotated=options.slice(offset).concat(options.slice(0,offset));
  const tasks=rotated.slice(0,weekly?2:3).map(metric=>({
    metric,start:counts[metric](s),target:goals[metric].target*(weekly?4:1),paid:false,
  }));
  return {index,tasks};
}
export function challenges(s:State,book:TaskBook){
  return (['daily','weekly'] as const).flatMap(kind=>{
    const period=book[kind];
    return period.tasks.map(task=>({
      ...goals[task.metric],kind,task,id:`${kind}-${period.index}-${task.metric}`,
      value:Math.max(0,counts[task.metric](s)-task.start),reward:kind==='daily'?35:120,
    }));
  });
}

// Snapshot counters before the first simulation tick of a new day.
export function beginTasks(s:State,minute=s.minute){
  const day=Math.floor(minute/1440);
  const book:TaskBook=s.progress.book??={daily:period(s,day,false),weekly:period(s,day,true),bank:0,letters:{}};
  if(book.daily.index!==day){
    const newWeek=book.weekly.index!==Math.floor(day/7);
    for(const row of challenges(s,book)){
      if(row.kind==='weekly'&&!newWeek)continue;
      if(!row.task.paid&&row.value>=row.task.target)book.bank+=row.reward;
      if(book.pin===row.id)delete book.pin;
    }
    book.daily=period(s,day,false);
    if(newWeek)book.weekly=period(s,day,true);
  }
  return book;
}

export function checkLetters(s:State){
  const book=s.progress.book;
  if(!book)return;
  shiftTick(s);
  deskTick(s);
  if(book.city)updateCity(s,book.city);
  tickCommunity(s);
  const opening=book.reopening;
  if(opening&&opening.days<3){
    const day=Math.floor(s.minute/1440);
    const trips=s.rail.completed-s.rail.delayed;
    if(opening.lastDay!==day&&trips>opening.onTime){
      opening.bonus+=Math.min(150,s.staff.employees.reduce((n,e)=>n+e.wage,0));
      opening.lastDay=day;
      opening.days++;
    }
    opening.onTime=trips;
  }
  for(const r of requests){
    if(book.letters[r.id]==='accepted'&&r.done(s))book.letters[r.id]='ready';
  }
  // Give each new face time on the map. Later keeps the request in the journal.
  if(s.minute<(book.nextMailAt??0))return;
  const letter=requests.find(r=>!book.letters[r.id]&&r.available(s));
  if(letter){
    book.letters[letter.id]='new';
    book.nextMailAt=s.minute+90;
  }
}
export function acceptLetter(s:State,id:string,accept:boolean){
  const book=beginTasks(s);
  const status=book.letters[id];
  if(status!=='new'&&status!=='later')return false;
  book.letters[id]=accept?'accepted':'later';
  if(accept)book.pin=id;
  checkLetters(s);
  return true;
}

export function availableRewards(s:State,book:TaskBook){
  const rewards=new Map<string,number>();
  if(firstContractTripCompleted(s)&&!s.progress.claimed.includes('firstDeparture'))rewards.set('firstDeparture',500);
  if(book.city?.bonus)rewards.set('cityBonus',book.city.bonus);
  if(book.community?.bonus)rewards.set('eventBonus',book.community.bonus);
  if(book.reopening?.bonus)rewards.set('reopening',book.reopening.bonus);
  if(book.bank>0)rewards.set('bank',book.bank);
  for(const r of requests)if(book.letters[r.id]==='ready'||(book.letters[r.id]==='accepted'&&r.done(s)))rewards.set(r.id,r.reward);
  for(const row of challenges(s,book))if(!row.task.paid&&row.value>=row.task.target)rewards.set(row.id,row.reward);
  for(const m of missions)if(!s.progress.claimed.includes(m.id)&&m.metric(s)>=m.target)rewards.set(m.id,m.reward);
  return rewards;
}
export function collectReward(s:State,id:string){
  const book=beginTasks(s);
  const reward=availableRewards(s,book).get(id);
  if(!reward)return 0;
  if(id==='firstDeparture')s.progress.claimed.push(id);
  else if(id==='cityBonus')book.city!.bonus=0;
  else if(id==='bank')book.bank=0;
  else if(id==='eventBonus')book.community!.bonus=0;
  else if(id==='reopening')book.reopening!.bonus=0;
  else if(requests.some(r=>r.id===id)){
    book.letters[id]='paid';
    befriend(book,requests.find(r=>r.id===id)!.speaker,2);
  }
  else{
    const row=challenges(s,book).find(r=>r.id===id);
    if(row)row.task.paid=true;
    else{
      if(!claim(s,id))return 0;
      if(book.pin===id)delete book.pin;
      return reward;
    }
  }
  if(book.pin===id)delete book.pin;
  s.money+=reward;
  return reward;
}

// Only pay the rewards already visible when the player pressed the button.
export function collectAllRewards(s:State){
  const ready=availableRewards(s,beginTasks(s));
  let amount=0;
  for(const id of ready.keys())amount+=collectReward(s,id);
  return amount;
}

export function agenda(s:State){
  const today=Math.floor(s.minute/1440)+1;
  return Array.from({length:7},(_,offset)=>{
    const day=today+offset;
    return {day,event:regionalEvent(day)};
  });
}
