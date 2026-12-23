import {maxCars} from './rail-dimensions.ts';
import type {AssemblyIssue} from './railway.ts';

function deliveryTime(minute:number,lang:string){
 const clock=(Math.floor(minute)%1440+1440)%1440;
 const time=String(Math.floor(clock/60)).padStart(2,'0')+':'+String(clock%60).padStart(2,'0');
 return (lang==='id'?'hari ':'day ')+(Math.floor(minute/1440)+1)+' · '+time;
}

export function assemblyIssueMessage(issue:AssemblyIssue,lang:string){
 const tr=(id:string,en:string)=>lang==='id'?id:en;
 const unit='#'+issue.unit;
 switch(issue.code){
  case 'name':return tr('Isi nama rangkaian.','Enter a name for the consist.');
  case 'locomotive':return tr('Pilih satu lokomotif di depan rangkaian.','Choose a locomotive for the front of the consist.');
  case 'cars':return tr(`Pilih 1–${maxCars} gerbong setelah lokomotif.`,`Choose 1–${maxCars} cars behind the locomotive.`);
  case 'duplicate':return tr('Gunakan setiap unit satu kali dalam satu rangkaian.','Use each unit only once in a consist.');
  case 'unit-missing':return tr(`Unit ${unit} sudah tidak ada di inventori. Pilih unit lain.`,`Unit ${unit} is no longer in inventory. Choose another unit.`);
  case 'delivery':return tr(`Unit ${unit} masih dikirim. Tiba ${deliveryTime(issue.at!,lang)}.`,`Unit ${unit} is in transit. Arrives ${deliveryTime(issue.at!,lang)}.`);
  case 'unit-busy':return tr(`Unit ${unit} sedang ditangani di bengkel.`,`Unit ${unit} is currently in the workshop.`);
  case 'unit-owned':return tr(`Unit ${unit} terpasang di ${issue.name}. Lepas unit itu dulu.`,`Unit ${unit} belongs to ${issue.name}. Release it first.`);
  case 'fleet-missing':return tr('Rangkaian ini sudah dilepas. Pilih rangkaian lain.','This consist has been released. Choose another one.');
  case 'fleet-busy':return tr(`${issue.name} masih terjadwal, bertugas, atau berpindah di depo. Tunggu hingga bebas tugas.`,`${issue.name} is scheduled, in service, or moving through the depot. Wait until it is available.`);
  case 'technician-missing':return tr('Rekrut teknisi bengkel untuk mulai merakit.','Hire a workshop technician to begin assembly.');
  case 'technician-shift':return tr('Teknisi sedang di luar shift. Tunggu atau atur shift di Kepegawaian.','Technicians are off shift. Wait or adjust their shifts in Workforce.');
  case 'technician-rest':return tr('Teknisi sedang beristirahat atau kehabisan energi. Tunggu hingga siap.','Technicians are resting or low on energy. Wait until they are ready.');
  case 'technician-desk':return tr('Teknisi belum siap di meja bengkel. Periksa penugasan dan aksesnya.','No technician is at a workshop desk yet. Check assignments and access.');
  case 'service-cargo':return tr(`Layanan ${issue.name} perlu gerbong barang.`,`The ${issue.name} service requires a freight car.`);
  case 'service-passenger':return tr(`Layanan ${issue.name} perlu gerbong penumpang.`,`The ${issue.name} service requires a passenger car.`);
  case 'platform-length':
   if(issue.platform===undefined)return tr(
    `Layanan ${issue.name} perlu ${issue.tiles} petak. Perpanjang peron yang sesuai sebelum merakit.`,
    `${issue.name} needs ${issue.tiles} tiles. Extend a suitable platform before assembling.`);
   return tr(`Layanan ${issue.name} perlu ${issue.tiles} petak, sementara peron untuk jalur ${issue.platform} hanya muat ${issue.available} petak. Perpanjang peron atau pilih jalur lain di Jadwal.`,`${issue.name} requires ${issue.tiles} tiles, but the platform for track ${issue.platform} fits only ${issue.available}. Extend the platform or choose another track in Timetable.`);
  case 'platform-usage':
   if(issue.platform===undefined)return tr(
    `Belum ada peron dengan peruntukan yang sesuai untuk layanan ${issue.name}.`,
    `No platform has a compatible use for ${issue.name}.`);
   return tr(`Peruntukan peron untuk jalur ${issue.platform} tidak cocok dengan layanan ${issue.name}. Ubah peruntukan atau jalur di Jadwal.`,`Platform usage for track ${issue.platform} is incompatible with ${issue.name}. Change the platform usage or track assignment.`);
  case 'platform-missing':return tr(`Jalur ${issue.platform} untuk ${issue.name} sudah tidak tersedia. Pilih jalur lain di Jadwal.`,`Track ${issue.platform} for ${issue.name} is unavailable. Choose another track in Timetable.`);
  case 'cargo-orders':return tr('Pesanan kargo masih aktif. Pertahankan gerbong barang hingga pesanan selesai.','Cargo orders are still active. Keep a freight car until the orders are complete.');
  case 'slot':return tr('Pilih gerbong dan posisi yang masih tersedia.','Select an available car and position.');
  case 'schedule':return tr('Penumpang sudah menunggu atau waktu terlalu dekat dengan jadwal. Sisakan 84 menit setelah langsir.','Passengers are waiting or the service is too close. Allow 84 minutes after shunting.');
  case 'lead':return tr('Tunggu sampai jalur langsir depo bebas.','Wait for the depot lead to clear.');
  case 'job':return tr(`Bengkel sedang merakit ${issue.name}. Tunggu atau batalkan pekerjaan aktif.`,`The workshop is assembling ${issue.name}. Wait or cancel the active job.`);
  case 'storage':return tr('Jalur simpan penuh untuk unit yang dilepas dari rangkaian. Tambah jalur simpan di Depo & parkir.','Storage is full for units released from the consist. Add a storage track in Depot & parking.');
  case 'parking':return tr('Jalur parkir rangkaian penuh. Tambah jalur parkir di Depo & parkir.','All consist parking tracks are full. Add a parking track in Depot & parking.');
 }
}
