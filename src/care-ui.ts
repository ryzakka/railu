import {condition,careOffer,burnsFuel} from './unit-care';
import {queueAssembly,queueAssemblyIssue,unitReady,queueCare,cancelAssembly,nextFleetArrival,shuntMinutes} from './depot';
import type {Wallet,Fleet} from './railway';
import {action,el,meter} from './presentation-ui';
import {workshopReady,fleetEditable,unitOwner} from './railway';

export function carePanel(w:Wallet,f:Fleet,lang:string,change:(ok:boolean)=>void,watch?:()=>void){
 const tr=(a:string,b:string)=>lang==='id'?a:b;
 const r=w.rail,d=r.depot!;
 const root=el('details',undefined,'task-detail');
 const job=d.job?.fleetId===f.id&&d.job.care?d.job:undefined;
 const units=(f.unitIds??[]).map(id=>r.units!.find(u=>u.id===id)!);
 const low=Math.min(...units.map(u=>Math.min(condition(u).engine,condition(u).wheels,condition(u).clean)));
 const title=el('summary');
 root.append(title);
 const enabled=!!d.automatic?.[f.id];
 const auto=action(enabled?tr('Matikan otomatis','Turn off auto care'):tr('Rawat otomatis','Auto care'),()=>{
  (d.automatic??={})[f.id]=!d.automatic?.[f.id];
  change(true);
 });
 auto.setAttribute('aria-pressed',String(enabled));
 root.append(el('p',tr('Kebersihan di bawah 40% menambah biaya 2 koin per perjalanan. Roda atau mesin di bawah 50% menambah 8. Otomatis menyisakan 1.000 koin.',
 'Below 40% cleanliness costs 2 extra per run. Wheels or engine below 50% cost 8 extra. Auto keeps 1,000 coins in reserve.')),auto);
 if(enabled)root.append(el('small',tr('Pukul 03.00, bersihkan satu unit dengan kebersihan ≤80% jika jadwal aman.','At 03:00 clean one unit at ≤80% cleanliness if time allows.')));
 const updates:(()=>void)[]=[];
 if(job){
  root.open=true;
  const bar=meter(job.total-job.remaining,job.total,tr('Perawatan','Maintenance'));
  updates.push(()=>{bar.value=job.total-job.remaining;});
  root.append(bar,el('p',tr('Biaya saat selesai · ','Charge on completion · ')+job.care!.cost+' ◉'));
  root.append(action(tr('Batalkan perawatan','Cancel care'),()=>change(cancelAssembly(r))));
  if(watch)root.append(action(tr('Lihat depo','View depot'),watch));
 }
 for(const u of units){
  const c=condition(u),offer=careOffer(u);
  root.append(el('h4','#'+u.id+' · '+(u.kind==='car'?u.car:u.model).replaceAll('_',' ')+' · '+c.runs+tr(' perjalanan',' trips')));
  for(const [name,n] of [[tr('Kebersihan','Cleanliness'),c.clean],[tr('Roda','Wheels'),c.wheels],...(u.kind==='loco'?[[tr('Mesin','Engine'),c.engine] as const]:[])] as const){
   root.append(el('small',name+' '+n+'%'),meter(n,100,name));
  }
  if(u.kind==='loco'&&c.engine<35)root.append(el('p',tr('Pemeriksaan tambahan 18 menit. Servis atau ganti lok sebelum bertugas.','Extra 18-minute check. Service or swap this engine before dispatch.')));
  if(burnsFuel(u)){
   const label=tr('Bahan bakar','Fuel');
   root.append(el('small',label+' '+(c.fuel??100)+'%'),meter(c.fuel??100,100,label),
    el('p',tr('Isi penuh termasuk perawatan. Isi darurat di perjalanan +12 koin.','Care includes a full tank. Emergency refuelling costs 12 coins.')));
  }
  if(u.kind==='loco'&&!job){
   for(const spare of r.units??[]){
    if(spare.kind!=='loco'||unitOwner(r,spare.id)||!unitReady(r,spare.id))continue;
    const ids=[spare.id,...f.unitIds!.slice(1)];
    const swap=action(tr('Ganti lok · ','Swap engine · ')+spare.model.replaceAll('_',' ')+' #'+spare.id+' · '+ids.length*8+' min',()=>change(queueAssembly(w,f.name,ids,f.id)));
    updates.push(()=>{swap.disabled=!!queueAssemblyIssue(w,f.name,ids,f.id);});
    root.append(swap);
   }
  }
  if(c.last!==undefined)root.append(el('p',tr('Dirawat hari ','Serviced day ')+(Math.floor(c.last/1440)+1)));
  if(!offer||job)continue;
  const name=offer.kind==='wash'?tr('Cuci','Wash'):offer.kind==='service'?tr('Servis','Service'):tr('Perbaikan berat','Overhaul');
  const button=action(name+' · '+offer.cost+' ◉ · '+offer.minutes+' min',()=>change(queueCare(w,f.id,u.id)));
  const reason=el('p');
  updates.push(()=>{
   const blocked=!workshopReady(w)?tr('Butuh teknisi bertugas','Technician needed'):
    !fleetEditable(r,f.id)||d.job?tr('Tunggu rangkaian dan bengkel bebas','Wait for train and workshop'):
    w.money<offer.cost?tr('Dana kurang','Not enough funds'):
    nextFleetArrival(r,f.id)<=r.lastTick+offer.minutes+shuntMinutes+84?tr('Jadwal terlalu dekat','Next run too soon'):'';
   button.disabled=!!blocked;reason.textContent=blocked;
  });
  root.append(button,reason);
 }
 const update=()=>{
  title.textContent=tr('Perawatan · ','Maintenance · ')+(job?'#'+job.care!.unit+' · '+job.remaining+' min':tr('Terendah ','Lowest ')+low+'%');
  const last=d.lastCare;
  if(!job&&last&&f.unitIds?.includes(last.unit)&&r.lastTick-last.at<180){
   const result=last.ok?tr('selesai','done')+(last.cost?' −'+last.cost+' ◉':''):last.cancelled?tr('dibatalkan','cancelled'):
    tr('terhenti, cek teknisi, dana dan jadwal','interrupted, check crew, cash and schedules');
   title.textContent+=' · #'+last.unit+' '+result;
  }
  if(enabled)title.textContent+=tr(' · Otomatis',' · Auto');
  for(const fn of updates)fn();
 };
 update();
 return {root,update};
}
