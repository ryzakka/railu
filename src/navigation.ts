import {isDecoration,isWaitingSeat} from './catalog.ts';

export type Hub='rail'|'station'|'business'|'office'|'menu';
export type Destination={id:string;icon:string;idName:string;enName:string;idHint:string;enHint:string};
const task=(id:string,icon:string,idName:string,enName:string,idHint:string,enHint:string):Destination=>({id,icon,idName,enName,idHint,enHint});
export const hubs:Record<Hub,{name:[string,string];tasks:Destination[]}>= {
 rail:{name:['Kereta','Railway'],tasks:[task('rail:guide','train','Mulai layanan','Start services','Mulai dari kontrak operator, lalu kembangkan armada sendiri','Start with operator contracts, then grow your own fleet'),task('rail:control','rail','Operasional jalur','Track operations','Pantau kereta dan sinyal','Monitor trains and signals'),task('rail:traffic','rail','Lalu Lintas','Traffic','Atur izin kereta langsung','Manage through trains'),task('rail:schedule','schedule','Jadwal & rute','Timetable & routes','Atur jam, jalur, rute dan tarif','Set times, tracks, routes and fares'),task('rail:fleet','train','Rangkaian','Train sets','Kelola rangkaian milikmu','Manage owned trains'),task('rail:depot','train','Showroom','Showroom','Pilih lokomotif, gerbong dan livery','Choose locomotive, cars and livery'),task('rail:assemble','wrench','Bengkel rangkaian','Train workshop','Susun kendaraan dari inventaris','Assemble vehicles from inventory'),task('rail:inventory','bag','Depo & parkir','Depot & parking','Inventori kendaraan, parkir dan kapasitas','Vehicle inventory, parking and capacity'),task('rail:infra','platform','Rel & peron','Tracks & platforms','Perluas infrastruktur','Expand infrastructure')]},
 station:{name:['Stasiun','Station'],tasks:[task('passenger:0','passengers','Penumpang','Passengers','Pantau kebutuhan dan antrean','Monitor needs and queues'),task('staff:0','staff','Kepegawaian','Workforce','Staff, penugasan dan shift','Staff, assignments and shifts'),task('staff:1','plus','Rekrut pegawai','Recruit staff','Cari profesi yang dibutuhkan','Hire the right profession'),task('staff:2','health','Pelayanan','Services','Fasilitas, tarif dan kebersihan','Facilities, fees and cleanliness'),task('progress:5','chart','Kinerja stasiun','Station performance','Evaluasi pelayanan dan ketepatan','Review service and punctuality')]},
 business:{name:['Bisnis','Business'],tasks:[task('commerce:shops','shop','Kelola toko','Manage shops','Harga, jam buka dan produksi','Prices, hours and production'),task('commerce:order','bag','Pesan barang','Order supplies','Pilih pemasok dan barang','Choose suppliers and goods'),task('commerce:stock','bag','Gudang & distribusi','Stock & distribution','Pantau inventori dan distribusi otomatis','Track inventory and automatic delivery'),task('commerce:finance','chart','Keuangan','Finance','Laporan dan pinjaman','Reports and loans'),task('commerce:finance:bank','money','Aset & bank','Assets & bank','Pinjaman dan pembayaran utang','Loans and repayments'),task('commerce:cargo','train','Pengiriman','Deliveries','Pesanan dan manifest kereta barang','Orders and freight manifests')]},
 office:{name:['Pengembangan','Development'],tasks:[task('progress:0','upgrade','Renovasi stasiun','Station upgrade','Tingkat dan persyaratan','Level and requirements'),task('progress:1','map','Perluasan lahan','Land expansion','Beli petak baru','Buy new plots'),task('progress:2','star','Penelitian','Research','Tingkatkan efisiensi','Improve efficiency'),task('progress:3','check','Misi & pencapaian','Missions & achievements','Lihat target dan hadiah','View goals and rewards'),task('region:0','map','Kota regional','Regional cities','Permintaan perjalanan','Travel demand'),task('region:1','route','Kontrak','Contracts','Kerja sama layanan eksternal','External service agreements'),task('progress:6','clock','Agenda','Events','Peristiwa tujuh hari ke depan','Next seven days')]},
 menu:{name:['Menu permainan','Game menu'],tasks:[task('save','save','Simpan permainan','Save game','Simpan lokal dan cloud','Save locally and to cloud'),task('settings','settings','Pengaturan','Settings','Audio, visual dan kontrol','Audio, visuals and controls'),task('tutorial','help','Panduan','Guide','Pelajari cara bermain','Learn how to play'),task('exit','exit','Kembali ke judul','Return to title','Simpan sebelum keluar','Save before leaving')]}
};
export const workspaceLanding:Record<Exclude<Hub,'menu'>,string>={
 rail:'rail:schedule',station:'passenger:0',business:'commerce:shops',office:'progress:0',
};

export const workspaceSections:Partial<Record<Hub,readonly {route:string;key:string;label:readonly [string,string]}[]>>={
 station:[
  {route:'passenger:0',key:'passenger',label:['Penumpang','Passengers']},
  {route:'staff:0',key:'staff',label:['Pegawai','Staff']},
  {route:'staff:2',key:'services',label:['Pelayanan','Services']},
  {route:'progress:5',key:'progress',label:['Kinerja','Performance']},
 ],
 business:[
  {route:'commerce:shops',key:'shops',label:['Toko','Shops']},
  {route:'commerce:order',key:'supplies',label:['Pasokan','Supplies']},
  {route:'commerce:finance',key:'finance',label:['Keuangan','Finance']},
 ],
 office:[
  {route:'progress:0',key:'progress',label:['Pengembangan','Development']},
  {route:'region:1',key:'contracts',label:['Kontrak','Contracts']},
  {route:'region:0',key:'cities',label:['Kota','Cities']},
 ],
};
export function pagePicker(host:HTMLElement,choices:readonly [string,string][],selected:string,change:(v:string)=>void,lang:string){
 host.classList.add('page-picker');
 host.setAttribute('aria-label',lang==='id'?'Navigasi bagian':'Section navigation');
 const buttons=choices.map(([id,title],index)=>{
  const b=document.createElement('button');
  b.type='button';b.className='page-tab';b.textContent=title;b.dataset.page=id;
  b.setAttribute('aria-pressed',String(id===selected));b.setAttribute('aria-current',id===selected?'page':'false');
  b.title=title;
  b.onclick=()=>change(id);
  b.onkeydown=e=>{
   if(!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;
   e.preventDefault();
   const next=e.key==='Home'?0:e.key==='End'?buttons.length-1:(index+(e.key==='ArrowRight'?1:-1)+buttons.length)%buttons.length;
   buttons[next]?.focus();
  };
  return b;
 });
 host.replaceChildren(...buttons);
} 
export function localized(s:string,lang:string){const parts=s.split(' / ');return parts.length===2?parts[lang==='id'?0:1]:s;}
export function constructionGroup(kind:string):string{if(isDecoration(kind))return 'decorations';if(['floor','floorA','floorB','floorPaving','wallH','wallV','partitionH','partitionV','glassH','glassV','pillar','doorway'].includes(kind))return 'architecture';if(['ticket','ticketMachine','ticketGate','infoDesk','platformBoard','informationKiosk','toilet','clinic','lounge','lockerSmall','lockerDecor','lockerLarge','securityPost','dispatchDesk','workshopDesk','staffRest'].includes(kind))return 'service';if(isWaitingSeat(kind)||['bench','lamp','bin','diningTable','premiumBench','planter','queueBarrier','clockPole','recyclingDecor'].includes(kind))return 'furniture';return 'shops';}
