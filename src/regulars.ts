import type {Passenger,PassengerWorld} from './passengers.ts';

export const regulars=[
 {key:'arman',name:'Arman',look:'office_man',intro:['Setiap pagi saya buka bengkel sepeda di dekat pasar.','I open the bicycle shop by the market each morning.'],
  middle:['Saya sudah hafal suara peluit di sini. Anak saya juga ingin ikut naik kereta.','I know that whistle by heart. My child wants to take the train too.'],
  thanks:['Akhir pekan ini saya mau mengajak anak saya mencari sepeda pertamanya!','This weekend I’m taking my child to pick out a first bicycle!']},
 {key:'ayu',name:'Ayu',look:'university_woman',intro:['Saya sedang menggambar stasiun untuk tugas kuliah.','I’m sketching the station for a class project.'],
  middle:['Saya sudah menggambar loket dan jam besar. Tinggal peron saat kereta datang.','I’ve drawn the ticket desk and the big clock. Next is the platform as the train arrives.'],
  thanks:['Sketsa peron kita terpilih untuk pameran kampus!','My platform sketch made the campus exhibition!']},
 {key:'sri',name:'Bu Sri',look:'elder_woman',intro:['Cucu saya suka menghitung gerbong dari jendela.','My grandchild loves counting coaches from the window.'],
  middle:['Cucu saya mulai mencatat nama kereta di buku kecilnya.','My grandchild has started writing train names in a little notebook.'],
  thanks:['Cucu saya hafal semua nama kereta di sini sekarang.','My grandchild knows all the trains here by name now.']},
] as const;
export const biographies=[
 ['Montir sepeda · Kampung Melati','Bicycle mechanic · Jasmine Village'],
 ['Mahasiswi arsitektur · Simpang Timur','Architecture student · East Junction'],
 ['Pensiunan guru · Pasar Sore','Retired teacher · Evening Market']
];
export const favourReward=75;
type Favour={until:number;count:number;done?:boolean};
export type Regular={favour?:Favour;lastScore?:number;to:string;minute:number;lastDay:number;rides:number;missed:number;lastResult?:string;read?:number};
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
 if(r.lastResult==='missed'||(r.lastScore??100)<55){
  p.personality='punctual';
  p.experienceFlags={...p.experienceFlags,preferEarly:true};
 }
 p.appearance=regulars[index].look;
}
export function acceptFavour(r:Regular,now:number){
 if(r.rides<1||r.favour?.done||(r.favour?.until??-1)>now)return false;
 r.favour={until:Math.floor(now)+7*1440,count:0};
 return true;
}
export function recordRegular(w:PassengerWorld,p:Passenger,result:string,now=w.minute??w.passengers.lastTick){
 if(p.regular===undefined)return;
 const person=w.progress?.book?.regulars?.[p.regular];
 if(!person)return;
 person.lastResult=result;person.lastScore=p.satisfaction;
 if(result==='boarded')person.rides++;
 if(result==='missed')person.missed++;
 const task=person.favour;
 if(!task||task.done||now>=task.until||result!=='boarded')return;
 // Arman needs two trips, Ayu a good experience, Sri a chance to rest.
 if(p.regular===1&&p.satisfaction<80||p.regular===2&&!p.experienceFlags?.seat)return;
 task.count++;
 if(task.count>=(p.regular===0?2:1)){
  task.done=true;
  w.progress!.book!.bank+=favourReward;
  person.read=0;
 }
}
export function chapter(r:Regular){
 return r.rides>=6?3:r.rides>=3?2:1;
}
