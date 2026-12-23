import type {Passenger,PassengerState} from './passengers.ts';

export type Companion={friend:number;group:'school'|'tour';met?:boolean};
export function formParty(ps:PassengerState,p:Passenger){
 if(p.family||p.kind!=='departure')return;
 const m=p.scheduled%1440;
 const school=Math.floor(p.scheduled/1440)%7<5&&(m>=360&&m<540||m>=840&&m<1020);
 const group=school?'school':'tour';
 if(ps.people.some(q=>q.companion&&q.serviceId===p.serviceId&&q.scheduled===p.scheduled))return;
 const q=ps.people.find(q=>!q.ticket&&q.id!==p.id&&!q.family&&q.regular===undefined&&!q.companion&&q.kind==='departure'&&q.serviceId===p.serviceId&&q.scheduled===p.scheduled);
 if(!q)return;
 p.companion={friend:q.id,group};
 q.companion={friend:p.id,group};
 p.appearance=school?'student_boy':'tourist_woman';
 q.appearance=school?'student_girl':'photographer_man';
}

export function meetFriend(p:Passenger,ps:PassengerState){
 const c=p.companion;
 if(!c||c.met||!p.ticket||p.phase==='exit')return;
 const q=ps.people.find(q=>q.id===c.friend&&q.companion?.friend===p.id);
 if(!q?.ticket||!q.companion||q.phase==='exit'||q.serviceId!==p.serviceId||q.scheduled!==p.scheduled)return;
 if(Math.abs(p.pos.x-q.pos.x)+Math.abs(p.pos.y-q.pos.y)>3)return;
 c.met=q.companion.met=true;
 for(const member of [p,q])member.satisfaction=Math.min(100,member.satisfaction+2);
}
