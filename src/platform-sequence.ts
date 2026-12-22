import {allowsPassengers,type Trip} from './railway.ts';
export function platformCue(t:Trip,minute:number,station?:string){
 if(t.phase==='waiting')return;
 if(t.service.pass||t.through)return ['Langsung','Nonstop'];
 if(t.phase==='entering')return ['Segera tiba','Arriving'];
 if(t.phase==='leaving')return ['Berangkat','Departing'];
 if(!allowsPassengers(t.service))return ['Bongkar muat','Cargo'];
 const left=Math.max(t.since+t.service.dwell,t.meeting?.until??0)-minute;
 if(minute-t.since<1)return t.service.to===station?['Tujuan akhir','Terminus']:['Dahulukan turun','Alight first'];
 if(left<=0)return ['Tunggu sinyal','Await signal'];
 if(left<=4)return ['Panggilan akhir','Last call'];
 if(left<=7)return ['Cek peron','Final checks'];
 return ['Silakan naik','Board now'];
}
