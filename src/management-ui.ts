import {preferences} from './experience';
import {workforceView} from './workforce-ui';
import {tile,meter,stationPostcard} from './presentation-ui';
import {isStationService,serviceSpecs,serviceFee,setFacilityFee,serviceOccupancy} from './station-services.ts';
import type {State} from './state.ts';
import {setToiletFee,binCapacity} from './employees.ts';
import {demand} from './regional.ts';

export function managementPanel(s:State,lang:string,kind:'staff'|'region',changed:()=>void,close:()=>void,tab=0,
 navigate?:(route:string)=>void,initialFacility?:number){
 const tr=(id:string,en:string)=>lang==='id'?id:en;
 const el=<K extends keyof HTMLElementTagNameMap>(tag:K,text?:string)=>{
  const node=document.createElement(tag);
  if(text!==undefined)node.textContent=text;
  return node;
 };
 const button=(text:string,act:()=>void)=>{
  const b=el('button',text);
  b.onclick=act;
  return b;
 };
 const panel=el('section');
 panel.className='rail-panel management-skin';
 const head=el('div');
 head.className='rail-head';
 head.append(el('h2',kind==='staff'?tr('Pelayanan','Services'):tr('Kota regional','Regional cities')),button('×',close));
 const body=el('div');
 const message=el('p');
 message.setAttribute('role','status');
 panel.append(head,body,message);
 let city=s.regional.cities[0].name;
 let facility=initialFacility;
 const line=(key:string,value:string|number,host:HTMLElement=body)=>{
  const row=el('div');
  row.className='rail-row';
  row.append(el('span',key),el('strong',String(value)));
  host.append(row);
 };
 const summaryFor=(item:State['items'][number])=>{
   const capacity=binCapacity(item.kind);
   if(capacity)return `${s.staff.bins?.[item.id]??0}/${capacity}`;
   if(item.kind==='toilet')return tr('Bersih ','Clean ')+(100-10*(s.staff.washrooms?.[item.id]??0))+'% · '+tr(`Tarif ${s.staff.toiletFees[item.id]??0}`,`Fee ${s.staff.toiletFees[item.id]??0}`);
   return isStationService(item.kind)?`${serviceOccupancy(s.passengers.people,item.id)}/${serviceSpecs[item.kind].capacity}`:'';
  };
 function renderServices(){
  const facilities=s.items.filter(item=>isStationService(item.kind)||item.kind==='toilet'||binCapacity(item.kind)>0);
  const chosen=facilities.find(item=>item.id===facility);
  const labelFor=(item:State['items'][number])=>{
   const labels:Record<string,[string,string]>={atm:['ATM','ATM'],prayerRoom:['Musala','Prayer room'],clinic:['Pos kesehatan','First aid'],lounge:['Lounge premium','Premium lounge'],
    lockerSmall:['Loker kecil','Small luggage locker'],lockerDecor:['Loker bagasi','Luggage locker'],lockerLarge:['Loker besar','Large luggage locker'],toilet:['Toilet','Restroom'],recyclingDecor:['Daur ulang','Recycling']};
   return `${tr(...(labels[item.kind]??['Tempat sampah','Bin']))} #${item.id}`;
  };
  if(chosen){
   body.append(button(tr('‹ Daftar fasilitas','‹ Facility list'),()=>{facility=undefined;message.textContent='';render();}));
   body.append(el('h3',labelFor(chosen)));
   line(tr('Status','Status'),summaryFor(chosen));
   body.lastElementChild?.lastElementChild?.setAttribute('data-facility-status',String(chosen.id));
   const k=chosen.kind;
   if(k==='toilet'||isStationService(k)&&k!=='clinic'&&k!=='prayerRoom'){
    const fee=el('input');
    fee.type='number';fee.min='0';fee.max='100';
    fee.value=String(k==='toilet'?s.staff.toiletFees[chosen.id]??0:serviceFee(s,chosen.id,k));
    const field=el('label',tr('Tarif layanan','Service fee'));
    field.append(fee);
    body.append(field,button(tr('Simpan tarif','Save fee'),()=>{
     const n=fee.valueAsNumber;
     const ok=Number.isInteger(n)&&n>=0&&n<=100&&(k==='toilet'?setToiletFee(s,chosen.id,n):setFacilityFee(s,chosen.id,n));
     message.textContent=ok?tr('Tarif tersimpan.','Fee saved.'):tr('Isi tarif dari 0 sampai 100.','Enter a fee from 0 to 100.');
     if(ok){changed();render();}
    }));
   }
   return;
  }
  for(const item of facilities){
   const row=button('',()=>{facility=item.id;render();panel.scrollTop=0;});
   row.className='contract-list-row';
   const status=el('small',summaryFor(item));
   status.dataset.facilityStatus=String(item.id);
   row.append(el('strong',labelFor(item)),status,el('span','›'));
   body.append(row);
  }
  if(!facilities.length){
   if(preferences.graphics==='refined'){
    body.append(stationPostcard('services',tr('Siapkan fasilitas pertama','Set up your first facility'),
     tr('Bangun toilet atau loker di aula. Kembali ke sini untuk mengatur tarif dan memeriksa pemakaian.',
        'Build a restroom or locker in the hall. Come back here to set fees and check usage.'),
     navigate?[tr('Buka menu Bangun','Open construction'),()=>navigate('build')]:undefined));
   }else body.append(el('p',tr('Belum ada fasilitas yang bisa diatur.','There are no configurable facilities yet.')));
  }
  const report=el('details');
  report.className='task-detail';
  report.append(el('summary',tr('Ringkasan pelayanan','Service summary')));
  for(const [id,en,value] of [
   ['Gaji dibayar','Wages paid',s.staff.wages],['Utilitas dibayar','Utilities paid',s.staff.utilities],
   ['Sampah dibersihkan','Litter cleaned',s.staff.cleaned],['Gangguan ringan','Minor incidents',s.staff.incidents],
   ['Gangguan dicegah','Incidents prevented',s.staff.prevented??0],['Bantuan penumpang','Passenger assistance',s.staff.assisted??0],
   ['Tempat sampah dikosongkan','Bins emptied',s.staff.emptied??0],['Pendapatan toilet','Restroom revenue',s.staff.toiletRevenue],
   ['Pendapatan layanan','Service revenue',s.staff.facilityRevenue??0],['Tanaman dirawat','Gardening tasks',s.staff.gardensTended??0],
  ] as const)line(tr(id,en),value,report);
  for(const [k,n] of Object.entries(s.staff.facilityUses??{}))line(`${tr('Layanan selesai','Completed service')} · ${k}`,n,report);
  body.append(report);
 }
 function renderCities(){
  const picker=el('select');
  for(const c of s.regional.cities){
   const option=el('option',c.name);
   option.value=c.name;
   picker.append(option);
  }
  picker.value=city;
  picker.onchange=()=>{city=picker.value;render();};
  const field=el('label',tr('Kota','City'));
  field.append(picker);
  body.append(field);
  const c=s.regional.cities.find(c=>c.name===city)!;
  const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg');svg.setAttribute('viewBox','0 0 320 235');svg.setAttribute('role','group');svg.setAttribute('aria-label',tr('Peta kota regional','Regional city map'));svg.style.width='100%';svg.style.background='#365347';svg.style.borderRadius='6px';const center=[160,117];const points=[[45,37],[150,25],[270,37],[40,105],[280,107],[32,176],[115,75],[220,73],[105,180],[230,168],[150,215],[285,205]];s.regional.cities.forEach((c,i)=>{const [x,y]=points[i];const path=document.createElementNS(ns,'line');for(const [k,v] of Object.entries({x1:center[0],y1:center[1],x2:x,y2:y,stroke:s.rail.services.some(v=>v.enabled&&(v.from===c.name||v.to===c.name))?'#d8c78d':'#789587','stroke-width':1}))path.setAttribute(k,String(v));svg.append(path);});s.regional.cities.forEach((c,i)=>{const [x,y]=points[i],g=document.createElementNS(ns,'g'),dot=document.createElementNS(ns,'circle'),t=document.createElementNS(ns,'text');dot.setAttribute('cx',String(x));dot.setAttribute('cy',String(y));dot.setAttribute('r',String(5+Math.min(5,c.population/25000)));dot.setAttribute('fill',c.name===city?'#efcc7b':'#98bb91');t.setAttribute('x',String(x));t.setAttribute('y',String(y+15));t.setAttribute('font-size','9');t.setAttribute('text-anchor','middle');t.setAttribute('fill','#fff1ce');t.textContent=c.name;g.append(dot,t);g.style.cursor='pointer';g.setAttribute('tabindex','0');g.setAttribute('role','button');g.setAttribute('aria-label',c.name);g.setAttribute('aria-pressed',String(c.name===city));const activate=()=>{city=c.name;render();};g.addEventListener('click',activate);g.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();activate();}});svg.append(g);});const home=document.createElementNS(ns,'circle');home.setAttribute('cx','160');home.setAttribute('cy','117');home.setAttribute('r','12');home.setAttribute('fill','#dcb86d');svg.append(home);body.append(svg);const caption=document.createElement('p');caption.textContent=tr('Garis emas: kota dengan layanan aktif. Pilih kota pada peta.','Gold lines: cities with active services. Select a city on the map.');caption.className='chart-legend';body.append(caption);const stats=document.createElement('div');stats.className='game-kpis';stats.append(tile(tr('Populasi','Population'),c.population.toLocaleString()),tile(tr('Permintaan','Demand'),demand(s,city).toFixed(2)+'×'));body.append(stats);for(const [name,value] of [[tr('Ekonomi','Economy'),c.economy],[tr('Industri','Industry'),c.industry],[tr('Pariwisata','Tourism'),c.tourism]] as [string,number][]){const p=document.createElement('div');p.className='city-meter';const l=document.createElement('span');l.textContent=`${name} · ${value.toFixed(0)}`;p.append(l,meter(value,100,name));body.append(p);}line(tr('Layanan terjadwal historis','Historical scheduled services'),c.served);for(const v of s.rail.services.filter(v=>v.enabled&&(v.from===city||v.to===city)))body.append(button(`${v.name} · ${v.from} → ${v.to}`,()=>navigate?.(v.contractId!==undefined
  ?`region:contract:${v.contractId}${v.contractWindowId?':'+v.contractWindowId:''}`:`rail:service-${v.id}`)));
 }
 function render(){
  body.replaceChildren();
  if(kind==='region')renderCities();
  else if(tab===2)renderServices();
  else workforceView(s,lang,body,changed,{page:tab===1?'recruit':'list'});
 }
 render();
 return {panel,refresh:()=>{
  for(const node of Array.from(body.querySelectorAll<HTMLElement>('[data-facility-status]'))){
   const item=s.items.find(item=>item.id===Number(node.dataset.facilityStatus));
   if(item)node.textContent=summaryFor(item);
  }
 }};
}
