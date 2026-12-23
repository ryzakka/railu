import {assemblyIssueMessage} from './assembly-feedback';
import {cancelAssembly,planCoupling,startCoupling,type Coupling} from './depot';
import {fleetPictures,trainStrip} from './fleet-ui';
import {action,el,meter} from './presentation-ui';
import {capacity,length,unitOwner,type Fleet,type Wallet} from './railway';

export function couplingControls(w:Wallet,f:Fleet,lang:string,change:(ok:boolean)=>void,watch?:()=>void){
 const tr=(id:string,en:string)=>lang==='id'?id:en;
 const r=w.rail,d=r.depot!,job=d.job,active=job?.fleetId===f.id&&job.coupling;
 const root=el('details',undefined,'task-detail coupler');
 const title=tr('Lepas / sambung gerbong','Detach / attach car');
 const summary=el('summary',title);
 root.append(summary);
 const verb=(kind:Coupling['kind'])=>kind==='attach'?tr('Sambung','Attach'):tr('Lepas','Detach');
 if(job&&active){
  root.open=true;
  const bar=meter(job.total-job.remaining,job.total,title);
  const update=()=>{
   summary.textContent=verb(active.kind)+' #'+active.unit+' · '+job.remaining+' min';
   bar.value=job.total-job.remaining;
  };
  update();
  root.append(bar,el('p',tr('Jalankan waktu dan pastikan teknisi tetap bertugas hingga selesai.','Resume time and keep the technician on duty until shunting ends.')));
  if(watch)root.append(action(tr('Ikuti langsir','Watch shunt'),watch));
  root.append(action(tr('Batalkan langsir','Cancel shunt'),()=>change(cancelAssembly(r))));
  return {root,update};
 }
 const last=d.lastCoupling;
 if(last?.fleetId===f.id&&r.lastTick-last.at<60){
  const result=last.result==='done'?tr('selesai','complete'):last.result==='cancelled'?tr('dibatalkan','cancelled'):
   tr('terhenti, periksa teknisi dan jadwal','interrupted, check the crew and schedule');
  summary.textContent+=' · '+verb(last.kind)+' #'+last.unit+' '+result;
 }
 const modes=el('div',undefined,'game-segments');
 const form=el('div',undefined,'coupler-form');
 root.append(modes,form);
 let kind:Coupling['kind']='detach';
 let refresh=()=>{};
 function picker(label:string){
  const field=el('label',label);
  const select=el('select');
  field.append(select);
  form.append(field);
  return select;
 }
 function setup(){
  refresh=()=>{};
  form.replaceChildren();
  for(const b of Array.from(modes.querySelectorAll('button')))b.setAttribute('aria-pressed',String(b.dataset.mode===kind));
  const attach=kind==='attach';
  const ids=f.unitIds??[];
  const choices=(r.units??[]).filter(u=>u.kind==='car'&&(attach?!unitOwner(r,u.id):ids.includes(u.id)));
  if(!attach)choices.sort((a,b)=>ids.indexOf(a.id)-ids.indexOf(b.id));
  if(!choices.length){
   form.append(el('p',tr('Belum ada gerbong bebas. Lepas dari rangkaian lain atau beli di Showroom.',
    'No spare cars. Detach one from another train or buy one in the showroom.')));
   return;
  }
  const cars=picker(attach?tr('Gerbong di depo','Stored car'):tr('Gerbong terpasang','Coupled car'));
  for(const u of choices){
   if(u.kind!=='car')continue;
   const model=u.car.replaceAll('_',' ').replace(/\b\w/g,c=>c.toUpperCase());
   cars.add(new Option((attach?'':ids.indexOf(u.id)+' · ')+model+' #'+u.id,String(u.id)));
  }
  const slot=attach?picker(tr('Posisi setelah lokomotif','Position behind engine')):undefined;
  if(slot){
   for(let n=1;n<=ids.length;n++)slot.add(new Option(n===ids.length?n+tr(' · Paling belakang',' · Tail'):String(n),String(n)));
   slot.value=String(ids.length);
  }else cars.value=choices.some(u=>String(u.id)===root.dataset.unit)?root.dataset.unit!:String(ids.at(-1));
  const preview=el('div',undefined,'coupling-preview');
  const operation=():Coupling=>({kind,unit:Number(cars.value),slot:slot?Number(slot.value):ids.indexOf(Number(cars.value))});
  const submit=action(verb(kind),()=>change(startCoupling(w,f.id,operation())),'coupling-submit');
  form.append(preview,submit);
  let signature='';
  refresh=()=>{
   const op=operation(),plan=planCoupling(w,f.id,op);
   const key=JSON.stringify([op,'issue' in plan?plan.issue:plan.consist]);
   if(key===signature)return;
   signature=key;
   preview.replaceChildren();
   submit.disabled='issue' in plan;
   submit.textContent=verb(kind)+' #'+op.unit;
   if('issue' in plan){
    preview.append(el('p',assemblyIssueMessage(plan.issue,lang)));
    return;
   }
   const after=plan.consist.cars;
   const seats=tr('Kursi','Seats')+' '+capacity(f.cars)+' → '+capacity(after);
   const size=tr('Petak','Tiles')+' '+length(f.cars)+' → '+length(after);
   preview.append(trainStrip(fleetPictures(plan.consist),tr('Hasil langsir','Proposed consist')),el('strong',seats+' · '+size));
   if(plan.job.coupling?.shunter)preview.append(el('small',tr('Lok langsir #','Yard diesel #')+plan.job.coupling.shunter));
   submit.textContent+=' · '+plan.job.total+' min';
  };
  cars.onchange=refresh;
  if(slot)slot.onchange=refresh;
  refresh();
 }
 for(const mode of ['detach','attach'] as const){
  const b=action(verb(mode),()=>{kind=mode;setup();});
  b.dataset.mode=mode;
  modes.append(b);
 }
 root.ontoggle=()=>{if(root.open)setup();};
 return {root,update:()=>{if(root.open)refresh();}};
}
