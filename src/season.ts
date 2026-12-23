import type {Progress} from './progression.ts';
import type {State} from './state.ts';

// Calendar keys are zero-based simulation days. The journal displays day + 1.
const dates=[
 [1,'Genangan di loket','Flooded ticket hall',0,720,0,60],
 [3,'Pertandingan sore','Afternoon match',840,1200,25,90],
 [5,'Liburan sekolah','School break',360,960,18,80],
 [7,'Arus mudik','Homecoming rush',300,1380,32,120],
 [8,'Arus mudik','Homecoming rush',300,1380,32,120],
 [10,'Arus balik','Return rush',480,1380,28,110],
 [12,'Perawatan jaringan tiket','Ticket network maintenance',420,720,0,55],
 [13,'Pesta lampion','Lantern festival',900,1380,22,80],
] as const;
export function dateEvent(day:number){
 const row=dates.find(r=>r[0]===day%14);
 if(!row||row[0]===1&&day%5!==1)return;
 const [,id,en,start,end,extra,price]=row;
 return {day,id,en,start,end,extra,price};
}
export function activeEvent(progress:Progress|undefined,now:number){
 if(!progress?.book||progress.level<2)return;
 const e=dateEvent(Math.floor(now/1440)),m=now%1440;
 if(e&&m>=e.start&&m<e.end)return e;
}
export function seasonRate(progress:Progress|undefined,now:number,machine:boolean){
 const e=activeEvent(progress,now);
 if(!e)return 1;
 const paid=progress?.book?.seasonDay===e.day;
 if(e.extra)return paid&&!machine?1.4:1;
 return paid?1:.7;
}
export function prepareEvent(s:State,day:number){
 const book=s.progress.book,e=dateEvent(day);
 if(!book||s.progress.level<2||!e||s.money<e.price||day!==Math.floor(s.minute/1440)
  ||s.minute%1440>=e.end||book.seasonDay===day)return false;
 s.money-=e.price;
 book.seasonDay=day;
 return true;
}
