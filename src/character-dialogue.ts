import type {State} from './state.ts';
// Advisory dialogue only: no choices alter station state or grant rewards.
const tips:Record<string,[string,string]>={
 passengers:['Periksa jadwal dan siapkan jalur ke peron agar penumpang tidak tertinggal.','Check the timetable and keep the platform route clear.'],
 staff:['Pertahankan shift yang cukup untuk loket dan akses pelayanan.','Keep enough staff on shift for counters and services.'],
 maintenance:['Sediakan tempat sampah dan petugas kebersihan di zona yang ramai.','Provide bins and cleaners in busy zones.'],
 operations:['Pastikan rangkaian muat di peron dan jalur tersedia sebelum kedatangan.','Make sure the consist fits the platform and its track is available.'],
 retail:['Isi stok dari gudang sebelum toko dibuka dan sesuaikan harga dengan anggaran pelanggan.','Stock shops from the warehouse before opening and set prices customers can afford.'],
 services:['Penugasan staf baru efektif setelah petugas tiba di fasilitas.','Staff assignments become effective when the employee reaches the facility.'],
 commuters:['Jadwal yang berdekatan membagi permintaan perjalanan; perhatikan jam sibuk.','Closely spaced services share demand; watch peak hours.'],
 family:['Bangku dan jalur pejalan kaki yang lapang membantu keluarga menunggu dengan nyaman.','Seats and clear walkways help families wait comfortably.'],
 students:['Perjalanan kelas ekonomi memberi pilihan bagi penumpang dengan anggaran terbatas.','Economy class offers a choice for passengers on a budget.'],
 tourists:['Festival dan liburan regional meningkatkan permintaan ke tujuan tertentu.','Regional festivals and holidays increase demand to selected destinations.'],
 business:['Bandingkan pendapatan, biaya operasional dan persediaan sebelum memperluas usaha.','Compare revenue, operating costs and inventory before expanding.'],
 government:['Perkembangan stasiun bergantung pada modal dan jumlah penumpang; sisakan dana operasional.','Station growth requires funds and passengers; keep an operating reserve.'],
 partners:['Gunakan mode konstruksi untuk membangun dan menguji akses antar fasilitas.','Use construction mode to build and check access between facilities.'],
 railway:['Gunakan bengkel untuk mengatur komposisi armada sebelum menugaskan jadwal.','Use the workshop to configure consists before assigning services.'],
 artists:['Ruang tunggu dan toko memberi penumpang tempat beraktivitas sambil menunggu.','Waiting areas and shops give passengers things to do before departure.'],
 celebrities:['Informasi perjalanan yang jelas dan pelayanan yang baik membantu kenyamanan semua tamu.','Clear travel information and good service help all guests.'],
 events:['Periksa agenda tujuh hari ke depan sebelum menambah perjalanan.','Check the next seven days of events before adding services.'],
 special_guests:['Tema arsitektur dan dekorasi dapat memberikan identitas tersendiri pada stasiun.','Architecture themes and decorations can give the station its own identity.'],
 vip:['Bangku premium memberi kenyamanan tambahan; layanan tetap dapat dinikmati tanpa tiket khusus.','Premium benches offer added comfort without a special ticket.'],
};
const specific:Record<string,[string,string]>={
 ticket_clerk:['Loket tambahan membutuhkan petugas loket yang ditugaskan.','An additional ticket counter needs an assigned ticket clerk.'],
 cleaner:tips.maintenance,
 cafe_barista:['Kopi dan teh memerlukan bahan baku serta waktu produksi.','Coffee and tea require ingredients and preparation time.'],
 bakery_clerk:['Pesan tepung dari pemasok, lalu kirim ke toko sebelum produksi roti.','Order flour and deliver it to the bakery before making bread.'],
 minimarket_cashier:['Stok air, susu, dan camilan memenuhi kebutuhan penumpang.','Water, milk and snacks meet passenger needs.'],
 newsstand_clerk:['Koran dan buku dijual langsung dari persediaan.','Newspapers and books sell directly from stock.'],
 rolling_stock_technician:['Rangkaian yang sedang aktif tidak dapat dirakit ulang.','Active consists cannot be reassembled.'],
 dispatcher:['Jalur dapat ditahan untuk kedatangan tanpa menghentikan kereta yang sudah berada di sana.','Arrivals can be held without stopping a train already at the platform.'],
 analyst_f:['Laba operasional masih berupa estimasi berdasarkan harga pokok standar.','Operating profit is an estimate based on standard product costs.'],
};
export function characterDialogue(p:{key:string,group:string,advice?:readonly [string,string]},lang:string,s?:State){const id=lang==='id',i=id?0:1;const advice=(p.advice??specific[p.key]??tips[p.group]??tips.staff)[i];let context='';if(s){if(['business','government','partners'].includes(p.group))context=(id?'Saldo stasiun: ':'Station funds: ')+Math.floor(s.money).toLocaleString(id?'id-ID':'en-US');else if(['operations','railway','events','commuters'].includes(p.group))context=(id?'Jumlah jalur: ':'Tracks: ')+s.rail.lanes.length;else if(p.group==='maintenance')context=(id?'Sampah di lantai: ':'Floor litter: ')+s.staff.litter.length;else if(p.group==='retail')context=(id?'Fasilitas niaga: ':'Retail facilities: ')+Object.keys(s.commerce.shops).length;else context=(id?'Penumpang di stasiun: ':'Passengers at station: ')+s.passengers.people.length;}return {advice,context};}
