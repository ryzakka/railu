import type {Commerce} from './commercial.ts';
import type {Role} from "./employees.ts";
const choices:Partial<Record<Role,string[]>>={"dispatcher": ["station_master"], "cook": ["cafe_worker"], "platform": ["conductor"], "porter": ["luggage_officer"], "workshop": ["electrician", "train_inspector"], "information": ["customer_service"]};
export function staffAppearanceChoices(role:Role):readonly string[]{return choices[role]??[];}
export function staffTexture(role:Role,appearance:string|undefined,pose:string,dir:string,frame:number){return `${appearance&&staffAppearanceChoices(role).includes(appearance)?"stafflook_"+appearance:"employee_"+role}_${pose}_${dir}_${frame}`;}

export function porterUsesTrolley(commerce:Commerce,id:number){
 let units=0;
 for(const job of commerce.deliveries)if(job.carrier===id&&job.picked)units+=job.qty;
 for(const job of commerce.unloads??[])if(job.carrier===id&&job.picked)units+=job.qty;
 return units>=8;
}
export function staffTaskTexture(role:Role,appearance:string|undefined,pose:string,dir:string,frame:number,animate:boolean,usesTrolley:boolean){
 const trolley=usesTrolley&&role==='porter'&&pose==='carry';
 return staffTexture(role,appearance,trolley?'trolley':pose,dir,trolley&&!animate?0:frame);
}
