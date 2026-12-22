import type {Passenger,PassengerWorld} from './passengers.ts';

export const regulars=[
 {name:'Pak Damar',look:'office_man',intro:['Setiap pagi saya buka bengkel sepeda di dekat pasar.','I open the bicycle shop by the market each morning.'],
  thanks:['Anak saya ikut hari ini. Kami mau mencari sepeda pertamanya!','My child came along today to pick out a first bicycle!']},
 {name:'Ayu',look:'university_woman',intro:['Saya sedang menggambar stasiun untuk tugas kuliah.','I’m sketching the station for a class project.'],
  thanks:['Sketsa peron kita terpilih untuk pameran kampus!','My platform sketch made the campus exhibition!']},
 {name:'Bu Sari',look:'elder_woman',intro:['Cucu saya suka menghitung gerbong dari jendela.','My grandchild loves counting coaches from the window.'],
  thanks:['Cucu saya hafal semua nama kereta di sini sekarang.','My grandchild knows all the trains here by name now.']},
] as const;
export type Regular={to:string;minute:number;lastDay:number;rides:number;missed:number;lastResult?:string;read?:number};
export function introduce(w:PassengerWorld,start:number){
 const book=w.progress?.book;
 if(!book||!w.progress||w.progress.level<2)return;
 const people=w.passengers.people;
 const p=people.slice(start).find(q=>!q.family&&!q.companion&&!q.feeder);
 if(!p)return;
 const day=Math.floor(p.scheduled/1440),minute=p.scheduled%1440;
 const list=book.regulars??=[];
 let index=list.findIndex(r=>r.to===p.destination&&r.minute===minute);
 if(index<0){
  if(list.length>=regulars.length)return;
  index=list.length;
  list.push({to:p.destination,minute,lastDay:-1,rides:0,missed:0});
 }
 const r=list[index];
 if(r.lastDay>=day||people.some(q=>q.regular===index))return;
 r.lastDay=day;
 p.regular=index;
 p.appearance=regulars[index].look;
}
export function recordRegular(w:PassengerWorld,p:Passenger,result:string){
 if(p.regular===undefined)return;
 const person=w.progress?.book?.regulars?.[p.regular];
 if(!person)return;
 person.lastResult=result;
 if(result==='boarded')person.rides++;
 if(result==='missed')person.missed++;
}
export function chapter(r:Regular){
 return r.rides>=6?3:r.rides>=3?2:1;
}
