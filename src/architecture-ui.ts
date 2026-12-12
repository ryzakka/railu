import {makeDraft,planAction,validateDraft,commitDraft,draftState,roofAt,shellCell,zoneKinds,warehousePoint,warehouseCells,inZone,zoneAccess,type PlanTool,type ZoneKind,type ZoneAccess,type Draft} from './architecture.ts';
import {inLand} from './progression.ts';
import {catalog,isFloor,cells,type Kind} from './catalog.ts';
import {roles,roleLabel} from './employees.ts';
import {topology,reachable,findPath,entrance,type Cell} from './passengers.ts';
import {mainGateSite} from './ticket-gates.ts';
import {ticketMachineApproach} from './ticket-machines.ts';
import type {State} from './state.ts';
const zoneNames=['Aula','Ruang tunggu','Lounge premium','Ruang staff','Gudang','Keamanan','Pengendali','Bengkel','Klinik','Food court','Toilet','Informasi','Area akses'];
const zoneEn=['Hall','Waiting area','Premium lounge','Staff room','Warehouse','Security','Dispatch','Workshop','Clinic','Food court','Toilet','Information','Access area'];
export function architectureEditor(s:State,lang:string,onCommit:(before:State)=>void,onClose:()=>void){
 const tr=(a:string,b:string)=>lang==='id'?a:b;const panel=document.createElement('section');panel.className='rail-panel architecture-editor';panel.setAttribute('aria-label',tr('Editor denah','Layout editor'));
 const make=<K extends keyof HTMLElementTagNameMap>(tag:K,txt?:string)=>{const e=document.createElement(tag);if(txt)e.textContent=txt;return e;};const btn=(txt:string,fn:()=>void)=>{const b=make('button',txt);b.onclick=fn;return b;};
 const canClose=()=>!history.length||confirm(tr('Buang rancangan yang belum diterapkan?','Discard unapplied plan?'));
 const head=make('div');
 head.className='rail-head';
 const close=btn('×',()=>{if(canClose())onClose();});
 close.setAttribute('aria-label',tr('Tutup','Close'));
 head.append(make('h2',tr('Editor denah','Layout planner')),close);
 panel.append(head);
 const controls=make('div');controls.className='architecture-tools';let draft=makeDraft(s);let baseline=JSON.stringify([s.items,s.progress.architecture,s.progress.land,s.nextId,s.commerce.capacity]);const history:Draft[]=[];let tool:PlanTool='wall',zone:ZoneKind='area',accessType:ZoneAccess='public',role='porter',floor:Kind='floorA',first:Cell|undefined,drag:Cell|undefined,hover:Cell|undefined;let message='';
 const select=(label:string,options:[string,string][],initial:string,on:(v:string)=>void)=>{const l=make('label',label);const e=make('select');for(const [v,t] of options){const o=make('option',t);o.value=v;e.append(o);}e.value=initial;e.onchange=()=>on(e.value);l.append(e);controls.append(l);return e;};
 select(tr('Alat','Tool'),[['wall',tr('Dinding','Wall')],['open',tr('Bongkar dinding','Remove wall')],['public',tr('Pintu publik','Public door')],['staff',tr('Pintu staff','Staff door')],['porter',tr('Pintu logistik','Freight door')],['role',tr('Pintu profesi','Role door')],['floor',tr('Lantai area','Floor area')],['roof',tr('Tambah atap','Add roof')],['unroof',tr('Buka atap','Remove roof')],['zone',tr('Tentukan ruang','Designate room')],['zoneAccess',tr('Atur akses ruang','Set room access')],['ticketBoundary',tr('Pasang / pindah gerbang','Place / move ticket gate')],['eraseZone',tr('Hapus zona','Remove zone')],['warehouse',tr('Pindah gudang','Move warehouse')]],tool,v=>{tool=v as PlanTool;first=undefined;message='';refreshToolFields();refresh();});
 const roomPicker=select(tr('Jenis ruang','Room type'),zoneKinds.map((z,i)=>[z,lang==='id'?zoneNames[i]:zoneEn[i]]),zone,v=>{zone=v as ZoneKind;refreshToolFields();});
 const accessPicker=select(tr('Akses','Access'),[['public',tr('Umum','Public')],['ticket',tr('Wajib tiket','Ticket required')]],accessType,v=>accessType=v as ZoneAccess);
 const rolePicker=select(tr('Profesi pintu','Door profession'),roles.map(r=>[r,roleLabel(r,lang)]),role,v=>role=v);
 const floorPicker=select(tr('Material lantai','Floor material'),[['floor','Standar'],['floorA','A'],['floorB','B'],['floorPaving','Paving']],floor,v=>floor=v as Kind);
 function refreshToolFields(){
  for(const [control,visible] of [[roomPicker,tool==='zone'],[accessPicker,tool==='zoneAccess'||tool==='zone'&&zoneAccess(zone)==='public'],[rolePicker,tool==='role'],[floorPicker,tool==='floor']] as const){
   const label=control.closest('label');
   if(label)label.hidden=!visible;
  }
 }
 refreshToolFields();
 const view=select(tr('Lapisan pratinjau','Preview layer'),[['layout',tr('Denah','Layout')],['roof',tr('Atap','Roof')],['public',tr('Jalur warga','Public routes')],['passenger',tr('Jalur penumpang','Passenger routes')],['porter',tr('Akses logistik','Freight access')],['staff',tr('Akses staff','Staff access')]],'layout',()=>draw());panel.append(controls);
 const boundaryControls=make('div');
 boundaryControls.className='ticket-boundary-controls';
 const boundaryStatus=make('strong');
 const boundaryButton=btn('',()=>{
  const action=draft.architecture.ticketBoundary?'disableTicketBoundary':'ticketBoundary';
  const site=draft.items.find(i=>i.kind==='ticketGate')??mainGateSite;
  perform({x:site.x,y:site.y},{x:site.x,y:site.y},action);
 });
 boundaryControls.append(boundaryStatus,boundaryButton);
 panel.append(boundaryControls);
 const hint=make('p');
 hint.className='architecture-hint';
 panel.append(hint);
 const scroll=make('div');scroll.className='architecture-scroll';const canvas=make('canvas');const tile=15,top=7,bottom=Math.max(24,...s.rail.lanes.map(l=>l.row-2));
 canvas.width=84*tile;canvas.height=(bottom-top+1)*tile;canvas.style.height=canvas.height+'px';canvas.setAttribute('aria-label',tr('Kisi denah stasiun','Station layout grid'));scroll.append(canvas);panel.append(scroll);const pan=make('input');pan.type='range';pan.min='0';pan.max='100';pan.value='50';pan.setAttribute('aria-label',tr('Geser denah horizontal','Pan layout horizontally'));pan.oninput=()=>scroll.scrollLeft=(scroll.scrollWidth-scroll.clientWidth)*Number(pan.value)/100;panel.append(pan);requestAnimationFrame(()=>pan.oninput?.(new Event('input')));const ctx=canvas.getContext('2d')!;
 const legend=make('div');
 legend.className='ticket-zone-legend';
 for(const [color,label] of [['public',tr('Umum','Public')],['ticket',tr('Wajib tiket','Ticket required')],['staff',tr('Khusus petugas','Staff only')],['gate',tr('Gerbang / jalur','Gate / route')]]){
  const item=make('span',label);
  item.dataset.area=color;
  legend.append(item);
 }
 panel.append(legend);
 const status=make('div');status.className='architecture-status';status.setAttribute('role','status');panel.append(status);const actions=make('div');actions.className='architecture-actions';const undo=btn(tr('Urungkan rancangan','Undo draft'),()=>{const old=history.pop();if(old)draft=old;first=undefined;message='';refresh();});const reset=btn(tr('Reset rancangan','Reset draft'),()=>{draft=makeDraft(s);baseline=JSON.stringify([s.items,s.progress.architecture,s.progress.land,s.nextId,s.commerce.capacity]);history.length=0;first=undefined;message='';refresh();});const apply=btn(tr('Terapkan rancangan','Apply plan'),()=>{if(baseline!==JSON.stringify([s.items,s.progress.architecture,s.progress.land,s.nextId,s.commerce.capacity])){alert(tr("Stasiun berubah. Reset rancangan dahulu.","Station changed. Reset the draft first."));return;}const before=structuredClone(s);if(!confirm(tr(`Terapkan seluruh rancangan dengan biaya ${draft.cost}?`,`Apply entire plan for ${draft.cost}?`)))return;if(commitDraft(s,draft)){onClose();onCommit(before);}else refresh();});actions.append(undo,reset,apply);panel.append(actions);
 function rect(x:number,y:number,w:number,h:number,c:string){ctx.fillStyle=c;ctx.fillRect(x*tile,(y-top)*tile,w*tile,h*tile);}
 function draw(){
  const planned=draftState(s,draft),p=planned.progress,mode=view.value;
  const pub=reachable(topology(planned),entrance);
  const boardingNav=topology(planned,'passenger');
  const boarding=reachable(boardingNav,entrance);
  const gate=draft.items.find(i=>i.kind==='ticketGate');
  const routeView=['public','passenger','staff','porter'].includes(mode);
  const reachableTiles=mode==='public'?pub:mode==='passenger'?boarding:routeView
   ?reachable(topology(planned,mode==='staff'?'allStaff':'porter'),entrance):undefined;
  ctx.clearRect(0,0,canvas.width,canvas.height);
  for(let y=top;y<=bottom;y++)for(let x=0;x<84;x++){
   const k=y*84+x,owned=inLand(p,x,y),zone=draft.architecture.zones.find(z=>inZone(z,x,y));
   const ticketSide=!!draft.architecture.ticketBoundary&&boarding.has(k)&&!pub.has(k);
   rect(x,y,1,1,owned?'#c7b99b':'#52694c');
   if(mode==='roof'&&owned)rect(x,y,1,1,roofAt(p,x,y)?'#9d7955':'#87a27c');
   else if(mode==='layout'||routeView){
    if(zone&&zoneAccess(zone.kind)!=='public')rect(x,y,1,1,'#ad9fcb');
    else if(pub.has(k))rect(x,y,1,1,'#b4cd9e');
    else if(zone?.access==='ticket'||ticketSide)rect(x,y,1,1,'#8db7d9');
    if(reachableTiles?.has(k))rect(x,y,1,1,ticketSide&&mode==='passenger'?'#8db7d9':'#8acb91');
   }
   const surface=shellCell(p,x,y);
   if(surface==='wall')rect(x,y,1,1,'#715b42');
   else if(surface&&surface!=='open')rect(x,y,1,1,surface==='public'?'#82b9bc':'#ad9fcb');
   if(planned.rail.lanes.some(lane=>y===lane.row))rect(x,y,1,1,'#7a7771');
   if(mode==='layout'&&zone?.access&&(zone.access==='ticket'&&pub.has(k)||zone.access==='public'&&boarding.has(k)&&!pub.has(k)))rect(x,y,1,1,'#e29b85');
   ctx.strokeStyle='#4e604c55';ctx.lineWidth=.5;
   ctx.strokeRect(x*tile,(y-top)*tile,tile,tile);
  }
  for(const item of draft.items){
   if(isFloor(item.kind))continue;
   const f=catalog[item.kind];
   rect(item.x,item.y,f.w,f.h,item.kind==='ticketGate'?'#ffc65c':'#816e55');
   if(f.w>=2){
    ctx.fillStyle=item.kind==='ticketGate'?'#4f3706':'#fff3cf';
    ctx.font='9px sans-serif';
    ctx.fillText(item.kind==='ticketGate'?tr('Pindai','Scan'):item.kind.slice(0,6),item.x*tile+2,(item.y-top)*tile+11);
   }
  }
  if(draft.architecture.warehouse)for(const c of warehouseCells(p,s.commerce.capacity))rect(c.x,c.y,1,1,'#b99b52');
  const warehouse=warehousePoint(p);
  rect(warehouse.x,warehouse.y,1,1,'#e3c361');
  for(const zone of draft.architecture.zones){
   ctx.strokeStyle=zone.access==='ticket'?'#225385':'#f1e1b5';
   ctx.lineWidth=1.5;
   ctx.strokeRect(zone.x*tile,(zone.y-top)*tile,zone.w*tile,zone.h*tile);
   ctx.fillStyle='#243949';ctx.font='bold 10px sans-serif';
   const label=(lang==='id'?zoneNames:zoneEn)[zoneKinds.indexOf(zone.kind)];
   const suffix=zone.access==='ticket'?tr(' · Tiket',' · Ticket'):zone.access==='public'?tr(' · Umum',' · Public'):'';
   ctx.fillText(label+suffix,zone.x*tile+2,(zone.y-top)*tile+10,zone.w*tile-4);
  }
  if(mode==='public'||mode==='passenger'){
   const publicNav=topology(planned);
   const paths=mode==='passenger'
    ?planned.rail.lanes.filter(lane=>lane.platform).map(lane=>findPath(boardingNav,entrance,{x:42,y:lane.row-2}))
    :draft.items.filter(i=>i.kind==='ticket'||i.kind==='ticketMachine').map(i=>findPath(publicNav,entrance,i.kind==='ticketMachine'?ticketMachineApproach(i):{x:i.x+1,y:i.y+2}));
   ctx.strokeStyle='#835217';ctx.lineWidth=2.5;
   for(const path of paths)if(path){
    ctx.beginPath();
    ctx.moveTo((entrance.x+.5)*tile,(entrance.y-top+.5)*tile);
    for(const cell of path)ctx.lineTo((cell.x+.5)*tile,(cell.y-top+.5)*tile);
    ctx.stroke();
   }
   if(gate){
    ctx.strokeStyle='#ffe29d';ctx.lineWidth=2;
    ctx.strokeRect(gate.x*tile,(gate.y-top)*tile,2*tile,tile);
   }
  }
  const a=drag??first,b=hover??a;
  if(a&&b){
   ctx.strokeStyle='#f4e2a1';ctx.lineWidth=2;
   ctx.strokeRect(Math.min(a.x,b.x)*tile,(Math.min(a.y,b.y)-top)*tile,(Math.abs(a.x-b.x)+1)*tile,(Math.abs(a.y-b.y)+1)*tile);
  }
 }
 function errorText(k:string){const [id,n]=k.split(':');const entries:Record<string,[string,string]>={
 gateSite:['Gerbang butuh dua petak berdampingan dengan jalur kosong di kedua sisi.','The gate needs two adjacent tiles with clear approaches on both sides.'],
 gate:['Pasang satu gerbang untuk mengaktifkan area wajib tiket.','Place one gate to enable ticket-required areas.'],
 gateBoundary:['Hubungkan sisi depan gerbang ke aula umum. Gunakan dinding untuk menutup jalan memutar ke sisi peron.','Connect the front of the gate to the public hall. Use walls to close routes around the gate.'],
 selectZone:['Ketuk ruang yang sudah ditandai.','Tap a designated room.'],
 staffZone:['Ruang petugas memakai akses sesuai tugas.','Staff rooms use role-based access.'],
 publicTicket:[`Loket atau mesin tiket #${n} harus dapat dicapai dari area umum.`,`Ticket counter or machine #${n} needs public access.`],
 platformExit:[`Peron ${n} belum terhubung ke pintu keluar.`,`Platform ${n} needs a route to the exit.`],
 platformBypass:[`Peron ${n} masih bisa dicapai tanpa lewat gerbang.`,`Platform ${n} is still reachable around the gate.`],
 ticketZone:[`Zona #${n} masih terhubung langsung ke area umum.`,`Room #${n} still has direct public access.`],
 publicZone:[`Zona umum #${n} berada di sisi wajib tiket.`,`Public room #${n} is on the ticketed side.`],
 visitor:['Pengunjung masih berada di sisi wajib tiket. Tunggu sampai area kosong.','A visitor is still on the ticketed side. Let them leave first.'],
 outside:['Di luar lahan pembangunan.','Outside construction land.'],line:['Dinding/pintu harus berupa garis lurus.','Walls/doors must be straight.'],zone:['Zona minimal 4 petak.','Zone needs at least 4 tiles.'],overlap:['Zona tidak boleh tumpang tindih.','Zones cannot overlap.'],occupied:['Terhalang fasilitas.','Facility in the way.'],whole:['Pilih seluruh objek dinding/pintu.','Select the entire wall/door object.'],funds:['Dana tidak cukup.','Insufficient funds.'],platform:['Akses pintu masuk ke peron terputus.','Entrance-to-platform access blocked.'],warehouseAccess:['Logistik tidak dapat mencapai gudang.','Warehouse unreachable by porters.'],warehouseSpace:['Ruang fisik gudang tidak cukup.','Warehouse footprint obstructed.'],facility:[`Fasilitas #${n} tidak dapat dicapai publik.`,`Facility #${n} inaccessible to public.`],delivery:[`Toko #${n} tidak dapat dicapai logistik.`,`Shop #${n} inaccessible to porters.`],zoneEnclosure:[`Zona #${n} perlu dinding keliling dan pintu.`,`Zone #${n} needs enclosing walls and a door.`],zoneFixture:[`Zona #${n} belum memiliki fasilitas wajib.`,`Zone #${n} missing required fixture.`],zoneWarehouse:[`Zona #${n} belum memuat gudang.`,`Zone #${n} missing warehouse.`],zoneAccess:[`Zona #${n} terisolasi.`,`Zone #${n} isolated.`],passenger:['Penumpang terjebak.','Passenger trapped.'],employee:['Staff terhalang atau kehilangan akses.','Staff blocked or trapped.'],freight:['Muatan peron terisolasi.','Freight isolated.'],staffFacility:[`Staff tidak dapat mencapai fasilitas #${n}.`,`Staff cannot access facility #${n}.`]};return entries[id]?tr(...entries[id]):k;}
 function refresh(){
 const enabled=!!draft.architecture.ticketBoundary;
 boundaryStatus.textContent=enabled?tr('Batas tiket aktif','Ticket boundary active'):tr('Batas tiket belum aktif','Ticket boundary inactive');
 boundaryButton.textContent=enabled?tr('Nonaktifkan batas tiket','Disable ticket boundary'):
  draft.items.some(item=>item.kind==='ticketGate')?tr('Aktifkan batas tiket','Enable ticket boundary'):
   tr('Aktifkan di pintu peron','Enable at platform entrance');
 hint.textContent=tool==='ticketBoundary'
  ?tr('Ketuk sisi kiri bukaan dua petak. Arahkan aula umum ke sisi atas gerbang.','Tap the left tile of a two-tile opening. Place the public hall above the gate.')
  :tool==='zoneAccess'?tr('Pilih akses, lalu ketuk ruang di denah.','Choose access, then tap a room on the map.')
   :tr('Tarik area atau ketuk dua sudut. Pilih Jalur warga atau Jalur penumpang untuk memeriksa akses.','Drag an area or tap two corners. Choose Public routes or Passenger routes to check access.');
 const errors=history.length?validateDraft(s,draft):[];status.replaceChildren(make('strong',`${tr('Biaya rancangan','Plan cost')}: ${draft.cost} · ${tr('Saldo','Balance')}: ${s.money}`),make('p',message?errorText(message):errors.length?tr('Perbaiki sebelum menerapkan:','Fix before applying:'):tr('Rancangan siap.','Plan ready.')));if(errors.length){const ul=make('ul');for(const e of errors.slice(0,8))ul.append(make('li',errorText(e)));status.append(ul);}apply.disabled=!history.length||errors.length>0;undo.disabled=!history.length;draw();}
 function point(e:PointerEvent):Cell{const r=canvas.getBoundingClientRect();return {x:Math.floor((e.clientX-r.left)*canvas.width/r.width/tile),y:top+Math.floor((e.clientY-r.top)*canvas.height/r.height/tile)};}
 function perform(a:Cell,b:Cell,selected:PlanTool=tool){const old=structuredClone(draft);message=planAction(s,draft,{tool:selected,a,b,zone,access:accessType,role,floor})??'';if(message)draft=old;else history.push(old);first=undefined;refresh();}
 canvas.onpointerdown=e=>{e.preventDefault();canvas.setPointerCapture(e.pointerId);drag=point(e);hover=drag;draw();};canvas.onpointermove=e=>{if(drag||first){hover=point(e);draw();}};canvas.onpointercancel=()=>{drag=undefined;first=undefined;draw();};canvas.onpointerup=e=>{const a=drag,b=point(e);drag=undefined;if(!a)return;const single=['public','staff','porter','role','warehouse','eraseZone','zoneAccess','ticketBoundary'].includes(tool);if(single||a.x!==b.x||a.y!==b.y)perform(a,b);else if(first)perform(first,b);else{first=a;hover=a;draw();}};
 refresh();return {panel,canClose};
}
