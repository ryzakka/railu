import {expansionRisk} from './service-pressure';
import {carePanel} from './care-ui';
import {couplingControls} from './coupling-ui';
import {patterns,visibleTrips} from './through-traffic';
import {trafficPanel} from './traffic-ui';
import {preferences} from './experience';
import {carTiles,maxPlatformLength} from './rail-dimensions';
import {assemblyIssueMessage} from './assembly-feedback.ts';
import type {AssemblyIssue} from './railway.ts';
import {fleetPicker,fleetPictures,formationEditor,paintPicker,trainCard,trainStrip,type VehicleChoice,type VehiclePicture} from './fleet-ui';
import {trainTimeBoard} from './station-board';
import {liveBoardTimes,scheduledBoardTimes} from './train-board-times';
import {fleetReport} from './finance';
import {staffName,effectiveFacility,platformFacility,onShift} from './employees';
import {activateDepot,canStore,cancelAssembly,layoutDepot,extendDepot,unitReady,queueAssembly,queueAssemblyIssue,assemblyJobIssue,sellUnit,saleValue,shuntParking,shuntMinutes,depotTrackLength,depotExtendCost,depotLeadBusy,nextFleetArrival,parkedFleet} from './depot';
import {setPlatformUsage,platformUsage,platformLengthLimit,plannedLane,requiresExtendedPlatform,movement,type PlatformUsage} from './railway';
import {vehicleCatalog,dailyTimetable,nextArrival,type VehicleCategory} from './game-flow';
import {contractCapacity} from './regional.ts';
import {choiceCard,tile,action,stationPostcard} from './presentation-ui';
import {pagePicker} from './navigation';
import {assetIcon,vehiclePreview,portraitCard} from './asset-ui';
import type {State} from './state.ts';
import {holdConnection,allowsPassengers,expediteCheck,addLane,setBypass,setPlatform,shortenPlatform,shiftPlatform,holdLane,laneSignal,buyFleet,buyUnit,ensureDepot,unitOwner,assembleFleet,dismantleFleet,repaintUnit,fleetEditable,locoPrice,addService,editSchedule,scheduleLocked,contractLocked,trackFits,trackOrder,scheduleConflicts,waitingReason,workshopReady,isCargoCar,setFares,classFare,ticketClasses,assign,available,capacity,price,length,cities,carPrice,laneCost,platformTileCost,type Car,type Livery,type LocoModel,type Unit,type Service} from './railway';
export function railwayPanel(s:State,lang:string,onChange:()=>void,initialTab='control',openTask?:(route:string)=>void,world?:{follow?:(id:number)=>void,focusCrossing?:(station?:boolean)=>void,focusDepot:()=>void,route:(id:number,direction:'east'|'west',mode:'entry'|'exit')=>void,staff:(id:number)=>void,crew:(id:number)=>void}){const tr=(a:string,b:string)=>lang==='id'?a:b;const panel=document.createElement('section');panel.className='rail-panel fleet-skin';panel.setAttribute('aria-label',tr('Pengelolaan kereta','Railway management'));const el=<K extends keyof HTMLElementTagNameMap>(tag:K,t?:string)=>{const e=document.createElement(tag);if(t!==undefined)e.textContent=t;return e;};const button=(t:string,fn:()=>void)=>{const b=el('button',t);b.onclick=fn;return b;};const select=(options:[string,string][])=>{const x=el('select');for(const [v,t] of options){const o=el('option',t);o.value=v;x.append(o);}return x;};const field=(p:HTMLElement,t:string,input:HTMLElement)=>{const l=el('label',t);l.append(input);p.append(l);};const input=(v:string,type='text')=>{const x=el('input');x.type=type;x.value=v;return x;};const money=(n:number)=>n.toLocaleString(lang==='id'?'id-ID':'en-US');const time=(n:number)=>`${String(Math.floor(n%1440/60)).padStart(2,'0')}:${String(n%60).padStart(2,'0')}`;
let platformId=initialTab.startsWith("platform-")?Number(initialTab.slice(9)):undefined,tripId=initialTab.startsWith("trip-")?Number(initialTab.slice(5)):undefined;let fleetDetail=initialTab.startsWith('fleet-')?Number(initialTab.slice(6)):undefined;
let invCategory="all";
let refreshCoupling=()=>{};
let refreshTraffic:()=>void=()=>{};
let refreshAssemblyStatus:()=>void=()=>{};
let refreshAssemblyJob:()=>void=()=>{};
let editingSchedule=initialTab.startsWith('service-')?Number(initialTab.slice(8)):undefined;
let tab=platformId?"infra":tripId?"control":fleetDetail?"fleet":editingSchedule?"schedule":initialTab,vehicleCategory:VehicleCategory='heads',vehicleQuery='',vehicleKind='heritage_diesel',paintChoice:Livery='green_gold',scheduleDay:number|undefined,trackFilter:number|undefined,selectedFleet:number|undefined,newSchedule=false;
const goto=(page:string)=>{tab=page;note.textContent='';render();};const scheduleFor=(id:number)=>{selectedFleet=id;editingSchedule=undefined;newSchedule=true;scheduleDay=undefined;trackFilter=undefined;goto('schedule');};const head=el('div');head.className='rail-head';head.append(el('h2',tr('Operasional Rail U','Rail U Operations')),button('×',()=>panel.remove()));const tabs=el('div');tabs.className='rail-tabs';const content=el('div');content.className='game-workspace';const note=el('p');note.className='rail-note';panel.append(head,tabs,note,content);const change=(ok:boolean)=>{note.textContent=ok?tr('Perubahan tersimpan.','Change applied.'):tr('Tidak dapat dilakukan: periksa kapasitas depo, pengiriman, teknisi, jalur atau dana.','Cannot apply: check depot capacity, delivery, technician, track or funds.');if(ok){onChange();render();}};const labels:Record<string,string>={guide:tr('Panduan','Guide'),traffic:tr('Lalu Lintas','Traffic'),control:tr('Operasi','Operations'),infra:tr('Peron','Platforms'),fleet:tr('Armada','Fleet'),depot:tr('Showroom','Showroom'),assemble:tr('Bengkel','Workshop'),inventory:tr('Depo','Depot'),schedule:tr('Jadwal','Timetable')};
function control(){const r=s.rail;for(const t of r.trips.filter(t=>!tripId||t.id===tripId)){const box=el("article");box.className="game-profile";const times=trainTimeBoard(lang);times.update(liveBoardTimes(t,s.minute),t.phase);box.append(el("strong",t.service.name+" · "+phase(t.phase)),times.root,el("p",`${t.service.from} → ${t.service.to} · ${tr("Jalur","Track")} ${plannedLane(r,t.service,t)}`),el("small",`${tr("Kursi","Seats")} ${capacity(t.service.cars)} · ${tr("Barang","Cargo")} ${t.service.cars.filter(isCargoCar).length*120} · ${tr("Masinis","Driver")} ${s.staff?.employees.find(e=>e.id===t.driverId)?staffName(s.staff.employees.find(e=>e.id===t.driverId)!):"—"}`));if(t.phase==='stopped'&&!t.service.pass&&allowsPassengers(t.service)){
 const n=s.passengers.people.filter(p=>p.serviceId===t.service.id&&p.scheduled===t.scheduled&&p.ticket&&p.phase!=='exit'&&p.kind!=='arrival').length;
 box.append(el('p',tr(n+' bertiket belum naik',n+' ticket holders still waiting')));
 if(!t.held)box.append(button(tr('Tunggu 3 menit · risiko terlambat','Wait 3 minutes · delay risk'),()=>change(holdConnection(r,t.id))));
 else box.append(el('strong',tr('Menunggu sambungan','Holding for connections')));
}
if(world)for(const mode of ["entry","exit"] as const)box.append(button(mode==="entry"?tr("Rute masuk","Entry route"):tr("Rute keluar","Exit route"),()=>world.route(plannedLane(r,t.service,t),t.service.direction,mode)));content.append(box);}if(tripId)content.append(button(tr("Semua kereta","All trains"),()=>{tripId=undefined;render();}));const mode=select([['auto',tr('Otomatis','Automatic')],['manual',tr('Manual','Manual')]]);mode.value=r.mode;mode.onchange=()=>{r.mode=mode.value as typeof r.mode;onChange();render();};field(content,tr('Alokasi jalur','Track allocation'),mode);content.append(el('p',`${tr('Selesai','Completed')}: ${r.completed} · ${tr('Terlambat','Delayed')}: ${r.delayed} · ${tr('Batal','Cancelled')}: ${r.missed}`),el('p',`${tr('Pendapatan kontrak','Contract income')}: ${money(r.fees)} · ${tr('Biaya perjalanan','Trip expenses')}: ${money(r.operating)}`));for(const l of r.lanes){const t=visibleTrips(r).find(t=>t.lane===l.id||t.through?.approach===l.id);const row=el('div');row.className='rail-row';const light=el('span',laneSignal(r,l.id)?'●':'●');light.style.color=laneSignal(r,l.id)?'#83d49b':'#f49283';light.setAttribute('aria-label',laneSignal(r,l.id)?tr('Hijau','Green'):tr('Merah','Red'));row.append(light,el('span',`${tr('Jalur','Track')} ${l.id} — ${t?.through?.approach===l.id?tr('Wesel ke jalur ','Turnout to track ')+t.lane:t?.through?patterns[t.through.kind].name[lang==='id'?0:1]+' · '+tr('Melintas','Passing'):t?t.service.name+' · '+phase(t.phase):tr('Kosong','Free')}${l.hold?' · '+tr('Ditutup untuk kedatangan','Arrivals held'):''}`),button(l.hold?tr('Buka kedatangan','Allow arrivals'):tr('Tahan kedatangan','Hold arrivals'),()=>change(holdLane(s,l.id,!l.hold))));content.append(row);}for(const t of r.trips.filter(x=>x.phase==='waiting')){const row=el('div');row.className='rail-row';row.append(el('strong',`${t.service.name} · ${time(t.scheduled)} · ${tr('Menunggu','Waiting')}`));const choices=trackOrder(r,t.service);const choice=select(choices.map(id=>[String(id),`${tr('Jalur','Track')} ${id}${available(s,t,id)?'':' ×'}`]));choice.value=String(choices.find(id=>available(s,t,id))??choices[0]??'');const assignButton=button(tr('Alokasikan','Assign'),()=>change(assign(s,t.id,Number(choice.value))));assignButton.disabled=!choices.length;const reason=waitingReason(s,t);const reasons:Record<typeof reason,[string,string]>={inspection:['Pemeriksaan mesin','Engine check'],driver:['Masinis belum siap','Driver unavailable'],fleet:['Rangkaian masih dalam perjalanan','Train set busy'],platform:['Peron tidak cocok','No compatible platform'],depot:['Akses langsir depo sedang digunakan','Depot access is occupied'],track:['Jalur ditahan atau terisi','Track held or occupied'],manual:['Menunggu alokasi manual','Awaiting manual assignment'],dispatcher:['Pengatur perjalanan belum siap','Dispatcher unavailable'],ready:['Siap dialokasikan','Ready for assignment']};assignButton.disabled=!choices.some(id=>available(s,t,id))||['driver','fleet','depot','inspection'].includes(reason);
 if(reason==='inspection'&&t.inspection){
  const left=t.inspection.until-r.lastTick;
  row.append(el('strong',tr('Mesin aus · ','Worn engine · ')+left+' min'));
  if(left>4&&!t.inspection.expedited){
   const ready=workshopReady(s);
   const send=button(tr('Kirim teknisi · 4 min · 45 ◉','Dispatch mechanic · 4 min · 45 ◉'),()=>change(expediteCheck(s,t.id)));
   send.disabled=!ready||s.money<45;
   row.append(send);
   if(!ready&&openTask)row.append(button(tr('Siapkan teknisi','Manage mechanics'),()=>openTask('staff:0')));
  }
 }
 row.append(el('small',tr(...reasons[reason])),choice,assignButton);if(t.service.trackPolicy==='fixed')row.append(el('small',tr('Jalur tetap','Fixed track')+' '+t.service.preferred));content.append(row);}
 if(preferences.graphics==='refined'&&!r.history.length){
  const next=nextArrival(r.services,r.lastTick);
  if(r.trips.length){
   content.append(el('p',tr('Riwayat akan muncul setelah perjalanan selesai.','History appears after a trip ends.')));
  }else{
   const day=next?Math.floor(next.at/1440)+1:0;
   content.append(stationPostcard('passengers',
    next?tr('Kereta berikutnya','Next train'):tr('Belum ada kereta aktif','No active trains'),
    next?next.service.name+' · '+tr('Hari ','Day ')+day+' · '+time(next.at):
     tr('Atur jadwal kereta. Setelah kereta berangkat, pantau riwayat perjalanan di sini.',
        'Set a timetable. Once trains depart, check their trip history here.'),
    [tr('Lihat jadwal kereta','View timetable'),()=>{tripId=undefined;goto('schedule');panel.scrollTop=0;}]));
  }
 }else content.append(el('h3',tr('Riwayat perjalanan','Trip history')));
 for(const h of r.history.slice(0,8))content.append(el('p',`${time(h.at)} · ${h.name} · ${h.delay?`+${h.delay} min`:tr('Tepat waktu','On time')}`));}
function phase(p:string){return ({waiting:tr('Menunggu','Waiting'),entering:tr('Masuk','Arriving'),stopped:tr('Berhenti','Stopped'),leaving:tr('Keluar','Departing')} as Record<string,string>)[p]||p;}
function infra(){
 const r=s.rail;
 content.append(el('p',tr('Setiap peron punya jalur lurus sendiri. Tetapkan jalur yang berbeda agar kereta bisa tiba bersamaan.','Each platform has its own straight track. Assign different tracks for simultaneous arrivals.')));
 content.append(el('small',tr(`Rangkaian 1 lokomotif + 5 gerbong perlu peron tengah sepanjang ${maxPlatformLength} petak.`,`A locomotive with 5 cars needs a centered ${maxPlatformLength}-tile platform.`)));
 for(const l of s.rail.lanes.filter(l=>!platformId||l.id===platformId)){const box=el('div');box.className='rail-row';box.append(el('strong',`${tr('Jalur','Track')} ${l.id} · ${l.platform} ${tr('petak','tiles')}`));
 if(openTask)box.append(button(tr('Bel peron','Platform bells'),()=>openTask('bells:'+l.id)));
 if(l.id>1&&!l.platform){
 box.append(button(l.bypass?tr('Jadikan jalur umum','Restore shared track'):tr('Khusus kereta langsung','Reserve for through trains'),()=>change(setBypass(r,l.id,!l.bypass))));
 if(l.bypass){box.append(el('small',tr('Khusus lintas · tanpa peron','Through only · no platform')));content.append(box);continue;}
 }const n=select(Array.from({length:(platformLengthLimit(l.offset)-l.platform)/4+1},(_,i)=>{const v=l.platform+i*4;return [String(v),`${v} · ${money((v-l.platform)*platformTileCost)}`];}));const usage=select([['passenger',tr('Penumpang','Passenger')],['mixed',tr('Campuran','Mixed')],['cargo',tr('Barang','Cargo')]]);usage.value=platformUsage(l);field(box,tr('Fungsi peron','Platform use'),usage);box.append(button(tr('Simpan fungsi','Save use'),()=>change(setPlatformUsage(s,l.id,usage.value as PlatformUsage))));const assigned=s.staff?.employees.filter(e=>e.role==='platform'&&effectiveFacility(e)===platformFacility(l.id))??[];box.append(el('p',assigned.length?assigned.map(e=>`${staffName(e)} · ${onShift(e,r.lastTick)&&!e.resting?tr('Bertugas','On duty'):tr('Di luar tugas','Off duty')}`).join(' · '):tr('Belum ada petugas peron','No assigned platform staff')));box.append(el('small',`${tr('Bongkar muat','Unloading')}: ${l.freight?30:15} ${tr('unit per perjalanan','units per trip')}`));const next=nextArrival(r.services.filter(v=>trackOrder(r,v).includes(l.id)),r.lastTick);if(next)box.append(button(`${time(next.at)} · ${next.service.name}`,()=>serviceRoute(next.service)));
else box.append(el('p',tr('Tidak ada jadwal cocok','No matching service')));
box.append(button(tr('Lihat jadwal peron','View platform timetable'),()=>{selectedFleet=undefined;editingSchedule=undefined;newSchedule=false;trackFilter=l.id;goto('schedule');}));if(world){box.append(button(tr('Staff peron','Platform staff'),()=>world.staff(-100-l.id)),button(tr('Lihat rute masuk','View entry route'),()=>world.route(l.id,next?.service.direction??'east','entry')));}box.append(n,button(tr('Perpanjang peron','Extend platform'),()=>change(setPlatform(s,l.id,Number(n.value)))));if(l.id>1&&l.platform>0){const offset=select([-4,-2,0,2,4].filter(x=>l.platform<=platformLengthLimit(x)).map(x=>[String(x),x===0?tr('Tengah','Center'):`${x>0?'+':''}${x} ${tr('petak','tiles')}`]));offset.value=String(l.offset??0);field(box,tr('Posisi peron','Platform position'),offset);box.append(button(tr('Geser peron','Shift platform'),()=>change(shiftPlatform(s,l.id,Number(offset.value)))));const short=select(Array.from({length:l.platform/4},(_,i)=>[String(i*4),`${i*4} ${tr('petak','tiles')}`]));short.value=String(l.platform-4);box.append(short,button(tr('Pendekkan (tanpa pengembalian)','Shorten (no refund)'),()=>{if(confirm(tr('Pendekkan peron tanpa pengembalian uang?','Shorten platform without refund?')))change(shortenPlatform(s,l.id,Number(short.value)));}));}content.append(box);}if(platformId)content.append(button(tr("Semua peron","All platforms"),()=>{platformId=undefined;render();}));content.append(button(`${tr('Tambah jalur utama','Add main track')} · ${money(laneCost)}`,()=>change(addLane(s))));}
const vehicleName=(key:string)=>key.replaceAll('_',' ').replace(/\b\w/g,c=>c.toUpperCase());
const unitPicture=(unit:Unit):VehiclePicture=>({
 model:unit.kind==='loco'?unit.model:unit.car,livery:unit.livery,locomotive:unit.kind==='loco',
});
function fleet(){
 const r=s.rail;
 const f=r.fleet.find(f=>f.id===fleetDetail);
 const currentStatus=(id:number)=>{
  const train=r.fleet.find(f=>f.id===id)!;
  const active=r.trips.find(t=>t.service.fleetId===id&&t.phase!=='waiting');
  if(active)return active.shuntFrom!==undefined&&r.lastTick<active.since?tr('Langsir keluar','Shunting out'):phase(active.phase);
  const transfer=r.depot?.transfer;
  if(transfer?.fleetId===id)return tr('Langsir ','Shunt ')+`P${transfer.from} → P${transfer.to} · ${transfer.end-r.lastTick} min`;
  if(r.away[id])return tr('Dalam perjalanan','Away');
  if(r.depot?.staged?.[id])return tr('Siaga di luar peta','Staged off-map');
  if(r.depot?.job?.fleetId===id)return r.depot.job.coupling?tr('Langsir gerbong','Shunting cars'):tr('Di bengkel','In workshop');
  if(train.unitIds?.some(id=>!unitReady(r,id)))return tr('Dalam pengiriman','In delivery');
  if(r.depot?.returning[id]!==undefined)return tr('Menuju parkir','Returning to parking');
  return tr('Parkir','Parked');
 };
 if(!f){
  content.append(el('h3',tr('Rangkaian milikmu','Your train sets')));
  if(r.depot){
   const map=el('details');map.className='yard-chart';map.open=r.fleet.length>0;
   map.append(el('summary',tr('Denah parkir depo','Depot parking map')));
   const {berths}=layoutDepot(r);
   for(let n=1;n<=r.depot.parking;n++){
    const slot=berths.find(b=>b.fleetId!==undefined&&b.track===n);
    const fleet=r.fleet.find(f=>f.id===slot?.fleetId);
    const line=button('P'+n+'  ·  '+(fleet?fleet.name+'  ·  '+currentStatus(fleet.id):tr('Kosong','Free')),()=>{
     if(fleet){fleetDetail=fleet.id;render();panel.scrollTop=0;}
     else world?.focusDepot();
    });
    if(fleet&&parkedFleet(r,fleet.id))line.append(trainStrip(fleetPictures(fleet)));
    line.disabled=!fleet&&!world;
    map.append(line);
   }
   content.append(map);
  }
  for(const train of r.fleet){
   const item=trainCard(train.name,`${currentStatus(train.id)} · ${capacity(train.cars)} ${tr('kursi','seats')}`,
    fleetPictures(train),()=>{fleetDetail=train.id;render();panel.scrollTop=0;});
   item.classList.add('train-card-full');
   content.append(item);
  }
  if(!r.fleet.length)content.append(el('p',tr('Belum ada rangkaian pribadi. Rakit di bengkel atau beli paket siap pakai.','No owned trains yet. Assemble one or buy a complete set.')));
  purchaseOptions();
  return;
 }
 content.append(button(tr('‹ Daftar rangkaian','‹ Train set list'),()=>{fleetDetail=undefined;render();}));
 const card=el('article');
 card.className='game-profile';
 const top=el('div');
 top.className='game-profile-head';
 top.append(el('h3',f.name),el('small',currentStatus(f.id)));
 const metrics=el('div');
 metrics.className='game-kpis';
 metrics.append(tile(tr('Kursi','Seats'),String(capacity(f.cars))),tile(tr('Panjang','Length'),`${length(f.cars)} ${tr('petak','tiles')}`));
 const owned=r.services.filter(v=>v.owner==='owned'&&v.fleetId===f.id);
 const links=el('div');
 links.className='fleet-actions';
 links.append(button(tr('Buat jadwal','Create service'),()=>scheduleFor(f.id)),
  button(tr('Ubah komposisi','Edit consist'),()=>{selectedFleet=f.id;goto('assemble');}));
 if(world)links.append(button(tr('Kelola masinis','Manage drivers'),()=>world.crew(f.id)));
 if(owned.length)links.append(button(tr('Lihat jadwal','View services'),()=>{
  selectedFleet=f.id;editingSchedule=undefined;newSchedule=false;trackFilter=undefined;scheduleDay=undefined;goto('schedule');
 }));
 card.append(top,trainStrip(fleetPictures(f),f.name),metrics,links);
 if(r.depot){
  const controls=couplingControls(s,f,lang,change,world?.focusDepot);
  card.append(controls.root);
  const care=carePanel(s,f,lang,change,world?.focusDepot);
  card.append(care.root);
  refreshCoupling=()=>{controls.update();care.update();};
  const depot=r.depot;
  const berths=layoutDepot(r).berths;
  const berth=berths.find(b=>b.fleetId===f.id);
  const parking=el('details');
  parking.className='task-detail';
  parking.append(el('summary',`${tr('Parkir','Parking')} · ${berth?`P${berth.track}`:tr('Otomatis','Automatic')}`));
  const places=el('div');
  places.className='game-segments';
  places.setAttribute('role','group');
  places.setAttribute('aria-label',tr('Jalur parkir','Parking track'));
  let desired=depot.preferred[f.id]??0;
  for(let i=0;i<=depot.parking;i++){
   const pick=button(i===0?tr('Otomatis','Automatic'):`P${i}`,()=>{
    desired=i;
    places.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b===pick)));
   });
   pick.setAttribute('aria-pressed',String(i===desired));
   pick.disabled=!!i&&berths.some(b=>b.fleetId!==undefined&&b.fleetId!==f.id&&b.track===i);
   places.append(pick);
  }
  const save=button(tr('Terapkan pilihan','Apply choice'),()=>{
   if(r.depot?.transfer)return;
   const ok=shuntParking(r,f.id,desired);
   change(ok);
   if(!ok)note.textContent=tr('Periksa jalur kosong, akses depo dan keberangkatan dalam 42 menit ke depan.',
    'Check the free siding, depot access and departures in the next 42 minutes.');
   if(ok&&r.depot?.transfer)world?.focusDepot();
  });
  save.disabled=!fleetEditable(r,f.id)||!!depot.job||!!depot.transfer;
  if(depot.transfer?.fleetId===f.id)parking.open=true;
  parking.append(places,el('p',tr(`Pilih jalur kosong untuk melangsir selama ${shuntMinutes} menit. Otomatis mempertahankan posisi saat ini.`,
    `Choose a free siding for a ${shuntMinutes}-minute shunt. Auto keeps the current position.`)),save);
  if(depot.transfer&&world)parking.append(button(tr('Lihat langsiran','View shunt'),world.focusDepot));
  card.append(parking);
 }
 const fin=fleetReport(r,f.id,r.lastTick);
 const finance=el('details');
 finance.className='task-detail';
 finance.append(el('summary',tr('Keuangan 7 hari','7-day finances')),
  el('p',`${tr('Pendapatan','Revenue')} ${money(fin.income)} · ${tr('Biaya perjalanan','Trip costs')} ${money(fin.cost)}`),
  el('p',`${tr('Penumpang naik','Boarded')} ${fin.boarded} · ${tr('Perjalanan','Trips')} ${fin.completed}`),
  el('p',`${tr('Kontribusi setelah estimasi pajak','Contribution after estimated tax')} ${money(fin.net)}`),
  el('small',tr('Gaji masinis dan biaya bersama dihitung di laporan stasiun.','Driver wages and shared costs are in the station report.')));
 card.append(finance,el('small',owned.length?`${owned.filter(v=>v.enabled).length}/${owned.length} ${tr('jadwal aktif','active services')}`:
  tr('Belum punya jadwal','No scheduled services')));
 content.append(card);
}

function purchaseOptions(){
 const section=el('details');
 section.className='task-detail';
 section.open=!s.rail.fleet.length;
 section.append(el('summary',tr('Beli rangkaian siap pakai','Buy a complete train')));
 const name=input(`Rail U ${String(s.rail.fleet.length+1).padStart(2,'0')}`);
 field(section,tr('Nama rangkaian','Consist name'),name);
 name.maxLength=40;
 const templates=el('div');
 templates.className='train-picker';
 templates.setAttribute('role','group');
 templates.setAttribute('aria-label',tr('Paket rangkaian','Train packages'));
 const editor=el('div');
 const total=el('p');
 const buy=button(tr('Beli rangkaian','Buy train set'),()=>purchaseConsist(name.value,cars,livery));
 buy.className='game-primary';
 section.append(templates,editor,total,buy);
 content.append(section);

 let livery:Livery='green_gold';
 let cars:Car[]=['economy','economy'];
 const presets:{title:string;cars:Car[]}[]=[
  {title:tr('Paket Lokal','Local set'),cars:['economy','economy']},
  {title:tr('Paket Barang','Freight set'),cars:['freight','freight']},
 ];
 function totals(){
  total.textContent=`◉ ${money(price(cars))} · ${capacity(cars)} ${tr('kursi','seats')} · ${length(cars)} ${tr('petak','tiles')}`;
  buy.disabled=!name.value.trim()||!cars.length||s.money<price(cars);
  for(const [i,b] of Array.from(templates.querySelectorAll('button')).entries()){
   b.setAttribute('aria-pressed',String(presets[i].cars.join(',')===cars.join(',')));
  }
 }
 function draw(){
  templates.replaceChildren();
  for(const preset of presets){
   templates.append(trainCard(preset.title,`◉ ${money(price(preset.cars))}`,fleetPictures({livery,cars:preset.cars}),()=>{
    cars=[...preset.cars];
    draw();
   },false));
  }
  const engine:VehicleChoice<Car|'heritage_diesel'>={
   value:'heritage_diesel',title:vehicleName('heritage_diesel'),picture:{model:'heritage_diesel',livery,locomotive:true},
  };
  const choices:VehicleChoice<Car|'heritage_diesel'>[]=(Object.keys(carPrice) as Car[]).map(model=>({
   value:model,title:vehicleName(model),detail:`◉ ${money(carPrice[model])}`,picture:{model,livery,locomotive:false},
  }));
  editor.replaceChildren(paintPicker(lang,engine.picture,livery,paint=>{livery=paint;draw();}),
   formationEditor({
    lang,locomotive:engine,cars:cars.map(car=>choices.find(choice=>choice.value===car)!),
    locomotives:[],availableCars:choices,unique:false,
    onChange:(_,picks)=>{cars=picks.map(car=>car.picture.model as Car);totals();},
   }));
  totals();
 }
 name.oninput=totals;
 draw();
}

function workshop(units:Unit[]){
 const r=s.rail;
 const f=r.fleet.find(f=>f.id===selectedFleet);
 const heading=el('h3',f?.name??tr('Rangkaian baru','New consist'));
 content.append(heading);
 if(r.fleet.length){
  const targets=el('details');
  targets.className='task-detail';
  const choose=(id:number|undefined)=>{selectedFleet=id;render();panel.scrollTop=0;};
  targets.append(el('summary',tr('Pilih rangkaian untuk dirakit','Choose a consist to assemble')),
   fleetPicker(lang,tr('Rangkaian bengkel','Workshop train sets'),r.fleet,f?.id,choose,
    {label:tr('+ Rangkaian baru','+ New consist'),choose:()=>choose(undefined)}));
  content.append(targets);
 }
 const name=input(f?.name??`Rail U ${String(r.fleet.length+1).padStart(2,'0')}`);
 name.maxLength=40;
 field(content,tr('Nama','Name'),name);
 const available=units.filter(u=>{
  const owner=unitOwner(r,u.id);
  return !owner||owner.id===f?.id;
 });
 const choice=(u:Unit):VehicleChoice<number>=>({
  value:u.id,title:vehicleName(u.kind==='loco'?u.model:u.car),detail:unitReady(r,u.id)?`#${u.id}`:tr(`#${u.id} · Belum siap`,`#${u.id} · Not ready`),picture:unitPicture(u),
 });
 const current=f?.unitIds?.flatMap(id=>{
  const u=units.find(u=>u.id===id);
  return u?[choice(u)]:[];
 })??[];
 let engine:VehicleChoice<number>|undefined;
 let cars:readonly VehicleChoice<number>[]=[];
 const metrics=el('div');
 metrics.className='game-kpis';
 const warning=el('p');
 warning.className='formation-note';
 warning.setAttribute('role','status');
 const apply=button(f?tr('Simpan komposisi','Save composition'):tr('Rakit rangkaian','Assemble consist'),()=>{
  const issue=ready();
  if(issue)return;
  if(!queueAssembly(s,name.value,selection(),f?.id)){ready();return;}
  onChange();
  if(r.depot){
   render();
   note.textContent=tr('Perakitan dijadwalkan. Buka Rangkaian setelah selesai.','Assembly queued. Open Train sets when complete.');
  }else if(f){
   fleetDetail=f.id;
   goto('fleet');
  }else scheduleFor(r.fleet.at(-1)!.id);
 });
 apply.className='game-primary';
 const selection=()=>engine?[engine.value,...cars.map(car=>car.value)]:[];
 const ready=():AssemblyIssue|undefined=>{
  const issue=queueAssemblyIssue(s,name.value,selection(),f?.id);
  let message=issue?assemblyIssueMessage(issue,lang):'';
  if(issue?.code==='locomotive'||issue?.code==='cars'){
   const kind=issue.code==='locomotive'?'loco':'car';
   if(!available.some(u=>u.kind===kind)){
    message=kind==='loco'?tr('Belum ada lokomotif bebas. Beli lokomotif atau lepaskan unitnya dari rangkaian lain.','No unassigned locomotives. Buy one or release it from another consist.')
     :tr('Belum ada gerbong bebas. Beli gerbong atau lepaskan unitnya dari rangkaian lain.','No unassigned cars. Buy one or release it from another consist.');
   }
  }
  if(warning.textContent!==message)warning.textContent=message;
  warning.hidden=!message;
  apply.disabled=!!issue;
  return issue;
 };
 refreshAssemblyStatus=ready;
 const formation=formationEditor({
  lang,locomotive:current.find(u=>u.picture.locomotive),cars:current.filter(u=>!u.picture.locomotive),unique:true,
  locomotives:available.filter(u=>u.kind==='loco').map(choice),
  availableCars:available.filter(u=>u.kind==='car').map(choice),
  onChange:(l,parts)=>{
   engine=l;cars=parts;
   const types=parts.map(p=>p.picture.model as Car);
   metrics.replaceChildren(tile(tr('Kursi','Seats'),String(capacity(types))),tile(tr('Panjang','Length'),`${engine?length(types):carTiles*types.length} ${tr('petak','tiles')}`));
   ready();
  },
 });
 name.oninput=ready;
 content.append(formation,metrics,warning,apply);
 if(openTask&&!workshopReady(s))content.append(button(tr('Kelola teknisi bengkel','Manage workshop staff'),()=>openTask('staff:0')));
 if(f){
  const dismantle=button(tr('Lepas rangkaian ke depo','Release consist to depot'),()=>{
   if(confirm(tr('Lepaskan unit rangkaian dan pindahkan ke depo?','Release the train’s units to the depot?'))){
    if(dismantleFleet(s,f.id)){selectedFleet=undefined;change(true);}
    else change(false);
   }
  });
  dismantle.disabled=!fleetEditable(r,f.id)||r.services.some(v=>v.fleetId===f.id)||!workshopReady(s);
  content.append(dismantle);
 }
}
function purchaseConsist(name:string,cars:Car[],livery:Livery){if(!confirm(tr('Beli rangkaian ini seharga '+money(price(cars))+'?','Buy this train set for '+money(price(cars))+'?')))return;if(!buyFleet(s,name,cars,livery)){change(false);return;}onChange();scheduleFor(s.rail.fleet.at(-1)!.id);note.textContent=tr('Rangkaian dibeli. Buat jadwal pertamanya.','Train purchased. Create its first service.');}
function guide(){const contracts=s.regional.contracts.filter(c=>c.status==='setup'||c.status==='active');const setup=contracts.filter(c=>c.status==='setup');const active=contracts.filter(c=>c.status==='active');const box=el('div');box.className='fleet-journey';box.append(el('h3',tr('Mulai dari kerja sama operator','Start with an operator partnership')),el('p',tr('Stasiun baru belum memiliki jadwal maupun armada pribadi. Operator mitra menyediakan kereta dan awak; kamu menyiapkan jalur, peron, dan timetable.','A new station has no timetable or owned fleet. Partner operators provide trains and crews; you prepare tracks, platforms and the timetable.')));const steps:[string,string,string,()=>void][]=[
 [tr('1. Pilih penawaran kontrak','1. Choose a contract offer'),tr('Bandingkan rute, operator, rangkaian, frekuensi, jendela waktu dan masa kontrak. Slot awal hanya dua.','Compare routes, operators, train sets, frequency, time windows and contract terms. You start with two slots.'),`${active.length+setup.length}/${contractCapacity(s.progress.level)} ${tr('slot digunakan','slots used')}`,()=>openTask?.('region:1')],
 [tr('2. Susun timetable','2. Set the timetable'),tr('Kontrak yang diterima menunggu pengaturan. Tentukan jam kedatangan, jalur, dan lama berhenti untuk setiap jendela layanan.','Accepted contracts wait for setup. Set arrival time, track and dwell duration for every service window.'),`${setup.length} ${tr('kontrak menunggu jadwal','contracts awaiting timetable')}`,()=>openTask?.('region:1')],
 [tr('3. Jalankan layanan','3. Operate the service'),tr('Kereta mitra datang dari kota asal, melayani penumpang di stasiun, lalu melanjutkan perjalanan ke kota tujuan.','Partner trains arrive from their origin, serve passengers at your station, then continue to their destination.'),`${active.length} ${tr('kontrak aktif','active contracts')}`,()=>goto('control')],
 [tr('4. Kembangkan armada sendiri','4. Grow into your own operator'),tr('Setelah stasiun mapan, beli lokomotif dan gerbong, rakit di bengkel, lalu buat jadwal layanan milikmu sendiri.','Once the station is established, buy locomotives and cars, assemble them in the workshop, then schedule your own services.'),`${s.rail.fleet.length} ${tr('rangkaian pribadi','owned train sets')}`,()=>goto('depot')]
 ];for(const [title,desc,status,fn] of steps){const card=el('article');card.className='game-profile';card.append(el('strong',title),el('p',desc),button(status+' →',fn));box.append(card);}content.append(box);if(!s.rail.services.length&&!contracts.length&&openTask){const primary=button(tr('Buka katalog kontrak','Open contract catalog'),()=>openTask('region:1'));primary.className='game-primary';content.prepend(primary);}else if(setup.length){const primary=button(tr('Lanjutkan pengaturan jadwal','Continue timetable setup'),()=>goto('schedule'));primary.className='game-primary';content.prepend(primary);}}
function depot(){const r=s.rail,units=ensureDepot(r);let workshopStatus:HTMLDetailsElement|undefined;if(tab!=="depot"&&r.depot){const d=r.depot;const summary=el("article");summary.className="game-profile";summary.append(el("strong",tr("Kompleks depo","Depot complex")),el("p",`${tr("Penyimpanan","Storage")} ${layoutDepot(r).berths.filter(b=>b.fleetId===undefined).reduce((n,b)=>n+b.length,0)}/${d.storage*depotTrackLength} · ${tr("Parkir","Parking")} ${r.fleet.length}/${d.parking}`));if(world)summary.append(button(tr("Lihat depo di peta","View depot on map"),world.focusDepot));if(d.job){
 const progress=el('p');
 progress.setAttribute('role','status');
 const cancel=button(tr('Batalkan pekerjaan bengkel','Cancel workshop job'),()=>{if(confirm(tr('Batalkan perakitan? Unit tetap dimiliki.','Cancel assembly? Units remain owned.')))change(cancelAssembly(r));});
 refreshAssemblyJob=()=>{
  const job=d.job;
  const issue=assemblyJobIssue(s);
  cancel.disabled=!job;
  const state=issue?assemblyIssueMessage(issue,lang):
   job?.remaining===0&&depotLeadBusy(r,r.lastTick)?tr('Menunggu akses langsir','Waiting for yard access'):
    job?.care?tr('Perawatan','Maintenance')+' #'+job.care.unit:
    job?.coupling?tr('Langsir gerbong','Shunting cars')+' #'+job.coupling.unit:
    tr('Sedang dirakit','Assembly in progress');
  const text=job?`${job.name} · ${job.remaining}/${job.total} min · ${state}`
   :tr('Perakitan selesai. Lihat hasilnya di Rangkaian.','Assembly complete. View the result in Train sets.');
  if(progress.textContent!==text)progress.textContent=text;
 };
 refreshAssemblyJob();
 summary.append(progress,cancel);
}if(tab==="inventory"){for(const k of ["storage","parking"] as const)summary.append(button(`${k==="storage"?tr("Tambah jalur simpan","Add storage track"):tr("Tambah jalur parkir","Add parking track")} · ${depotExtendCost}`,()=>change(extendDepot(s,k))));}summary.append(button(tr("Perbarui status","Refresh status"),render));if(tab==='assemble'){const details=el('details');details.className='task-detail';const heading=el('summary',tr('Status bengkel & kapasitas','Workshop status & capacity'));details.append(heading,summary);if(d.job){details.open=true;content.append(details);}else workshopStatus=details;}else content.append(summary);}const unitName=(u:Unit)=>`#${u.id} · ${u.kind==='loco'?u.model:u.car} · ${u.livery}`;if(tab==='depot'){const showcase=el('div');showcase.className='game-showroom';const display=el('div');display.className='rolling-preview';const info=el('div');info.className='game-profile-head';const colors=el('div');colors.className='game-segments';const buy=button('',()=>{if(confirm(tr('Beli kendaraan ini?','Buy this vehicle?')))change(buyUnit(s,vehicleKind as LocoModel|Car,paintChoice));});buy.className='game-primary';const filter=el('div');filter.className='game-segments';const cats:[VehicleCategory,string][]=[['all',tr('Semua','All')],['heads',tr('Kepala','Heads')],['passenger',tr('Penumpang','Passenger')],['cargo',tr('Barang','Freight')],['utility',tr('Lainnya','Other')]];const search=input(vehicleQuery);search.type='search';search.placeholder=tr('Cari kendaraan…','Search vehicles…');search.setAttribute('aria-label',search.placeholder);const gallery=el('div');gallery.className='vehicle-gallery';function roomFor(v:{key:string,category:VehicleCategory}){const u:Unit=v.category==='heads'?{id:r.nextId,livery:paintChoice,kind:'loco',model:v.key as LocoModel}:{id:r.nextId,livery:paintChoice,kind:'car',car:v.key as Car};return canStore(r,[u]);}function updateSelection(){const v=vehicleCatalog('all').find(x=>x.key===vehicleKind)!;display.replaceChildren(vehiclePreview(v.key,paintChoice,v.category==='heads'));info.replaceChildren(el('strong',vehicleName(v.key)),el('small',v.seats?`${v.seats} ${tr('kursi','seats')}`:cats.find(c=>c[0]===v.category)![1]));buy.textContent=`${tr('Beli ke depo','Buy to depot')} · ◉ ${money(v.price)}`;buy.disabled=s.money<v.price||units.length>=240||!roomFor(v);if(!roomFor(v))info.append(el("small",tr("Ruang depo penuh atau bengkel sedang aktif. Periksa Depo.","Storage full or workshop busy. Check Depot.")));colors.replaceChildren(paintPicker(lang,{model:v.key as Car|LocoModel,livery:paintChoice,locomotive:v.category==='heads'},paintChoice,paint=>{paintChoice=paint;updateSelection();drawGallery();colors.querySelector<HTMLButtonElement>(`[data-livery="${paint}"]`)?.focus({preventScroll:true});}));}function drawGallery(){gallery.replaceChildren();const matches=vehicleCatalog(vehicleCategory,vehicleQuery);if(matches.length&&!matches.some(v=>v.key===vehicleKind)){vehicleKind=matches[0].key;updateSelection();}if(!matches.length){buy.disabled=true;}else{const selected=matches.find(v=>v.key===vehicleKind)!;buy.disabled=s.money<selected.price||units.length>=240||!roomFor(selected);}if(!matches.length)gallery.append(el('p',tr('Tidak ada kendaraan yang cocok.','No matching vehicles.')));for(const v of matches){const img=vehiclePreview(v.key,paintChoice,v.category==='heads');img.loading='lazy';gallery.append(choiceCard(vehicleName(v.key),'◉ '+money(v.price),img,v.key===vehicleKind,()=>{vehicleKind=v.key;updateSelection();drawGallery();}));}for(const b of Array.from(filter.querySelectorAll('button')))b.setAttribute('aria-pressed',String(b.dataset.category===vehicleCategory));}for(const [k,name] of cats){const b=button(name,()=>{vehicleCategory=k;drawGallery();});b.dataset.category=k;filter.append(b);}search.oninput=()=>{vehicleQuery=search.value;drawGallery();};showcase.append(display,info,colors,buy,button(tr("Buka depo & kapasitas","Open depot & capacity"),()=>goto("inventory")));content.append(showcase,filter,search,gallery);const free=units.filter(u=>unitReady(r,u.id)&&!unitOwner(r,u.id));if(free.some(u=>u.kind==='loco')&&free.some(u=>u.kind==='car')){const b=button(tr('Kendaraan siap dirakit →','Vehicles ready to assemble →'),()=>{selectedFleet=undefined;goto('assemble');});b.className='game-primary';content.prepend(b);}else content.prepend(el('small',tr('Beli minimal satu kepala dan satu gerbong untuk merakit rangkaian.','Buy at least one head and one car to assemble a train.')));updateSelection();drawGallery();}else if(tab==='assemble'){workshop(units);if(workshopStatus)content.append(workshopStatus);}else{content.append(el('h3',`${tr('Inventaris depo','Depot inventory')} · ${units.length}`));const filter=el('div');filter.className='rail-tabs depot-filters';pagePicker(filter,[['all',tr('Semua','All')],['loco',tr('Lokomotif','Locomotives')],['car',tr('Penumpang & layanan','Passenger & service')],['cargo',tr('Barang','Freight')]],invCategory,key=>{invCategory=key;render();},lang);content.append(filter);const grid=el('div');grid.className='depot-inventory-grid';content.append(grid);const berths=layoutDepot(r).berths;for(const u of units.filter(u=>invCategory==='all'||invCategory==='loco'&&u.kind==='loco'||u.kind==='car'&&(invCategory==='cargo'?isCargoCar(u.car):invCategory==='car'&&!isCargoCar(u.car)))){const row=el('div');row.className='depot-vehicle';const f=unitOwner(r,u.id);const berth=berths.find(b=>b.ids.includes(u.id));row.append(vehiclePreview(u.kind==='loco'?u.model:u.car,u.livery,u.kind==='loco'),el('strong',(s.progress.book?.community?.specialUnit===u.id?'★ Si Embun · ':'')+unitName(u)),el('span',!unitReady(r,u.id)?tr("Dalam pengiriman / bengkel","Delivering / workshop"):f?f.name:tr('Lepas di depo','Unassigned in depot')));let color=u.livery;const b=button(tr('Cat ulang · 120','Repaint · 120'),()=>change(repaintUnit(s,u.id,color)));const update=()=>{b.disabled=color===u.livery||s.money<120||!unitReady(r,u.id)||!workshopReady(s)||!!f&&!fleetEditable(r,f.id);};update();const edit=el('details');edit.className='task-detail depot-paint';edit.append(el('summary',tr('Ganti warna','Change color')),paintPicker(lang,unitPicture(u),color,paint=>{color=paint;update();}),b);const card=el('article');card.className='game-profile';card.append(row,el('small',berth?`${berth.fleetId===undefined?'S':'D'}${berth.track} · ${berth.length} ${tr('petak','tiles')}`:'—'),edit);if(f)card.append(button(tr('Lihat rangkaian','View train set'),()=>{fleetDetail=f.id;goto('fleet');}));if(!f){const sell=button(`${tr("Jual","Sell")} · ${saleValue(u)}`,()=>{if(confirm(tr("Jual unit ini?","Sell this unit?")))change(sellUnit(s,u.id));});sell.disabled=!unitReady(r,u.id);card.append(sell);}grid.append(card);}}}
function serviceRoute(v:Service){
 const contract=v.contractWindowId&&s.regional.contracts.find(c=>c.id===v.contractId&&c.windows?.some(w=>w.id===v.contractWindowId));
 if(contract&&openTask){openTask(`region:contract:${contract.id}:${v.contractWindowId}`);return;}
 editingSchedule=v.id;
 newSchedule=false;
 goto('schedule');
}
function schedule(){
 const r=s.rail,today=Math.floor(r.lastTick/1440);
 if(newSchedule||editingSchedule!==undefined){const v=r.services.find(x=>x.id===editingSchedule);scheduleEditor(v);return;}
 const refined=preferences.graphics==='refined';
 const empty=refined&&!r.services.length;
 const pendingActions:HTMLButtonElement[]=[];
 const pending=s.regional.contracts.filter(c=>c.status==='setup');
 if(pending.length&&openTask){
  for(const c of pending){
   const w=c.windows?.find(w=>c.windowServiceIds?.[w.id]===undefined);
   pendingActions.push(button(`${c.operatorName??'Operator'} · ${c.origin??'—'} → ${c.destination??'—'}`,()=>openTask(`region:contract:${c.id}${w?':'+w.id:''}`)));
  }
  if(!empty){
   const list=el('details');
   list.className='task-detail';
   list.append(el('summary',tr(`${pending.length} kontrak perlu jadwal`,`${pending.length} contracts need a timetable`)));
   list.append(...pendingActions);
   content.append(list);
  }
 }
 if(!empty){
  const current=nextArrival(r.services,r.lastTick);
  const overview=el('div');
  overview.className='game-kpis departure-board';
  overview.append(tile(tr('Jadwal aktif','Active services'),String(r.services.filter(v=>v.enabled).length)),
   tile(tr('Kedatangan berikutnya','Next arrival'),current?time(current.at):'—',current?(Math.floor(current.at/1440)>Math.floor(s.minute/1440)?tr('Hari ','Day ')+(Math.floor(current.at/1440)+1)+' · ':'')+current.service.name:undefined));
  if(refined&&current)overview.append(trainStrip(fleetPictures(current.service)));
  content.append(overview);
  const board=el('div');board.className='split-board';
  const arrivals=r.services.filter(v=>v.enabled).map(v=>nextArrival([v],r.lastTick))
   .filter(v=>v!==undefined).sort((a,b)=>a.at-b.at).slice(0,3);
  for(const arrival of arrivals){
   const {at,service}=arrival;
   const row=button('',()=>{editingSchedule=service.id;newSchedule=false;render();panel.scrollTop=0;});
   const day=Math.floor(at/1440)-Math.floor(s.minute/1440);
   row.append(el('strong',time(at)),el('span',service.to+' · '+service.name),
    el('small',day===0?tr('Hari ini','Today'):day===1?tr('Besok','Tomorrow'):'+'+day+tr(' hari',' days')));
   board.append(row);
  }
  content.append(board);
 }
 if(r.fleet.length){const add=button(tr('+ Buat jadwal armada pribadi','+ Create owned-train timetable'),()=>{newSchedule=true;editingSchedule=undefined;render();});add.className='game-primary';content.append(add);}
 if(empty){
  const invitation=el('article');
  invitation.className='rail-invitation';
  invitation.append(el('h3',tr('Belum ada jadwal kereta','No trains scheduled')));
  if(pending.length&&openTask){
   invitation.append(el('p',tr('Pilih kontrak untuk mengatur jam tiba dan peron.','Choose a contract to set the arrival time and platform.')),...pendingActions);
  }else{
   invitation.append(el('p',tr('Ambil kontrak operator atau gunakan armada sendiri untuk memulai layanan.','Accept an operator contract or run your own train to start a service.')));
   if(openTask)invitation.append(button(tr('Buka katalog kontrak','Open contract catalog'),()=>openTask('region:1')));
  }
  invitation.querySelectorAll('button').forEach(b=>b.classList.add('game-primary'));
  content.append(invitation);
  return;
 }
 if(r.fleet.length){
  const filter=el('details');
  filter.className='task-detail';
  const title=r.fleet.find(f=>f.id===selectedFleet)?.name??tr('Semua layanan','All services');
  const choose=(id:number|undefined)=>{selectedFleet=id;render();};
  filter.append(el('summary',`${tr('Rangkaian','Train set')} · ${title}`),
   fleetPicker(lang,tr('Saring jadwal menurut rangkaian','Filter by train set'),r.fleet,selectedFleet,choose,
    {label:tr('Semua layanan','All services'),choose:()=>choose(undefined)}));
  content.append(filter);
 }
 const daysNav=el('div');daysNav.className='game-segments timetable-days';const dayNames=lang==='id'?['Sen','Sel','Rab','Kam','Jum','Sab','Min']:['Mon','Tue','Wed','Thu','Fri','Sat','Sun'];for(const [d,n] of [[-1,tr('Semua','All')],...dayNames.map((n,i)=>[i,n])] as [number,string][]){const b=button(n,()=>{scheduleDay=d<0?undefined:d;render();});b.setAttribute('aria-pressed',String(scheduleDay===undefined?d===-1:d===scheduleDay));if(d===today%7)b.title=tr('Hari ini','Today');daysNav.append(b);}content.append(daysNav);
 const trackPicker=select([['',tr('Semua jalur','All tracks')],['0',tr('Bebas','Any')],...r.lanes.map(l=>[String(l.id),`${tr('Jalur','Track')} ${l.id}`] as [string,string])]);trackPicker.value=trackFilter===undefined?'':String(trackFilter);field(content,tr('Jalur terjadwal','Scheduled track'),trackPicker);trackPicker.onchange=()=>{trackFilter=trackPicker.value===''?undefined:Number(trackPicker.value);render();};
 const services=(scheduleDay===undefined?[...r.services].sort((a,b)=>a.minute-b.minute):dailyTimetable(r.services,scheduleDay)).filter(v=>(!selectedFleet||v.fleetId===selectedFleet)&&(trackFilter===undefined||v.preferred===trackFilter));
 if(!services.length&&refined){
  content.append(el('p',tr('Tidak ada jadwal yang sesuai dengan pilihan ini.','No services match these filters.')),
   button(tr('Tampilkan semua jadwal','Show all services'),()=>{selectedFleet=undefined;scheduleDay=undefined;trackFilter=undefined;render();}));
 }else if(!services.length){content.append(el('p',tr('Belum ada jadwal kereta. Terima kontrak operator atau miliki armada sendiri untuk membuat layanan.','No train timetable yet. Accept an operator contract or own a train to create a service.')));if(!r.fleet.length&&openTask)content.append(button(tr('Buka katalog kontrak','Open contract catalog'),()=>openTask('region:1')));}
 for(const v of services){const card=el('article');card.className='game-profile schedule-card';const heading=el('div');heading.className='game-profile-head';heading.append(el('strong',v.name),el('small',v.enabled?tr('Aktif','Active'):tr('Nonaktif','Disabled')));const fleet=r.fleet.find(f=>f.id===v.fleetId),contract=v.contractId!==undefined?s.regional.contracts.find(c=>c.id===v.contractId):undefined;const times=trainTimeBoard(lang);times.update(scheduledBoardTimes(v.minute,v.dwell,v.pass));const route=el('p',`${v.from} → ${v.to} · ${contract?.operatorName??fleet?.name??tr('Eksternal','External')}`);const track=el('strong',v.preferred?`${tr('Jalur','Track')} ${v.preferred} · ${v.trackPolicy==='fixed'?tr('Tetap','Fixed'):tr('Prioritas','Preferred')}`:tr('Jalur bebas / otomatis','Any track / automatic'));const actions=el('div');actions.className='fleet-actions';actions.append(button(tr('Ubah jadwal / jalur','Edit service / track'),()=>serviceRoute(v)));if(contract){actions.append(el('small',tr('Bagian dari kontrak operator','Part of an operator contract')));}else{actions.append(button(v.enabled?tr('Nonaktifkan','Disable'):tr('Aktifkan','Enable'),()=>{
   if(!v.enabled&&v.owner==='owned'&&requiresExtendedPlatform(v.cars)&&!trackOrder(r,v).length){
    note.textContent=tr(`Jadwal perlu peron yang muat ${length(v.cars)} petak.`,`This service needs a platform that fits ${length(v.cars)} tiles.`);
    return;
   }
   if(!v.enabled&&scheduleConflicts(r,{...v,enabled:true}).length&&!confirm(tr('Ada jadwal bertabrakan. Tetap aktifkan?','Schedule conflict. Enable anyway?')))return;v.enabled=!v.enabled;change(true);}));}
  const rows=(r.routeDays??[]).filter(x=>x.serviceId===v.id);const total=(k:'revenue'|'fees'|'cost'|'boarded'|'completed')=>rows.reduce((n,x)=>n+x[k],0);const details=el('details');details.className='task-detail';details.append(el('summary',tr('Statistik layanan','Service statistics')),el('p',`${tr('Naik','Boarded')} ${total('boarded')} · ${tr('Perjalanan','Trips')} ${total('completed')} · ${tr('Kontribusi','Contribution')} ${money(total('revenue')+total('fees')-total('cost'))}`));card.append(heading,times.root,route,track,el('small',v.usage==='cargo'?tr('Barang saja','Cargo only'):v.usage==='passenger'?tr('Penumpang saja','Passenger only'):tr('Semua layanan kompatibel','All compatible services')),actions,details);if(world)actions.append(button(tr('Rute masuk','Entry route'),()=>world.route(plannedLane(r,v),v.direction,'entry')),button(tr('Rute keluar','Exit route'),()=>world.route(plannedLane(r,v),v.direction,'exit')));if(scheduleConflicts(r,v).length)card.append(el('small',tr('Jadwal rangkaian atau jalur bertabrakan','Train or track schedule conflict')));const disclosure=el('details');
  disclosure.className='task-detail timetable-item';
  const summary=el('summary');
  summary.append(el('strong',v.name),el('small',`${time(v.minute)} → ${time(v.minute+(v.pass?0:v.dwell))} · ${v.preferred?tr(`Peron ${v.preferred}`,`Platform ${v.preferred}`):tr('Otomatis','Automatic')} ${v.enabled?'':tr('· Nonaktif','· Disabled')}`));
  disclosure.append(summary,card);
  content.append(disclosure);}
}
function scheduleEditor(v?:Service){
 const r=s.rail,locked=!!v&&(scheduleLocked(s,v.id)||contractLocked(s,v.id));
 content.append(button(tr('‹ Daftar jadwal','‹ Timetable list'),()=>{editingSchedule=undefined;newSchedule=false;render();}),
  el('h3',v?tr(`Ubah ${v.name}`,`Edit ${v.name}`):tr('Buat jadwal armada','Create a fleet timetable')));
 if(locked)content.append(el('p',tr('Perjalanan atau penumpang masih aktif. Coba ubah jadwal setelah layanan selesai.','A trip or passengers are active. Try editing after the service ends.')));
 const form=el('div');
 form.className='schedule-editor';
 const pauseNotice=el('p',tr('Waktu dijeda selama menyunting jadwal.','Time is paused while editing the timetable.'));
 pauseNotice.className='schedule-pause';
 content.append(pauseNotice);
 let fleetId=r.fleet.find(f=>f.id===(v?.fleetId??selectedFleet))?.id??r.fleet[0]?.id;
 const name=input(v?.name??r.fleet.find(f=>f.id===fleetId)?.name??'Rail U 01');
 if(v?.owner==='external'){
  const summary=el('div');
  summary.className='game-profile';
  summary.append(el('strong',tr('Operator mitra','Partner operator')),trainStrip(fleetPictures(v),v.name));
  form.append(summary);
 }else{
  const picker=fleetPicker(lang,tr('Rangkaian','Train set'),r.fleet,fleetId,id=>{
   const previous=r.fleet.find(f=>f.id===fleetId);
   fleetId=id;
   if(!v&&name.value===previous?.name)name.value=r.fleet.find(f=>f.id===id)?.name??name.value;
   picker.querySelectorAll<HTMLButtonElement>('button').forEach(b=>b.setAttribute('aria-pressed',String(Number(b.dataset.fleetChoice)===id)));
   refresh();
  },undefined,locked);
  form.append(el('strong',tr('Pilih rangkaian','Choose a train set')),picker);
 }
 field(form,tr('Nama layanan','Service name'),name);
 const from=select(cities.map(x=>[x,x])),to=select(cities.map(x=>[x,x]));
 from.value=v?.from??'Lembah';to.value=v?.to??'Kirana';
 field(form,tr('Asal','Origin'),from);
 field(form,tr('Tujuan','Destination'),to);
 const direction=select([['east',tr('Kiri → kanan','Left → right')],['west',tr('Kanan → kiri','Right → left')]]);
 direction.value=v?.direction??'east';
 field(form,tr('Arah','Direction'),direction);
 const at=input(time(v?.minute??480),'time');
 field(form,tr('Jam tiba','Arrival time'),at);
 const days=el('div');
 days.className='rail-days';
 const checks=(lang==='id'?['Sen','Sel','Rab','Kam','Jum','Sab','Min']:['Mon','Tue','Wed','Thu','Fri','Sat','Sun']).map((day,i)=>{
  const c=input('','checkbox');
  c.checked=v?v.days.includes(i):true;
  const l=el('label',day);
  l.prepend(c);
  days.append(l);
  return c;
 });
 form.append(days);
 const dwell=input(String(v?.dwell??24),'number'),travel=input(String(v?.travel??120),'number');
 dwell.min='10';dwell.max='120';travel.min='30';travel.max='1440';
 field(form,tr('Lama berhenti (10–120 menit)','Dwell (10–120 min)'),dwell);
 const timing=trainTimeBoard(lang);
 form.append(timing.root);
 const mode=select([
  ['any',tr('Bebas','Any available')],['preferred',tr('Prioritas','Preferred')],['fixed',tr('Tetap','Fixed')],
 ]);
 mode.value=v?.preferred?(v.trackPolicy??'preferred'):'any';
 field(form,tr('Aturan jalur','Track policy'),mode);
 const preferred=select(r.lanes.map(l=>[String(l.id),`${tr('Peron','Platform')} ${l.id}`]));
 preferred.value=String(v?.preferred||1);
 field(form,tr('Peron','Platform'),preferred);
 const trackInfo=el('small');
 form.append(trackInfo);
 const extra=el('details');
 extra.className='task-detail';
 extra.append(el('summary',tr('Pengaturan lanjutan','Advanced settings')));
 field(extra,tr('Perjalanan virtual (30–1440 menit)','Virtual journey (30–1440 min)'),travel);
 const usage=select([['both',tr('Semua yang kompatibel','All compatible')],['passenger',tr('Penumpang saja','Passenger only')],['cargo',tr('Barang saja','Cargo only')]]);
 usage.value=v?.usage??'both';
 field(extra,tr('Izin pelayanan','Service permission'),usage);
 const pass=input('','checkbox');
 pass.checked=!!v?.pass;
 if(v?.owner==='external')field(extra,tr('Melintas','Pass through'),pass);
 const fareBox=el('div');
 fareBox.className='schedule-fares';
 const fareDefaults={economy:25,business:38,executive:55};
 const fares=ticketClasses.map(k=>{
  const f=input(String(v?classFare(v,k):fareDefaults[k]),'number');
  f.min='0';f.max='9999';
  field(fareBox,`${tr('Tarif','Fare')} ${k}`,f);
  return f;
 });
 if(v?.owner!=='external')extra.append(fareBox);
 form.append(extra);
 if(locked)for(const control of [from,to,direction,at,dwell,travel,usage,...checks,...fares])control.disabled=true;
 pass.disabled=!!v;
 const read=():Omit<Service,'id'>=>{
  const f=r.fleet.find(f=>f.id===fleetId);
  const [h,m]=at.value.split(':').map(Number);
  return {...v,usage:usage.value as Service['usage'],name:name.value,owner:v?.owner??'owned',fleetId:v?.owner==='external'?undefined:f?.id,
   cars:f?.cars??v?.cars??['economy','economy'],livery:f?.livery??v?.livery??'blue_cream',
   from:from.value,to:to.value,direction:direction.value as Service['direction'],minute:h*60+m,
   days:checks.flatMap((c,i)=>c.checked?[i]:[]),dwell:dwell.valueAsNumber,travel:travel.valueAsNumber,
   preferred:mode.value==='any'?0:Number(preferred.value),trackPolicy:mode.value==='any'?undefined:mode.value==='fixed'?'fixed':'preferred',
   pass:!!v?.pass,fare:fares[0].valueAsNumber,fee:v?.fee??360,enabled:v?.enabled??true};
 };
 const warning=el('p');
 warning.className='contract-field-error';
 warning.setAttribute('role','status');
 const save=button(v?tr('Simpan perubahan','Save changes'):tr('Buat jadwal','Create service'),()=>{
  const d=read();
  const prices={economy:fares[0].valueAsNumber,business:fares[1].valueAsNumber,executive:fares[2].valueAsNumber};
  if(d.owner==='owned'&&!Object.values(prices).every(n=>Number.isSafeInteger(n)&&n>=0&&n<=9999)){
   warning.textContent=tr('Isi tarif dari 0 sampai 9.999.','Enter fares between 0 and 9,999.');return;
  }
  if(d.owner==='owned'&&v&&scheduleLocked(s,v.id)&&ticketClasses.some(k=>prices[k]!==classFare(v,k))){
   warning.textContent=tr('Tarif bisa diubah setelah perjalanan selesai.','Fares can be changed after the trip.');return;
  }
  if(scheduleConflicts(r,{...d,id:v?.id,enabled:true}).length&&!confirm(tr('Jadwal bertabrakan. Simpan pengaturan ini?','The timetable conflicts. Save these settings?')))return;
  const ok=v?editSchedule(s,v.id,{
   usage:d.usage,name:d.name,from:d.from,to:d.to,direction:d.direction,minute:d.minute,days:d.days,
   dwell:d.dwell,travel:d.travel,preferred:d.preferred,trackPolicy:d.trackPolicy,fleetId:d.fleetId,
  }):addService(s,d);
  if(!ok){warning.textContent=tr('Periksa ketersediaan rangkaian, hari, durasi, dan peron.','Check train availability, days, dwell, and platform.');return;}
  if(d.owner==='owned')setFares(s,v?.id??r.services.at(-1)!.id,prices);
  editingSchedule=undefined;newSchedule=false;onChange();render();
  note.textContent=tr('Jadwal tersimpan.','Timetable saved.');
 });
 save.className='game-primary';
 const budget=el('p');
 form.append(budget,warning,save);
 content.append(form);
 function refresh(){
  const d=read(),options=trackOrder(r,d);
  preferred.disabled=mode.value==='any';
  const hasTime=Number.isInteger(d.minute)&&Number.isInteger(d.dwell)&&d.dwell>=10&&d.dwell<=120;
  const risk=expansionRisk(s,d,v?.id);
  budget.textContent=!hasTime?'':[
   risk.cost?tr('Biaya dasar per perjalanan ','Base running cost ')+risk.cost+' ◉':'',
   risk.crowded?tr('Loket berisiko padat. Beri jarak jadwal atau tambah mesin tiket.','Ticket queues likely. Space arrivals or add a machine.'):'',
   risk.low?tr('Cadangan untuk perjalanan dan gaji ','Keep for wages and travel ')+risk.reserve+' ◉':''
  ].filter(Boolean).join(' · ');
  timing.root.hidden=!hasTime;
  if(hasTime)timing.update(scheduledBoardTimes(d.minute,d.dwell,d.pass));
  const needsPlatform=d.owner==='owned'&&!!d.fleetId&&requiresExtendedPlatform(d.cars)&&!options.length;
  trackInfo.textContent=needsPlatform
   ?tr(`Peron yang sesuai harus memuat ${length(d.cars)} petak. Perpanjang peron atau pilih jalur yang lebih panjang.`,`A compatible platform must fit ${length(d.cars)} tiles. Extend it or choose a longer platform.`)
   :d.preferred&&!trackFits(r,d,d.preferred)?tr('Peron ini tidak cocok untuk rangkaian.','This platform does not fit the train.'):'';
  const conflicts=scheduleConflicts(r,{...d,id:v?.id,enabled:true});
  warning.textContent=conflicts.length?tr(`Bentrok dengan ${conflicts.map(v=>v.name).join(', ')}.`,`Conflicts with ${conflicts.map(v=>v.name).join(', ')}.`):'';
  save.disabled=needsPlatform||!hasTime||!d.days.length||d.from===d.to||mode.value==='fixed'&&!options.includes(d.preferred)||d.owner==='owned'&&!d.fleetId;
 }
 form.oninput=refresh;
 form.onchange=refresh;
 refresh();
}
function render(){
 refreshCoupling=()=>{};
 refreshAssemblyStatus=()=>{};refreshAssemblyJob=()=>{};
 panel.dataset.view=tab;
 content.replaceChildren();
 tabs.classList.add('rail-section-nav');
 const fleetPages=['fleet','inventory','assemble','depot'];
 const go=(key:string)=>{
  if(key===tab)return;
  platformId=undefined;tripId=undefined;editingSchedule=undefined;newSchedule=false;
  if(key==='assemble')selectedFleet=undefined;
  if(key==='schedule'){selectedFleet=undefined;trackFilter=undefined;}
  if(key==='fleet')fleetDetail=undefined;
  goto(key);
 };
 pagePicker(tabs,[['schedule',labels.schedule],['control',labels.control],['traffic',labels.traffic],['infra',labels.infra],['fleet',labels.fleet]],
  fleetPages.includes(tab)?'fleet':tab==='guide'?'control':tab,go,lang);
 if(fleetPages.includes(tab)){
  const nav=el('nav');
  nav.className='rail-tabs fleet-subnav';
  pagePicker(nav,fleetPages.map(key=>[key,key==='fleet'?tr('Rangkaian','Train sets'):labels[key]]),tab,go,lang);
  content.append(nav);
 }
 if(tab==='control')content.append(button(tr('Panduan layanan','Service guide'),()=>goto('guide')));
 if(tab==='guide'){
  content.append(button(tr('‹ Operasi','‹ Operations'),()=>goto('control')));
  guide();
 }else if(tab==='control')control();
 else if(tab==='traffic')refreshTraffic=trafficPanel(content,s,lang,onChange,world?.focusCrossing,world?.follow);
 else if(tab==='infra')infra();
 else if(tab==='fleet')fleet();
 else if(fleetPages.includes(tab))depot();
 else schedule();
}
let coupling=s.rail.depot?.job;
let moving=s.rail.depot?.transfer;
render();
return {panel,refresh:()=>{
 if(coupling!==s.rail.depot?.job){
  coupling=s.rail.depot?.job;
  if(tab==='fleet')render();
 }
 if(tab==='fleet')refreshCoupling();
 if(moving!==s.rail.depot?.transfer){
  moving=s.rail.depot?.transfer;
  if(tab==='fleet')render();
 }
 if(tab==='traffic')refreshTraffic();
 if(tab==='control'&&!panel.contains(document.activeElement))render();
 if(tab==='assemble'){refreshAssemblyStatus();refreshAssemblyJob();}
}};
}
