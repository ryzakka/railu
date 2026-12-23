import type {Passenger,PassengerState} from './passengers.ts';
import type {Progress} from './progression.ts';

export const remarks={
 missed:['Kereta saya sudah berangkat.','I missed my train.'],
 dirty_toilet:['Toiletnya perlu dibersihkan.','The washroom needs cleaning.'],
 long_queue:['Lama sekali antre tiketnya.','I waited ages for a ticket.'],
 delay:['Sayang keretanya terlambat.','My train was late.'],
 sold_out:['Yang mau saya beli habis.','What I wanted was sold out.'],
 prayer:['Masih sempat salat sebelum berangkat.','There was time for prayer.'],
 clinic:['Terima kasih sudah merawat saya.','Thanks for taking care of me.'],
 lounge:['Bisa istirahat di ruang tunggu premium.','I rested in the lounge.'],
 seat:['Syukurlah, dapat tempat duduk.','Glad I found a seat.'],
 purchase:['Sempat mampir belanja.','I had time to shop.'],
 boarded:['Sudah naik. Sampai jumpa lagi!','On board. See you again!'],
 arrived:['Sudah sampai di tujuan.','I made it to my destination.'],
 visited:['Tadi mampir ke stasiun.','I dropped by the station.'],
};
export type Feedback={at:number;person:number;regular?:number;score:number;key:keyof typeof remarks};
export function review(ps:PassengerState,p:Passenger,at:number,outcome:string){
 const key=outcome==='missed'?'missed':
  (Object.keys(remarks) as (keyof typeof remarks)[]).find(k=>p.events?.some(e=>e.reason===k))??
  (outcome==='boarded'?'boarded':outcome==='arrived'?'arrived':'visited');
 const rows=ps.feedback??=[];
 rows.unshift({at,person:p.id,regular:p.regular,score:p.satisfaction,key});
 if(rows.length>40)rows.pop();
}
export function report(ps:PassengerState|undefined,progress:Progress|undefined,minute:number){
 const day=Math.floor(minute/1440);
 const recent=ps?.reputationDays?.filter(r=>r.day>=day-6&&r.day<=day)??[];
 const count=recent.reduce((n,r)=>n+r.count,0);
 const score=count?Math.round(recent.reduce((n,r)=>n+r.sum,0)/count):0;
 let trips=0,late=0,riders=0,missed=0;
 for(const r of progress?.performance??[]){
  if(r.day<day-5||r.day>day+1)continue;
  trips+=r.completed+r.cancelled;late+=r.delayed+r.cancelled;
  riders+=r.boarded+r.missed;missed+=r.missed;
 }
 const punctual=trips?Math.round(100*(1-late/trips)):0;
 const served=riders?Math.round(100*(1-missed/riders)):0;
 const points=Math.round(score*.5+punctual*.25+served*.25);
 return {count,score,trips,punctual,riders,served,points,qualified:count>=20&&trips>=3&&riders>=10};
}
