import {operatingReport} from './finance.ts';
import {levels} from './progression.ts';
import type {State} from './state.ts';

export function renovationBudget(s:State){
 const next=levels[s.progress.level];
 if(!next)return;
 const remaining=Math.max(0,Math.ceil(next.cost-s.money));
 const today=Math.floor(s.minute/1440)+1;
 const firstFullDay=Math.ceil((s.commerce.reportingSince??s.minute)/1440)+1;
 const start=Math.max(today-7,firstFullDay);
 const days=Math.max(0,today-start);
 const net=operatingReport(s,8).filter(row=>row.day>=start&&row.day<today).reduce((sum,row)=>sum+row.net,0);
 const average=days?net/days:0;
 const estimate=remaining===0?0:average>0?Math.ceil(remaining/average):undefined;
 return {remaining,cost:next.cost,days,net,estimate};
}
