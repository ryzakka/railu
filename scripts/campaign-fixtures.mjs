import {hire} from '../src/employees.ts';
const makeWindow=id=>({id,label:id,startMinute:360,endMinute:600,days:[0,1,2,3,4,5,6],minDwell:10,maxDwell:30});
const contract=(id,serviceIds,completedTrips,windowIds)=>({
 id,kind:'regional',category:'passenger',status:'completed',serviceIds,
 windowServiceIds:Object.fromEntries(windowIds.map((w,i)=>[w,serviceIds[i]??serviceIds[0]])),
 windows:windowIds.map(makeWindow),performance:{completedTrips,onTimeTrips:completedTrips,delayedTrips:0,missedTrips:0},fee:200,end:99999,
});
const service=(id,to,owner='external',fleetId)=>({
 id,name:`Service ${id}`,owner,...(fleetId===undefined?{}:{fleetId}),cars:['economy','economy'],livery:'green_gold',
 from:'Lembah',to,direction:'east',minute:420,days:[0,1,2,3,4,5,6],dwell:20,travel:120,preferred:1,
 trackPolicy:'fixed',pass:false,fare:0,fee:200,enabled:false,usage:'passenger',
});
export function qualifyLevel2(s){
 s.passengers.boarded=100;s.passengers.alighted=0;s.rail.completed=5;s.rail.delayed=0;s.rail.missed=0;
 s.regional.contracts=[contract(900,[1],5,['morning'])];
 s.rail.services=[service(1,'Kirana')];s.rail.nextId=2;
 s.rail.routeDays=[{day:1,serviceId:1,contractId:900,name:'Partner',from:'Lembah',to:'Kirana',tickets:0,boarded:0,revenue:0,fees:0,cost:0,completed:5}];
}
export function qualifyTier2(s){
 qualifyLevel2(s);s.progress.level=2;s.rail.completed=20;
 s.regional.contracts=[contract(900,[1,2],5,['morning','evening']),contract(901,[3],1,['day'])];
 s.rail.services=[service(1,'Kirana'),service(2,'Savana'),service(3,'Pesisir')];s.rail.nextId=4;
 s.rail.routeDays=[{day:1,serviceId:1,contractId:900,name:'Partner AM',from:'Lembah',to:'Kirana',tickets:0,boarded:0,revenue:0,fees:0,cost:0,completed:10},{day:1,serviceId:2,contractId:900,name:'Partner PM',from:'Lembah',to:'Savana',tickets:0,boarded:0,revenue:0,fees:0,cost:0,completed:10},{day:1,serviceId:3,contractId:901,name:'Partner 2',from:'Lembah',to:'Pesisir',tickets:0,boarded:0,revenue:0,fees:0,cost:0,completed:1}];
}
export function qualifyTier3(s){
 qualifyTier2(s);s.progress.level=3;if(!s.staff.employees.some(e=>e.role==='driver'))hire(s,'driver');
 const newsId=90;s.items.push({id:newsId,kind:'news',x:50,y:12});
 s.commerce.shops[newsId]={id:newsId,kind:'news',stock:{},prices:{},open:0,close:24,mode:'order',capacity:60,sales:0,revenue:0,failed:0};
 s.commerce.shops[2].sales=50;s.commerce.shops[3].sales=50;
 s.commerce.ledger.push({day:1,sales:0,procurement:100,upgrade:0,units:0,missed:0});
 s.rail.depot={storage:2,parking:2,preferred:{},delivery:{},returning:{},staged:{}};
 s.rail.units=[{id:101,kind:'loco',model:'heritage_diesel',livery:'green_gold'},{id:102,kind:'car',car:'economy',livery:'green_gold'},{id:103,kind:'car',car:'economy',livery:'green_gold'}];
 s.rail.fleet=[{id:104,name:'Rangkaian Perintis',cars:['economy','economy'],livery:'green_gold',unitIds:[101,102,103],locoModel:'heritage_diesel'}];s.rail.nextId=105;
 s.rail.services=[service(1,'Kirana'),service(2,'Savana'),service(3,'Pesisir'),service(50,'Nirmala','owned',104)];
 s.rail.routeDays.push({day:1,serviceId:50,fleetId:104,name:'Rangkaian Perintis',from:'Lembah',to:'Nirmala',tickets:0,boarded:0,revenue:0,fees:0,cost:0,completed:5});
}
export function qualifyTier4(s){
 qualifyTier3(s);s.progress.level=4;s.passengers.boarded=1500;s.rail.completed=100;s.rail.delayed=10;s.rail.missed=0;
 s.rail.services=[service(1,'Kirana'),service(2,'Savana'),service(3,'Pesisir')].map(v=>({...v,enabled:true}));
}
export function qualifyTier5(s){qualifyTier4(s);s.progress.level=5;s.passengers.boarded=4000;s.passengers.reputationDays=[{day:0,count:10,sum:600}];}
export function qualifyTier6(s){qualifyTier5(s);s.progress.level=6;s.passengers.boarded=10000;s.passengers.reputationDays=[{day:0,count:10,sum:700}];}
