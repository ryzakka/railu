import {action,el} from './presentation-ui';
import {vehiclePreview} from './asset-ui';
import {dialogueCast} from './dialogue-cast';
import {chat,choosePlan,community,heritagePrice,incident,keepsakes,neighbours,orderHeritage,planReward,planTarget,
 type Invitation,type Neighbour,type Occasion,type Plan} from './community';
import {assortment,availableProduct} from './commercial';
import {regionalEvent} from './balancing';
import type {State} from './state';
import type {TextPair} from './task-book';

const names:Record<Occasion,TextPair>={
 festival:['Festival lampion','Lantern festival'],trade:['Pekan niaga','Trade fair'],holiday:['Liburan sekolah','School holidays'],
 queue:['Loket kewalahan','Ticket rush'],fog:['Kabut pagi','Morning fog'],litter:['Peron berserakan','Messy platform'],
};
const invites:Record<Occasion,TextPair>={
 festival:['Anak-anak sudah membuat lampion. Kita siapkan kereta untuk para tamu atau bekal buat mereka?','The children made lanterns. Shall we run trains for the guests or pack them a picnic?'],
 trade:['Kiosku ikut bazar! Bantu aku menjamu pembeli atau urus perjalanan para pedagang, ya?','My stall is joining the fair! Can you help me serve customers or handle the traders’ journeys?'],
 holiday:['Banyak keluarga mengajak anak-anak berlibur. Kita urus perjalanannya atau siapkan camilan?','Families are heading out for the holidays. Can we help with their trips or prepare some snacks?'],
 queue:['Antrean sudah sampai ke pintu. Bisa bantu aku menerbitkan empat tiket lagi?','The line reaches the door. Can you help me issue four more tickets?'],
 fog:['Kabut turun di peron. Yuk, periksa jadwal supaya satu kereta bisa berangkat tepat waktu.','Fog on the platform. Let’s check the timetable and get a train out on time.'],
 litter:['Angin menghamburkan bungkus jajanan. Bisa minta petugas kebersihan membantu?','The wind scattered the snack wrappers. Can we ask the cleaners to help?'],
};
const stories:Record<Neighbour,TextPair[]>={
 ayu:[
  ['Aku selalu bawa dua buku. Satu untuk dibaca, satu lagi untuk dipinjamkan.','I always carry two books. One to read and one to lend.'],
  ['Kemarin ada anak kecil meminjam buku keretaku. Hari ini dia membawakan gambar lokomotif!','A little boy borrowed my train book yesterday. Today he brought me a drawing of a locomotive!'],
  ['Gambarnya kusimpan di halaman pertama. Kapan-kapan, yuk, baca bareng di bangku favoritku.','His drawing is on the first page. Come read with me on my favourite bench sometime.'],
 ],
 ratri:[
  ['Waktu kecil, aku suka menebak kota tujuan dari warna gerbongnya.','As a child I guessed the destination from the colour of the carriages.'],
  ['Ayah dulu menjaga stasiun ini. Setiap sore kami menghitung gerbong dari jendela.','Dad used to look after this station. Every afternoon we counted carriages from the window.'],
  ['Kunci ruang kepala stasiun ini dulu milik Ayah. Sekarang aku percaya kamu bisa menjaganya.','This key to the station office belonged to Dad. I trust you to look after it now.'],
 ],
 bayu:[
  ['Aku hafal suara langkah penumpang terakhir. Selalu lari kecil!','I know the footsteps of the last passenger. Always a little sprint!'],
  ['Ternyata dia mengejar kereta untuk menjemput ibunya di kota sebelah.','Turns out he catches that train to pick up his mother in the next town.'],
  ['Tadi ibunya ikut melambaikan tangan. Rasanya seperti melepas keluarga sendiri.','His mother waved today. Seeing them off felt like saying goodbye to family.'],
 ],
 nisa:[
  ['Aku menyimpan potongan tiket dari hari pertamaku bertugas.','I kept a ticket stub from my first day on the job.'],
  ['Tiket itu salah cetak. Aku gugup sekali waktu antrean pertama datang.','It was a misprint. I was so nervous when the first queue formed.'],
  ['Sekarang tiket itu kutempel di loket. Pengingat bahwa semua orang pernah belajar.','I pinned it to the counter. A reminder that we all start somewhere.'],
 ],
 intan:[
  ['Aku sedang mencoba racikan kopi gula aren untuk teman perjalanan.','I’m testing a palm sugar coffee for the journey.'],
  ['Pak Bayu bilang kurang manis. Bu Ratri malah minta tanpa gula. Susah juga, ya!','Bayu wants it sweeter. Ratri wants no sugar at all. Tricky!'],
  ['Kutemukan caranya. Gula arennya kubungkus terpisah. Coba secangkir, ya!','I figured it out. The palm sugar comes on the side. Try a cup!'],
 ],
 maya:[
  ['Aku menggambar setiap stasiun yang kulewati di buku kecil ini.','I sketch every station I visit in this little book.'],
  ['Kemarin aku lupa menggambar jam stasiun. Aku jadi punya alasan untuk kembali.','I forgot the station clock yesterday. Now I have a reason to come back.'],
  ['Kali ini kugambar kamu juga, berdiri di depan stasiun. Ini salinannya!','This time I drew you outside the station too. Here is your copy!'],
 ],
 damar:[
  ['Ada foto lokomotif uap hijau di bengkel. Namanya Si Embun.','There’s a photo of a green steam engine in my workshop. Her name is Embun.'],
  ['Aku menemukan pelat kuningannya di gudang. Sedikit dipoles, langsung berkilau!','I found her brass plate in the warehouse. A little polish and it shines!'],
  ['Kumpulkan tiga cap acara dan akrab dengan dua warga. Aku bisa menyiapkan Si Embun untuk kamu pesan.','Collect three different stamps and befriend two neighbours. I can prepare Embun for you to order.'],
 ],
};

type Translate=(id:string,en:string)=>string;
export const occasionName=(e:Invitation,tr:Translate)=>tr(...names[e.kind]);
export function objective(e:Invitation,tr:Translate){
 if(e.plan==='shop')return tr('Produk terjual','Products sold');
 if(e.kind==='queue')return tr('Tiket terbit','Tickets issued');
 if(e.kind==='litter')return tr('Sampah dibersihkan','Litter cleaned');
 return tr('Perjalanan tepat waktu','On-time trips');
}
type Tools={
 tr:Translate;refresh:()=>void;go:(route:string)=>void;
 talk:(id:Neighbour,copy:string,happy?:boolean)=>HTMLElement;
 pin:(id:string)=>HTMLElement;
 progress:(label:string,value:number,target:number)=>HTMLElement;
};

export function communityPages(s:State,{tr,refresh,go,talk,pin,progress}:Tools){
 const c=community(s.progress.book!);
 const today=Math.floor(s.minute/1440);
 const hearts=(id:Neighbour)=>{
  const n=c.hearts[id]??0;
  const row=el('span','♥'.repeat(n)+'♡'.repeat(5-n),'town-hearts');
  row.setAttribute('aria-label',n+' / 5');
  return row;
 };
 function invitation(){
  const e=c.event;
  if(!e||e.plan==='pass')return;
  const card=el('article',undefined,'town-ticket');
  card.dataset.kind=e.kind;
  const start=e.from/1440+1,end=e.until/1440;
  const dates=incident(e.kind)?tr('Hari ini','Today'):tr('Hari ','Day ')+start+(start===end?'':'–'+end);
  const header=el('div',undefined,'town-banner');
  header.append(el('strong',occasionName(e,tr)),el('span',dates));
  card.append(header);
  if(e.won){
   card.append(talk(e.host,tr('Berhasil! Lihat senyum mereka. Semua yang menuntaskan kunjungan selama acara mendapat +4 kepuasan.','We did it! Everyone finishing a successful visit during the event gets +4 satisfaction.'),true),hearts(e.host));
   if(c.bonus)card.append(action(tr('Ambil hadiah','Collect reward'),()=>go('book:rewards'),'journal-primary'));
   return card;
  }
  card.append(talk(e.host,tr(...invites[e.kind])));
  const countdown=Math.ceil((e.from>s.minute?e.from-s.minute:e.until-s.minute)/60);
  card.append(el('small',(e.from>s.minute?tr('Mulai dalam ','Starts in '):tr('Berakhir dalam ','Ends in '))+countdown+tr(' jam gim',' game hours')));
  const offer=s.regional.offers.find(o=>o.specialEvent?.eventId===e.kind&&o.expiresAt>s.minute);
  if(!e.plan){
   const info=el('details');
   const region=regionalEvent(start);
   info.append(el('summary',tr('Tanya lebih lanjut','Ask for details')));
   if(region)info.append(el('p',region.cities.join(', ')+tr(' · Permintaan +',' · Demand +')+Math.round((region.multiplier-1)*100)+'%'));
   info.append(el('p',tr('Hanya aktivitas selama acara yang dihitung. Sukses memberi satu cap, dua hati dan +4 kepuasan untuk sisa acara. Melewatkan acara bebas penalti.','Only activity during the event counts. Earn a stamp, two hearts and +4 satisfaction for the rest of the event. No penalty for skipping.')));
   card.append(info);
   const options:Plan[]=incident(e.kind)?['help']:['rail','shop'];
   for(const plan of options){
    const row={...e,plan};
    const label=plan==='rail'?tr('Jalankan kereta','Run trains'):plan==='shop'?tr('Siapkan toko','Stock shops'):tr('Bantu sekarang','Help now');
    const button=action(label,()=>{if(choosePlan(s,plan))refresh();},'town-choice');
    button.append(el('small',objective(row,tr)+' × '+planTarget(row,plan)+' · +'+planReward(row)));
    card.append(button);
   }
   card.append(action(tr('Lewati acara','Skip event'),()=>{if(choosePlan(s,'pass'))refresh();}));
  }else{
   card.append(progress(objective(e,tr),e.value??0,e.goal!),el('small','+'+planReward(e)+' · ♥ +2'));
   if(e.plan==='shop'){
    const empty=Object.values(s.commerce.shops).filter(shop=>shop.open!==shop.close&&!assortment[shop.kind].some(sku=>availableProduct(shop,sku))).length;
    if(empty)card.append(el('p',empty+tr(' toko kehabisan produk. Periksa stok dan porter sebelum mempercepat waktu.',' shops out of stock. Check supplies and porters before skipping time.')));
   }
   if(e.plan==='rail'&&offer)card.append(action(tr('Kereta acara','Event train'),()=>go('region:offer:'+offer.id)));
   const [copy,route]=e.plan==='shop'?[tr('Pesan stok','Order supplies'),'commerce:needs']:
    e.kind==='queue'?[tr('Bantu loket','Help ticket office'),'build:ticket-machine']:
    e.kind==='litter'?[tr('Petugas','Staff'),'staff:0']:[tr('Atur jadwal','Timetable'),'rail:schedule'];
   card.append(action(copy,()=>go(route),'journal-primary'),pin('event'));
   if(e.from>s.minute)card.append(action(tr('Ke awal acara »','Skip to start »'),()=>go('time:occasion')));
  }
  return card;
 }
 function friends(){
  const list=el('div',undefined,'town-friends');
  for(const id of neighbours){
   const row=c.chats[id];
   const chapter=row?.chapter??0;
   const done=chapter===3||row?.day===today;
   const card=el('article');
   const person=dialogueCast[id];
   const copy=chapter?tr(...stories[id][chapter-1]):tr(...person.role);
   card.append(talk(id,copy,(c.hearts[id]??0)>=3),hearts(id));
   if(!done)card.append(action(chapter?tr('Lanjut mengobrol','Continue chat'):tr('Sapa','Say hello'),()=>{if(chat(s,id))refresh();},'journal-primary'));
   else card.append(el('small',chapter===3?tr('Cerita selesai','Story complete'):tr('Sambung besok','Return tomorrow')));
   list.append(card);
  }
  return list;
 }
 function collection(){
  const box=el('article',undefined,'town-album');
  const rewards=keepsakes(c);
  const strip=el('div',undefined,'town-stamps');
  for(const kind of Object.keys(names) as Occasion[]){
   const stamp=el('span',tr(...names[kind]));
   stamp.dataset.earned=String(c.stamps.includes(kind));
   strip.append(stamp);
  }
  box.append(el('h3',tr('Kenangan stasiun','Station memories')),strip);
  box.append(progress(tr('Cap berbeda','Different stamps'),c.stamps.length,3),progress(tr('Sahabat dengan 3 hati','Friends with 3 hearts'),rewards.friends,2));
  box.append(el('p',tr('Satu cap membuka umbul-umbul. Dua sahabat membuka taman bunga.','One stamp unlocks pennants. Two friends unlock a flower garden.')));
  if(rewards.flags||rewards.garden)box.append(action(c.decor===false?tr('Pasang dekorasi','Show decor'):tr('Simpan dekorasi','Hide decor'),()=>{c.decor=c.decor===false;refresh();}));
  const train=el('div',undefined,'town-heritage');
  train.append(vehiclePreview('steam_heritage','green_gold',true),el('strong','Si Embun'));
  box.append(train);
  if(c.specialUnit!==undefined&&!s.rail.units?.some(u=>u.id===c.specialUnit)){
   box.append(el('small',tr('Sudah dikoleksi · lokomotif telah dijual','Collected · locomotive sold')));
  }else if(c.specialUnit!==undefined)box.append(action(tr('Lihat depo','View depot')+' · #'+c.specialUnit,()=>go('rail:inventory')));
  else if(rewards.train){
   const feedback=el('p');
   const buy=action(tr('Pesan edisi khusus · ','Order special edition · ')+heritagePrice,()=>{
    if(orderHeritage(s))refresh();
    else feedback.textContent=tr('Periksa saldo, ruang depo, dan pekerjaan bengkel.','Check funds, depot space and workshop jobs.');
   },'journal-primary');
   box.append(buy,feedback);
  }else box.append(el('small',tr('Penuhi kedua target untuk memesan lokomotif edisi khusus.','Meet both goals to order this special locomotive.')));
  return box;
 }
 function recap(){
  const r=c.lastResult;
  if(!r)return;
  return el('p',tr('Hari ','Day ')+r.day+' · '+tr(...names[r.kind])+' · '+(r.won?tr('Berhasil','Completed'):tr('Waktu habis','Time ran out')),'town-recap');
 }
 return {invitation,friends,collection,recap};
}
