import {preferences} from './experience';
import {neighbourhood} from './diorama-layout';
import {action,el} from './presentation-ui';
import {plotDistrict,districtStats,developDistrict,districtOffer,districts,type District} from './districts';
import type {State} from './state';

type Tr=(id:string,en:string)=>string;
export function districtName(key:District,tr:Tr){
 return key==='homes'?tr('Kampung Melati','Jasmine Village'):key==='market'?tr('Pasar Sore','Evening Market'):tr('Simpang Timur','East Junction');
}

export function districtPage(s:State,tr:Tr,refresh:()=>void,locate:(key:District)=>void){
 const root=el('section',undefined,'district-page');
 const plan=s.progress.book?.city?.districts;
 if(!plan)return root;
 const today=districtStats(s);
 const success=today.boarded?Math.floor(100*today.boarded/(today.boarded+today.missed)):0;
 const yesterday=plan.history.at(-1);
 if(yesterday){
  const stats=el('div',undefined,'city-tally');
  stats.append(el('strong',tr('Hasil hari ','Day ')+yesterday.day),
   el('span',tr(`${yesterday.boarded} naik · ${yesterday.missed} tertinggal`,`${yesterday.boarded} boarded · ${yesterday.missed} missed`)),
   el('span',tr(`${yesterday.sales} produk terjual · ${yesterday.punctual} tepat waktu`,`${yesterday.sales} sold · ${yesterday.punctual} on time`)));
  root.append(stats);
 }
 root.append(el('p',tr('Penuhi target harian untuk memperoleh satu cap per kawasan pada tengah malam. Cap tetap tersimpan jika target besok terlewat.',
  'Meet daily goals to earn one stamp per district at midnight. A missed day keeps your stamps.')));
 for(const key of districts){
  const {tier,price,required,ready}=districtOffer(plan,key);
  const card=el('article',undefined,'city-district');
  card.dataset.district=key;
  const title=el('div',undefined,'district-head');
  title.append(el('h3',districtName(key,tr)),el('strong','★ '+tier+'/3'));
  card.append(title);
  const goal=key==='homes'?tr(`${today.boarded}/20 naik · ${success}% dari target 75%`,`${today.boarded}/20 boarded · ${success}% vs 75% target`):
   key==='market'?tr(`${today.sales}/10 produk terjual`,`${today.sales}/10 items sold`):tr(`${today.punctual}/3 tepat waktu`,`${today.punctual}/3 on time`);
  const effect=key==='market'?tr('Kunjungan harian saat toko buka dan ada stok','Daily visits with open, stocked shops'):
   key==='homes'?tr('Permintaan 06–09 dan 16–19','Demand 06–09 and 16–19'):tr('Permintaan di luar jam sibuk','Off-peak demand');
  const amount=(n:number)=>key==='market'?'+'+2*n:'+'+6*n+'%';
  card.append(el('strong',effect+' '+amount(tier)+(tier<3?' → '+amount(tier+1):'')));
  if(tier<3){
   const stamps=el('div',undefined,'district-stamps');
   const progress=ready?tr('Siap dibangun','Ready to build'):(today.goals[key]?'✓ ':'')+tr('Hari ini · ','Today · ')+goal;
   const marks=el('b','●'.repeat(plan.stamps[key])+'○'.repeat(required-plan.stamps[key]));
   marks.setAttribute('aria-label',tr('Cap ','Stamps ')+plan.stamps[key]+'/'+required);
   stamps.append(el('span',progress),marks);
   const buy=action(tr('Bangun · ','Build · ')+price,()=>{
    if(developDistrict(s,key,tier))refresh();
   },'journal-primary');
   buy.disabled=!ready||s.money<price;
   card.append(stamps,buy);
   if(ready&&s.money<price)card.append(el('small',tr('Kurang ','Need ')+(price-s.money)+tr(' koin',' more coins')));
  }else card.append(el('p',tr('Seluruh tahap pembangunan selesai.','All stages complete.')));
  if(preferences.graphics==='refined'&&neighbourhood(s.progress.level,s.progress.land).some(h=>plotDistrict(h.x)===key)){
   card.append(action(tr('Lihat lokasi','Locate'),()=>locate(key)));
  }
  root.append(card);
 }
 if(plan.history.length){
  const past=el('details',undefined,'task-detail');
  past.append(el('summary',tr('Riwayat cap · 7 hari','Stamp history · 7 days')));
  for(const row of [...plan.history].reverse()){
   past.append(el('p',tr('Hari ','Day ')+row.day+' · '+(row.earned.map(k=>districtName(k,tr)).join(', ')||'—')));
  }
  root.append(past);
 }
 return root;
}
