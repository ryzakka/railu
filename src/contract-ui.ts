import {vehiclePreview} from './asset-ui';
import {recommendedSecondOffer} from './station-grants.ts';
import {dialogueCast} from './dialogue-cast';
import {pagePicker} from './navigation';
import {suggestedContractSlot,recommendedOpeningOffer} from './opening-mission';
import {
 acceptOffer,acceptRenewal,activeContractCount,addContractService,cancelContract,
 contractCapacity,contractEconomics,contractFinanceTotals,declineRenewal,offerEligibility,
 type Contract,type ContractOffer,type ContractWindow,
} from './regional';
import {editSchedule,platformUsage,scheduleConflicts,scheduleLocked,trackFits,type Service} from './railway';
import {contractRouteBoard,trainTimeBoard} from './station-board';
import {scheduledBoardTimes} from './train-board-times';
import type {State} from './state';

type ContractView='catalog'|'active'|'history';
type ContractFilter='all'|'passenger'|'freight'|'special';

export type ContractListPosition={view:ContractView;filter:ContractFilter;scroll:number;focus?:string};
export type ContractTarget={id?:number;window?:string;opening?:boolean;renewal?:boolean;offer?:number;daily?:boolean;active?:boolean};

function el<K extends keyof HTMLElementTagNameMap>(tag:K,text?:string){
 const node=document.createElement(tag);
 if(text!==undefined)node.textContent=text;
 return node;
}

const clock=(n:number)=>`${String(Math.floor(n/60)).padStart(2,'0')}:${String(n%60).padStart(2,'0')}`;
const completeWindow=(c:Contract,w:ContractWindow)=>c.windowServiceIds?.[w.id]!==undefined;
const contractIsOpen=(c:Contract)=>c.status==='setup'||c.status==='active'||c.status===undefined;

export function contractPanel(
 s:State,lang:string,changed:()=>void,close:()=>void,navigate:(route:string)=>void,
 list:ContractListPosition,target:ContractTarget={},
){
 const tr=(id:string,en:string)=>lang==='id'?id:en;
 const money=(n:number)=>n.toLocaleString(lang==='id'?'id-ID':'en-US');
 const days=(w:ContractWindow)=>w.days.length===7?tr('Setiap hari','Every day'):
  w.days.map(d=>(lang==='id'?['Sen','Sel','Rab','Kam','Jum','Sab','Min']:['Mon','Tue','Wed','Thu','Fri','Sat','Sun'])[d]).join(', ');
 const carNames:Record<string,string>={
  box_van:'Gerbong tertutup',container_flat:'Gerbong kontainer',open_hopper:'Gerbong curah',tank_wagon:'Gerbong tangki',
  economy:'Ekonomi',business:'Bisnis',executive:'Eksekutif',commuter:'Komuter',baggage:'Bagasi',
  heritage_wood:'Wisata klasik',sleeper:'Tidur',highspeed_mid:'Cepat',
 };
 const remaining=(minute:number)=>`${Math.max(0,Math.ceil((minute-s.minute)/1440))} ${tr('hari','days')}`;
 const titleFor=(c:Contract)=>c.operatorName??c.destination??c.city??tr('Operator','Operator');
 const category=(c:Contract|ContractOffer)=>c.category==='freight'?tr('Barang','Freight'):tr('Penumpang','Passenger');
 const labelFor=(c:Contract)=>c.renewalOffer?.status==='pending'?tr('Perpanjangan','Renewal'):({
  setup:tr('Perlu jadwal','Needs timetable'),active:tr('Aktif','Active'),completed:tr('Selesai','Completed'),
  expired:tr('Kedaluwarsa','Expired'),cancelled:tr('Dibatalkan','Cancelled'),failed:tr('Gagal','Failed'),
 })[c.status??'active'];

 const panel=el('section');
 panel.className='rail-panel management-skin contract-workspace';
 const head=el('header');
 head.className='rail-head';
 const headerTitle=el('h2',tr('Kontrak','Contracts'));
 const exit=el('button','×');
 exit.onclick=close;
 head.append(headerTitle,exit);
 const body=el('div');
 const status=el('p');
 status.className='contract-feedback';
 status.setAttribute('role','status');
 panel.append(head,body,status);
 let offerId=target.offer??(target.opening&&target.id===undefined?recommendedOpeningOffer(s)?.id:undefined);
 let contractId=target.id;
 let windowId=target.window;
 let activated=false;
 let showingList=false;
 let renewalFocused=!!target.renewal;
 if(contractId!==undefined){
  const c=s.regional.contracts.find(c=>c.id===contractId);
  const view=c&&!contractIsOpen(c)?'history':'active';
  if(list.view!==view)list.scroll=0;
  list.view=view;
  list.focus=`contract-${contractId}`;
 }else if(target.opening||target.daily||target.offer!==undefined||target.active){
  list.view=target.active?'active':'catalog';
  list.filter=target.opening?'all':'passenger';
  list.scroll=0;
  list.focus=offerId===undefined?undefined:`offer-${offerId}`;
 }

 function button(text:string,onClick:()=>void,primary=false){
  const b=el('button',text);
  b.type='button';
  if(primary)b.className='game-primary';
  b.onclick=onClick;
  return b;
 }
 function note(text:string){
  const p=el('p',text);
  p.className='rail-note';
  return p;
 }
 function report(text:string){
  status.textContent=text;
 }
 function rememberList(){
  if(showingList)list.scroll=panel.scrollTop;
 }
 panel.addEventListener('scroll',rememberList);
 function renderAtTop(){
  showingList=false;
  render();
  panel.scrollTop=0;
  body.querySelector<HTMLElement>('h3')?.focus({preventScroll:true});
 }
 function toList(){
  offerId=undefined;
  contractId=undefined;
  windowId=undefined;
  activated=false;
  renewalFocused=false;
  report('');
  render();
  body.querySelector<HTMLElement>(`[data-contract-row="${list.focus??''}"]`)?.focus({preventScroll:true});
 }
 function detailTitle(text:string){
  const h=el('h3',text);
  h.tabIndex=-1;
  body.append(h);
 }
 function back(text=tr('‹ Daftar kontrak','‹ Contract list'),go=toList){
  body.append(button(text,go));
 }
 function row(key:string,title:string,route:string,summary:string,onPick:()=>void){
  const b=button('',()=>{
   rememberList();
   if(showingList)list.focus=key;
   report('');
   onPick();
   renderAtTop();
  });
  b.className='contract-list-row';
  b.dataset.contractRow=key;
  const copy=el('span');
  copy.append(el('strong',title),el('small',route));
  const meta=el('span',summary);
  meta.className='contract-row-meta';
  const arrow=el('span','›');
  arrow.setAttribute('aria-hidden','true');
  b.append(copy,meta,arrow);
  body.append(b);
 }
 function renderList(){
  showingList=true;
  const nav=el('nav');
  nav.className='rail-tabs contract-tabs';
  const tabs:[ContractView,string][]=[['catalog',tr('Penawaran','Offers')],['active',tr('Kontrak saya','My contracts')],['history',tr('Riwayat','History')]];
  pagePicker(nav,tabs,list.view,v=>{
   list.view=v as ContractView;
   list.scroll=0;
   render();
  },lang);
  body.append(nav);
  if(list.view==='catalog'){
   const filters=el('select');
   filters.setAttribute('aria-label',tr('Jenis kontrak','Contract type'));
   const choices:[ContractFilter,string][]=[['all',tr('Semua','All')],['passenger',tr('Penumpang','Passenger')],['freight',tr('Barang','Freight')],['special',tr('Spesial','Special')]];
   for(const [value,label] of choices){
    const option=el('option',label);
    option.value=value;
    filters.append(option);
   }
   filters.value=list.filter;
   filters.onchange=()=>{
    list.filter=filters.value as ContractFilter;
    list.scroll=0;
    render();
   };
   const used=activeContractCount(s.regional),limit=contractCapacity(s.progress.level);
   const slots=el('p',tr(`Slot kontrak ${used}/${limit}`,`Contract slots ${used}/${limit}`));
   slots.className='contract-summary';
   slots.append(filters);
   body.append(slots);
   const recommended=target.opening?recommendedOpeningOffer(s):target.daily?recommendedSecondOffer(s):undefined;
   const offers=s.regional.offers.filter(o=>list.filter==='all'||(list.filter==='special'?!!o.specialEvent:o.category===list.filter))
    .sort((a,b)=>Number(b.id===recommended?.id)-Number(a.id===recommended?.id)||Number(!!b.specialEvent)-Number(!!a.specialEvent)||a.tier-b.tier||b.fee-a.fee);
   for(const o of offers){
    const weekly=o.windows.reduce((sum,w)=>sum+w.days.length,0);
    const frequency=weekly%7===0?tr(`${weekly/7}×/hari`,`${weekly/7}×/day`):tr(`${weekly}×/minggu`,`${weekly}×/week`);
    const summary=o.id===recommended?.id?tr('Disarankan','Recommended'):
     offerEligibility(s,o).length?tr('Periksa syarat','Check requirements'):frequency;
    row(`offer-${o.id}`,o.operatorName,`${o.origin} → ${o.destination} · ${category(o)}`,summary,()=>{offerId=o.id;});
   }
   if(!offers.length)body.append(note(tr('Belum ada penawaran dalam kategori ini.','There are no offers in this category.')));
  }else{
   const contracts=s.regional.contracts.filter(c=>contractIsOpen(c)===(list.view==='active'));
   for(const c of contracts)row(`contract-${c.id}`,titleFor(c),`${c.origin??'—'} → ${c.destination??c.city??'—'} · ${category(c)}`,labelFor(c),()=>{contractId=c.id;});
   if(!contracts.length)body.append(note(list.view==='active'?tr('Belum ada kontrak yang diambil.','You have no contracts yet.'):tr('Riwayat kontrak masih kosong.','Contract history is empty.')));
  }
  const top=list.scroll;
  if(panel.isConnected)panel.scrollTop=top;
  else requestAnimationFrame(()=>{if(showingList)panel.scrollTop=top;});
 }
 function describeFreight(freight:ContractOffer['freight']){
  if(!freight)return;
  const operation=freight.operation==='load'?tr('Muat dari gudang','Load from warehouse'):tr('Bongkar di peron','Unload at platform');
  body.append(note(`${freight.manifest} · ${operation} · ${freight.unitsPerTrip} ${tr('unit per kedatangan','units per arrival')} · ${freight.handlingMinutes} ${tr('menit','min')}`));
  if(freight.operation==='load')body.append(el('small',tr('Stok diambil dari gudang. Kekurangan manifest dikenai penalti.','Stock comes from the warehouse. Manifest shortages incur a penalty.')));
 }
 function renderOffer(o:ContractOffer){
  back();
  detailTitle(tr('Surat dari ','Letter from ')+o.operatorName);
  const letter=el('article');
  letter.className='operator-letter';
  const consist=el('div');
  consist.className='operator-train';
  for(const car of o.cars)consist.append(vehiclePreview(car,o.livery,false));
  consist.append(vehiclePreview('heritage_diesel',o.livery,true));
  const stamp=el('span');stamp.className='operator-seal';
  stamp.textContent=o.operatorName+' · № '+o.id;
  letter.append(stamp,consist,contractRouteBoard(lang,s.name,o.origin,o.destination));
  for(const w of o.windows)letter.append(el('strong',days(w)+' · '+clock(w.startMinute)+'–'+clock(w.endMinute)));
  body.append(letter);
  body.append(el('p',`${category(o)} · ${o.durationDays} ${tr('hari','days')} · +${money(o.fee)} ${tr('per perjalanan','per trip')}`));
  describeFreight(o.freight);
  const reasons=offerEligibility(s,o);
  const reasonText:Record<string,string>={
   expired:tr('Penawaran sudah berakhir','The offer has expired'),
   level:tr('Level stasiun belum cukup','Station level too low'),
   campaign:tr('Selesaikan bab kampanye sebelumnya','Finish the previous campaign chapter'),
   reputation:tr('Reputasi belum memenuhi syarat','Reputation requirement not met'),
   slots:tr('Semua slot kontrak terpakai','All contract slots are occupied'),
   platform:tr('Peron terlalu pendek untuk rangkaian ini','The platform is too short for this train'),
   'freight-platform':tr('Perlu peron campuran atau barang','Requires a mixed or cargo platform'),
   'passenger-platform':tr('Perlu peron penumpang atau campuran','Requires a passenger or mixed platform'),
   'dedicated-cargo-platform':tr('Perlu peron khusus barang','Requires a dedicated cargo platform'),
  };
  if(reasons.length)body.append(note(reasons.map(r=>reasonText[r]??r).join(' · ')));
  const pick=button(tr('Terima & atur jadwal','Accept & schedule'),()=>{
   if(!acceptOffer(s,o.id)){
    report(tr('Penawaran sudah berubah. Periksa kembali syaratnya.','The offer has changed. Check its requirements again.'));
    render();
    return;
   }
   const c=s.regional.contracts.at(-1)!;
   offerId=undefined;
   contractId=c.id;
   windowId=c.windows?.[0]?.id;
   list.view='active';
   list.scroll=0;
   list.focus=`contract-${c.id}`;
   changed();
   renderAtTop();
  },true);
  pick.disabled=reasons.length>0;
  body.append(pick);
  if(!reasons.length)body.append(el('p',tr(
   'Pengaturan memakai satu slot. Layanan mulai setelah semua jadwal tersimpan.',
   'Setup uses one slot. The service starts after all timetables are saved.',
  )));
  const details=el('details');
  details.className='task-detail';
  details.append(el('summary',tr('Syarat dan pendapatan','Terms and income')));
  const estimate=contractEconomics(o);
  details.append(el('p',o.description));
  details.append(el('p',`${tr('Armada mitra','Partner train')}: ${o.cars.map(car=>lang==='id'?carNames[car]??car:car.replaceAll('_',' ')).join(' + ')}`));
  for(const w of o.windows)details.append(el('p',`${w.label} · ${days(w)} · ${clock(w.startMinute)}–${clock(w.endMinute)} · ${tr('Berhenti','Dwell')} ${w.minDwell}–${w.maxDwell} ${tr('mnt','min')}`));
  details.append(el('p',tr(
   `Level ${o.requirements.minLevel} · peron min. ${o.requirements.minPlatformLength} petak · reputasi min. ${o.requirements.minReputation} · berlaku ${remaining(o.expiresAt)}`,
   `Level ${o.requirements.minLevel} · min. platform ${o.requirements.minPlatformLength} tiles · min. reputation ${o.requirements.minReputation} · expires in ${remaining(o.expiresAt)}`,
  )));
  const trust=s.regional.operatorTrust[o.operatorId]??50;
  details.append(el('p',`${tr('Kepercayaan operator','Operator trust')} ${trust}/100`));
  if(o.requirements.platformUsage==='cargo')details.append(el('p',tr('Perlu peron khusus barang.','Requires a dedicated cargo platform.')));
  if(o.specialEvent)details.append(el('p',`${o.specialEvent.title} · +${Math.round((o.specialEvent.bonusMultiplier-1)*100)}% · ${remaining(o.specialEvent.expiresAt)}`));
  if(o.freight){
   const f=o.freight;
   details.append(el('p',tr(
    `Penanganan per unit · imbalan ${money(f.handlingFeePerUnit)} · biaya ${money(f.handlingCostPerUnit)}`,
    `Handling per unit · payment ${money(f.handlingFeePerUnit)} · cost ${money(f.handlingCostPerUnit)}`,
   )));
  }
  const missed=Math.round((o.missedPenaltyRate??.25)*100);
  details.append(el('p',tr(
   `Perkiraan ${estimate.expectedTrips} kedatangan · pendapatan ${money(estimate.gross)} · biaya penanganan ${money(estimate.handlingCost)} · nilai barang ${money(estimate.goodsCost)} · hasil bersih ${money(estimate.net)}`,
   `Estimated ${estimate.expectedTrips} arrivals · income ${money(estimate.gross)} · handling cost ${money(estimate.handlingCost)} · goods cost ${money(estimate.goodsCost)} · net ${money(estimate.net)}`,
  )),el('p',tr(`Tepat waktu +5% · terlambat −10% · penalti ${missed}% untuk perjalanan terlewat.`,
   `On time +5% · delayed −10% · ${missed}% penalty for missed trips.`)));
  body.append(details);
 }
 function renderContract(c:Contract){
  back();
  detailTitle(titleFor(c));
  body.append(contractRouteBoard(lang,s.name,c.origin,c.destination??c.city));
  body.append(el('p',`${labelFor(c)} · +${money(c.fee)} ${tr('per perjalanan','per trip')}`));
  if(activated)body.append(note(tr('Layanan sudah aktif. Jadwal masuk ke papan Kereta.','The service is active and appears on the train timetable.')));
  if(c.status==='setup')body.append(note(tr(`Selesaikan jadwal dalam ${remaining(c.setupDeadlineAt??s.minute)}.`,`Finish setup within ${remaining(c.setupDeadlineAt??s.minute)}.`)));

  const renewal=c.renewalOffer;
  if(renewal?.status==='pending'&&c.status==='active'){
   const offer=el('section');
   offer.className='game-profile contract-renewal';
   offer.tabIndex=-1;
   offer.append(el('h4',tr('Perpanjangan kontrak','Contract renewal')),
    el('p',`+${renewal.durationDays} ${tr('hari','days')} · ${money(renewal.fee)} ${tr('per perjalanan','per trip')} · ${tr('berlaku','expires in')} ${remaining(renewal.expiresAt)}`),
    button(tr('Terima perpanjangan','Accept renewal'),()=>update(acceptRenewal(s,c.id)),true),
    button(tr('Tolak','Decline'),()=>update(declineRenewal(s,c.id))));
   body.append(offer);
   if(renewalFocused){renewalFocused=false;requestAnimationFrame(()=>offer.focus());}
  }
  const windows=c.windows??[];
  if(contractIsOpen(c))for(const w of windows){
   const v=s.rail.services.find(v=>v.id===c.windowServiceIds?.[w.id]);
   row(`window-${w.id}`,w.label,v?`${clock(v.minute)} → ${clock((v.minute+v.dwell)%1440)} · ${tr('Peron','Platform')} ${v.preferred}`:`${clock(w.startMinute)}–${clock(w.endMinute)} · ${days(w)}`,v?tr('Ubah','Edit'):tr('Atur','Set'),()=>{windowId=w.id;});
  }
  if(windows.length===0&&contractIsOpen(c)){
   body.append(button(tr('Lihat jadwal kereta','View train timetable'),()=>navigate('rail:schedule')));
  }
  if(activated&&target.opening)body.append(button(tr('Kembali ke stasiun','Return to station'),close,true));
  describeFreight(c.freight);
  const totals=contractFinanceTotals(c);
  const details=el('details');
  details.className='task-detail';
  details.append(el('summary',tr('Kinerja dan pendapatan','Performance and income')),
   el('p',tr(`Pendapatan ${money(totals.income)} · biaya dan penalti ${money(totals.cost)} · hasil bersih ${money(totals.net)}`,
    `Income ${money(totals.income)} · costs and penalties ${money(totals.cost)} · net ${money(totals.net)}`)));
  if(c.performance)details.append(el('p',tr(`${c.performance.completedTrips} selesai · ${c.performance.onTimeTrips} tepat waktu · ${c.performance.missedTrips} terlewat`,
   `${c.performance.completedTrips} completed · ${c.performance.onTimeTrips} on time · ${c.performance.missedTrips} missed`)));
  if(c.category==='freight'&&c.performance)details.append(el('p',tr(
   `${c.performance.handledCargoUnits??0} unit tertangani · ${c.performance.missedCargoUnits??0} unit gagal ditangani · ${c.performance.missedCargoTrips??0} manifest gagal`,
   `${c.performance.handledCargoUnits??0} units handled · ${c.performance.missedCargoUnits??0} units missed · ${c.performance.missedCargoTrips??0} failed manifests`,
  )));
  if(c.status==='active')details.append(el('p',tr(`Sisa kontrak ${remaining(c.endAt??c.end??s.minute)}`,`Contract ends in ${remaining(c.endAt??c.end??s.minute)}`)));
  if(c.operatorId)details.append(el('p',`${tr('Kepercayaan operator','Operator trust')} ${s.regional.operatorTrust[c.operatorId]??50}/100`));
  body.append(details);
  if(c.status==='setup'||c.status==='active'){
   const cancel=button(c.status==='setup'?tr('Batalkan pengaturan','Cancel setup'):tr('Akhiri kontrak','End contract'),()=>{
    const text=c.status==='setup'?tr('Batalkan kontrak dan kosongkan slotnya?','Cancel the contract and release its slot?'):
     tr('Akhiri kontrak? Penalti berlaku dan kepercayaan operator berkurang.','End the contract? Penalties apply and operator trust falls.');
    if(confirm(text))update(cancelContract(s,c.id));
   });
   details.append(cancel);
  }
 }
 function update(ok:boolean){
  if(ok){changed();render();}
  report(ok?tr('Perubahan tersimpan.','Changes saved.'):tr('Status kontrak sudah berubah.','The contract status has changed.'));
 }
 function renderSchedule(c:Contract,w:ContractWindow){
  const windows=c.windows??[];
  const v=s.rail.services.find(v=>v.id===c.windowServiceIds?.[w.id]);
  const locked=!!v&&scheduleLocked(s,v.id);
  const left=windows.filter(win=>!completeWindow(c,win));
  const finalSetup=c.status==='setup'&&!v&&left.length===1;
  back(tr('‹ Ringkasan kontrak','‹ Contract summary'),()=>{windowId=undefined;report('');renderAtTop();});
  detailTitle(`${titleFor(c)} · ${w.label}`);
  const summary=el('p',`${clock(w.startMinute)}–${clock(w.endMinute)} · ${days(w)}`);
  if(c.status==='setup')summary.append(` · ${tr('Jadwal','Timetable')} ${windows.indexOf(w)+1}/${windows.length}`);
  body.append(summary);
  if(target.opening&&c.status==='setup'){
   const help=note(tr('Beri penumpang waktu untuk beli tiket dan berjalan ke peron. Jam tiba dan lama berhenti bisa kamu ubah.','Allow time to buy tickets and walk to the platform. You can adjust arrival and dwell times.'));
   help.classList.add('contract-guide');
   const portrait=el('img');
   portrait.src=dialogueCast.ratri.url;
   portrait.alt='Ratri';
   help.prepend(portrait);
   body.append(help);
  }
  const form=el('form');
  form.className='schedule-editor contract-schedule';
  const pauseNotice=el('p',tr('Waktu dijeda selama menyunting jadwal.','Time is paused while editing the timetable.'));
  pauseNotice.className='schedule-pause';
  body.append(pauseNotice);
  const at=el('input');
  at.type='time';
  at.min=clock(w.startMinute);
  at.max=clock(w.endMinute);
  const slot=v??suggestedContractSlot(s,c,w);
  at.value=clock(slot.minute);
  const dwell=el('input');
  dwell.type='number';
  dwell.min=String(w.minDwell);
  dwell.max=String(w.maxDwell);
  dwell.value=String(slot.dwell);
  const platform=el('select');
  const cargo=c.category==='freight';
  const draft:Omit<Service,'id'>=v?{...v}:{
   name:`${titleFor(c)} · ${w.label}`,owner:'external',usage:cargo?'cargo':'passenger',cars:c.cars??[],livery:c.livery??'blue_cream',
   from:c.origin??'',to:c.destination??'',direction:c.direction??'east',minute:slot.minute,
   days:[...w.days],dwell:slot.dwell,travel:120,preferred:0,trackPolicy:'fixed',pass:false,fare:0,fee:c.fee,enabled:false,
  };
  const fits=(id:number)=>{
   const lane=s.rail.lanes.find(l=>l.id===id);
   if(!lane||!trackFits(s.rail,draft,id))return false;
   const usage=platformUsage(lane);
   return (cargo?usage!=='passenger':usage!=='cargo')&&(c.requirements?.platformUsage!=='cargo'||usage==='cargo');
  };
  const rails=s.rail.lanes;
  for(const lane of rails){
   const option=el('option',`${tr('Peron','Platform')} ${lane.id} · ${lane.platform} ${tr('petak','tiles')}${fits(lane.id)?'':tr(' · Tidak cocok',' · Incompatible')}`);
   option.value=String(lane.id);
   option.disabled=!fits(lane.id);
   platform.append(option);
  }
  platform.value=String(v?.preferred??rails.find(l=>fits(l.id))?.id??'');
  const timeError=el('small');
  const dwellError=el('small');
  const trackError=el('small');
  for(const [input,error,id] of [[at,timeError,'arrival'],[dwell,dwellError,'dwell'],[platform,trackError,'platform']] as const){
   error.id=`contract-error-${id}`;
   error.className='contract-field-error';
   input.setAttribute('aria-describedby',error.id);
  }
  const fields=el('div');
  fields.className='contract-schedule-fields';
  function field(text:string,input:HTMLElement,error:HTMLElement){
   const label=el('label',text);
   label.append(input,error);
   fields.append(label);
  }
  field(tr('Jam tiba','Arrival time'),at,timeError);
  field(tr('Berhenti (menit)','Dwell (min)'),dwell,dwellError);
  field(tr('Peron','Platform'),platform,trackError);
  form.append(fields);
  const board=trainTimeBoard(lang);
  const save=button(finalSetup?tr('Aktifkan kontrak','Activate contract'):v?tr('Simpan perubahan','Save changes'):tr('Simpan & lanjut','Save and continue'),()=>{},true);
  save.type='submit';
  form.append(board.root,save);
  if(locked)form.prepend(note(tr('Perjalanan masih berjalan atau penumpang sudah membeli tiket. Jadwal bisa diubah setelah layanan selesai.','A trip is running or passengers have tickets. Edit this timetable after service ends.')));
  body.append(form);
  const conflictRail=()=>({...s.rail,services:s.rail.services.map(service=>({
   ...service,enabled:service.enabled||s.regional.contracts.some(contract=>contract.id===service.contractId&&contract.status==='setup'),
  }))});
  if(!v){
   const rail=conflictRail();
   const start=slot.minute;
   const lanes=rails.filter(l=>fits(l.id));
   // Try the suggested slot first, then wrap around within the window.
   for(let offset=0;offset<=w.endMinute-w.startMinute;offset++){
    const minute=w.startMinute+(start-w.startMinute+offset)%(w.endMinute-w.startMinute+1);
    const lane=lanes.find(l=>!scheduleConflicts(rail,{...draft,minute,preferred:l.id,enabled:true}).length);
    if(!lane)continue;
    at.value=clock(minute);
    platform.value=String(lane.id);
    const suggestion=el('small',tr('Saran jadwal','Suggested slot')+' · '+clock(minute)+' · '+tr('Peron ','Platform ')+lane.id);
    suggestion.className='slot-hint';
    form.prepend(suggestion);
    break;
   }
  }
  function validate(){
   const [h,m]=at.value.split(':').map(Number);
   draft.minute=h*60+m;
   draft.dwell=dwell.valueAsNumber;
   draft.preferred=Number(platform.value);
   const timeOk=Number.isInteger(draft.minute)&&draft.minute>=w.startMinute&&draft.minute<=w.endMinute;
   const dwellOk=Number.isInteger(draft.dwell)&&draft.dwell>=w.minDwell&&draft.dwell<=w.maxDwell;
   const platformOk=fits(draft.preferred);
   const rail=conflictRail();
   const conflicts=timeOk&&dwellOk&&platformOk?scheduleConflicts(rail,{...draft,id:v?.id,enabled:true}):[];
   timeError.textContent=timeOk?'':tr(`Pilih waktu ${clock(w.startMinute)}–${clock(w.endMinute)}.`,`Choose a time between ${clock(w.startMinute)} and ${clock(w.endMinute)}.`);
   dwellError.textContent=dwellOk?'':tr(`Isi ${w.minDwell}–${w.maxDwell} menit.`,`Enter ${w.minDwell}–${w.maxDwell} minutes.`);
   trackError.textContent=platformOk?'':tr('Pilih peron yang sesuai dengan jenis dan panjang rangkaian.','Choose a platform that fits this train’s type and length.');
   if(conflicts.length){
    const alternatives=rails.filter(l=>l.id!==draft.preferred&&fits(l.id)&&
     !scheduleConflicts(rail,{...draft,id:v?.id,preferred:l.id,enabled:true}).length);
    const suggestion=alternatives.length?tr(` Coba peron ${alternatives.map(l=>l.id).join(', ')}.`,` Try platform ${alternatives.map(l=>l.id).join(', ')}.`):'';
    trackError.textContent=tr(`Bentrok dengan ${conflicts.map(v=>v.name).join(', ')}.`,`Conflicts with ${conflicts.map(v=>v.name).join(', ')}.`)+suggestion;
   }
   at.setAttribute('aria-invalid',String(!timeOk));
   dwell.setAttribute('aria-invalid',String(!dwellOk));
   platform.setAttribute('aria-invalid',String(!platformOk||conflicts.length>0));
   board.root.hidden=!timeOk||!dwellOk;
   if(timeOk&&dwellOk)board.update(scheduledBoardTimes(draft.minute,draft.dwell,false));
   const valid=timeOk&&dwellOk&&platformOk&&!conflicts.length&&!locked;
   save.disabled=!valid;
   return valid;
  }
  at.disabled=dwell.disabled=platform.disabled=locked;
  form.oninput=validate;
  form.onchange=validate;
  form.onsubmit=e=>{
   e.preventDefault();
   if(!validate())return;
   const ok=v?(scheduleLocked(s,v.id)?false:editSchedule(s,v.id,{minute:draft.minute,dwell:draft.dwell,preferred:draft.preferred})):addContractService(s,c.id,w.id,draft);
   if(!ok){
    report(tr('Jadwal belum tersimpan. Periksa status kontrak dan ketersediaan peron.','Timetable not saved. Check contract status and platform availability.'));
    return;
   }
   changed();
   activated=finalSetup&&c.status==='active';
   windowId=!v&&c.status==='setup'?windows.find(win=>!completeWindow(c,win))?.id:undefined;
   report(tr('Jadwal tersimpan.','Timetable saved.'));
   renderAtTop();
  };
  validate();
 }
 function render(){
  body.replaceChildren();
  const o=s.regional.offers.find(o=>o.id===offerId);
  const c=s.regional.contracts.find(c=>c.id===contractId);
  const w=c?.windows?.find(w=>w.id===windowId);
  panel.classList.toggle('contract-detail',!!o||!!c);
  if(o){showingList=false;renderOffer(o);}
  else if(c){showingList=false;if(w&&contractIsOpen(c))renderSchedule(c,w);else renderContract(c);}
  else renderList();
 }
 render();
 return panel;
}
