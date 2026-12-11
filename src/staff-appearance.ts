import type {Role} from "./employees.ts";
const choices:Partial<Record<Role,string[]>>={"dispatcher": ["station_master"], "cook": ["cafe_worker"], "platform": ["conductor"], "porter": ["luggage_officer"], "workshop": ["electrician", "train_inspector"], "information": ["customer_service"]};
export function staffAppearanceChoices(role:Role):readonly string[]{return choices[role]??[];}
export function staffTexture(role:Role,appearance:string|undefined,pose:string,dir:string,frame:number){return `${appearance&&staffAppearanceChoices(role).includes(appearance)?"stafflook_"+appearance:"employee_"+role}_${pose}_${dir}_${frame}`;}
