import {cityRank,projects,type City,type Project} from './city-projects.ts';
import type {State} from './state.ts';
import type {Service} from './railway.ts';

export const identities={
 commuter:['Komuter','Commuter','Layanan tiket 15% lebih cepat saat jam sibuk','15% faster peak ticket service',0x21816b],
 tourism:['Wisata','Tourism','Permintaan akhir pekan +12%','Weekend demand +12%',0xd96237],
 freight:['Barang','Freight','Pendapatan bongkar kargo kontrak +10%','Contract freight handling income +10%',0x985331],
 express:['Antarkota','Intercity','Biaya dasar perjalanan armada sendiri ≥180 menit turun 10%','10% lower base costs for owned trips of 180 min or more',0x315a9c],
 hub:['Persimpangan','Junction','Tambahan satu penumpang setiap angkot','One extra rider on each minibus',0xb43b59],
 heritage:['Bersejarah','Heritage','Biaya dasar kereta uap dan diesel klasik turun 15%','15% lower base costs for steam and heritage diesel',0x744491],
} as const;
export type Identity=keyof typeof identities;
export const identityKeys=Object.keys(identities) as Identity[];
export function unlocked(city:City,key:Identity){
 if(key==='heritage')return cityRank(city)>=2;
 const k:Project=key;
 return (city.progress[k]??0)>=projects[k].target;
}
export function chooseIdentity(s:State,key:Identity){
 const city=s.progress.book?.city;
 if(!city||!identityKeys.includes(key)||!unlocked(city,key))return false;
 const selected=city.identities??=[];
 if(selected.includes(key))city.identities=selected.filter(k=>k!==key);
 else if(selected.length<(cityRank(city)>=3?2:1))selected.push(key);
 else return false;
 return true;
}
export function identityDemand(city:City|undefined,day:number){
 return city?.identities?.includes('tourism')&&day%7>=5?1.12:1;
}
export function identityTicket(city:City|undefined,at:number){
 const m=at%1440;
 return city?.identities?.includes('commuter')&&(m>=360&&m<540||m>=960&&m<1140)?1.15:1;
}
export function identityCost(city:City|undefined,v:Service,cost:number){
 const historic=v.locoModel==='steam_heritage'||v.locoModel==='heritage_diesel';
 let rate=1;
 if(city?.identities?.includes('express')&&v.travel>=180)rate-=.10;
 if(city?.identities?.includes('heritage')&&historic)rate-=.15;
 return Math.round(cost*rate);
}
