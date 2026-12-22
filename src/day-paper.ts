import {regionalEvent} from './balancing.ts';
import {operatingReport} from './finance.ts';
import {districtStats} from './districts.ts';
import type {State} from './state.ts';

// Cash and satisfaction are zero-based. Shop and operational rows start at day one.
export function edition(s:State,day=Math.floor(s.minute/1440)){
 if(day<1||day>Math.floor(s.minute/1440))return;
 const row=s.progress.performance?.find(r=>r.day===day);
 if(!row)return;
 const reputation=s.passengers.reputationDays?.find(r=>r.day===day-1);
 const net=operatingReport(s,Math.floor(s.minute/1440)+2-day).find(r=>r.day===day)?.net;
 const stats=districtStats(s,day);
 const tomorrow=regionalEvent(day+1);
 const stamps=s.progress.book?.city?.districts?.history.find(r=>r.day===day)?.earned??[];
 const satisfaction=reputation?.count?Math.round(reputation.sum/reputation.count):undefined;
 const before=s.progress.performance?.find(r=>r.day===day-1);
 return {...stats,day,stamps,net,satisfaction,tomorrow,completed:row.completed,alighted:row.alighted,
  change:before?row.boarded-before.boarded:undefined,queue:row.peakQueue};
}
