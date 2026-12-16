import {prepareIcons} from './interface-icons.ts';
import type {GraphicsMode} from './graphics-theme';
import {missedCount,occurrenceKey,recentDepartures} from './departure-report.ts';
import {busiestTicketQueue,firstContractTripCompleted} from './opening-mission.ts';
// RC7: UI preferences are device-local and deliberately independent of cloud saves.
import {purchaseNeeds} from './commercial.ts';
import {binCapacity} from './employees.ts';
import type {State} from './state.ts';
export type Preferences={graphics:GraphicsMode;music:boolean;effects:boolean;volume:number;weather:boolean;motion:boolean;largeText:boolean;keyboard:boolean;tutorial:boolean};
export const defaults:Preferences={graphics:'classic',music:false,effects:false,volume:40,weather:true,motion:true,largeText:false,keyboard:true,tutorial:false};
export function normalizePreferences(raw:unknown):Preferences{const r=raw&&typeof raw==='object'?raw as Record<string,unknown>:{};const p={...defaults};if(r.graphics==='refined')p.graphics=r.graphics;for(const k of ['music','effects','weather','motion','largeText','keyboard','tutorial'] as const)if(typeof r[k]==='boolean')p[k]=r[k];if(typeof r.volume==='number'&&Number.isFinite(r.volume))p.volume=Math.min(100,Math.max(0,Math.round(r.volume)));return p;}
export function readPreferences(){try{return normalizePreferences(JSON.parse(localStorage.getItem('rail-u-experience')??'null'));}catch{return {...defaults};}}
export const preferences=readPreferences();
export function savePreferences(){try{localStorage.setItem('rail-u-experience',JSON.stringify(preferences));}catch{/* private browsing */}applyPreferences();}
export function applyPreferences(){
 const root=document.documentElement;
 root.dataset.graphics=preferences.graphics;
 if(preferences.graphics==='refined')void prepareIcons();
 root.classList.toggle('rail-large-text',preferences.largeText);
 root.classList.toggle('rail-reduced-motion',!preferences.motion);
}
export function catalogMatches(name:string,category:string,query:string,filter:string){return (filter==='all'||category===filter)&&name.toLocaleLowerCase().includes(query.trim().toLocaleLowerCase());}
export function alerts(s:State){
 const result:{id:string;count:number;route?:string}[]=[];
 if(s.progress.weather!=='clear')result.push({id:s.progress.weather,count:1});
 const reports=recentDepartures(s.rail,s.minute);
 const withMisses=reports.filter(report=>missedCount(report)>0);
 const disruptions=reports.filter(report=>report.delay!==0);
 const route=(report:typeof reports[number])=>`departures:${occurrenceKey(report.serviceId,report.scheduled)}`;
 if(withMisses.length)result.push({id:'missed',count:withMisses.reduce((sum,report)=>sum+missedCount(report),0),route:route(withMisses[0])});
 if(disruptions.length)result.push({id:'disruption',count:disruptions.length,route:route(disruptions[0])});
 const queue=firstContractTripCompleted(s)?busiestTicketQueue(s):undefined;
 if(queue&&queue.count>=3)result.push({id:'queue',count:queue.count,route:`queue:${queue.counter}`});
 const full=s.items.filter(a=>binCapacity(a.kind)>0&&(s.staff.bins?.[a.id]??0)>=binCapacity(a.kind)).length;
 if(full)result.push({id:'bins',count:full});
 const shortage=Object.keys(purchaseNeeds(s.commerce,s.regional.cargoOrders)).length;
 if(shortage)result.push({id:'stock',count:shortage});
 if(s.money<500)result.push({id:'funds',count:Math.floor(s.money)});
 return result;
}
export const tutorialSteps=[
 {icon:'map',id:['Kenali stasiun','Geser peta dengan mouse atau satu jari. Gunakan scroll atau cubit untuk zoom. Tombol peta memusatkan kamera.'],en:['Explore your station','Drag with your mouse or one finger. Scroll or pinch to zoom. Use the map controls to recenter the camera.']},
 {icon:'clock',id:['Atur waktu','Gunakan tombol jeda dan 1×–5×. Waktu hanya berjalan saat permainan aktif. Waktu dijeda saat membangun atau menyunting jadwal.'],en:['Control time','Use pause and 1×–5×. Time advances only while playing. Building and editing a timetable pause the simulation.']},
 {icon:'upgrade',id:['Mulai dari stasiun perintis','Stasiun sudah memiliki loket, kafe, dan minimarket beserta stok pembuka sederhana. Kamu tidak perlu membangun semuanya lagi. Langkah pertama adalah menerima kontrak operator.'],en:['Begin as a pioneer station','Your station already has a ticket counter, cafe, and market with a small opening stock. You do not need to rebuild the basics. Your first step is accepting an operator contract.']},
 {icon:'route',id:['Terima kontrak penumpang','Buka Tugas → Kontrak. Mulailah dengan layanan pengumpan yang sederhana. Setelah layanan pertama berjalan, slot kontrak kedua dapat dipakai untuk menambah perjalanan dan menjaga pendapatan.'],en:['Accept a passenger contract','Open Development → Contracts. Start with a simple feeder service. Once it is running, use your second contract slot to add trips and stabilize income.']},
 {icon:'schedule',id:['Atur jadwal layanan','Kontrak yang diterima belum otomatis berjalan. Tentukan waktu, jalur, dan durasi berhenti. Jika kontrak memiliki beberapa jendela layanan, buat jadwal untuk semuanya. Kereta dan awak disediakan operator.'],en:['Schedule the service','An accepted contract does not start automatically. Set the time, track, and dwell duration. If a contract has multiple service windows, schedule every one. The operator provides the train and crew.']},
 {icon:'check',id:['Bangun reputasi layanan','Selesaikan lima perjalanan kontrak dan jaga ketepatan waktu. Aktivitas penumpang membantu membuka renovasi pertama. Klaim hadiah misi Awal Perjalanan saat tersedia, dan perpanjang atau ganti kontrak sebelum masa berlakunya habis.'],en:['Build a reliable service record','Complete five contract trips and stay on time. Passenger activity helps unlock your first renovation. Claim the First Journey mission reward when available, and renew or replace contracts before they expire.']},
 {icon:'shop',id:['Kembangkan bisnis stasiun','Kafe dan minimarket sudah memiliki stok awal, tetapi persediaannya terbatas. Pesan ulang saat stok habis agar pelanggan tetap datang. Setelah jaringan lokal terbentuk, kembangkan toko dan bisnis menjadi bagian penting sebelum naik ke tingkat 3.'],en:['Grow the station business','The cafe and market have a small opening stock, but supplies are limited. Reorder when stock runs out to keep customers coming. After establishing local services, expand shops as retail becomes important before level 3.']},
 {icon:'train',id:['Bangun operator mandiri','Setelah bisnis stasiun berkembang, siapkan depo, beli lokomotif dan dua gerbong, rekrut masinis, lalu jalankan lima perjalanan dengan kereta sendiri.'],en:['Become an independent operator','Once the station business is established, prepare a depot, buy a locomotive and two carriages, hire a driver, then complete five trips with your own train.']},
 {icon:'bag',id:['Jalur logistik bersifat opsional','Kontrak barang, manifest, gudang, dan pengiriman membuka peluang bisnis tambahan. Jalur ini tidak wajib untuk mencapai Terminal Nasional.'],en:['Freight is an optional branch','Freight contracts, manifests, warehouses, and deliveries offer another business path. This branch is not required to reach the National Terminal.']},
 {icon:'save',id:['Simpan dan terus berkembang','Kampanye utama berlanjut dari Simpul Regional hingga Terminal Nasional. Pantau pendapatan dan biaya agar ekspansi tetap sehat. Setelah selesai, kamu bebas mengembangkan sandbox.'],en:['Save and keep growing','The main campaign continues from Regional Hub to National Terminal. Monitor income and costs to keep expansion healthy. After completion, you remain free to develop the sandbox.']}
] as const;
let music:HTMLAudioElement|undefined, audio:AudioContext|undefined;
export function syncAudio(){if(typeof document==='undefined')return;if(!preferences.music||document.hidden){music?.pause();return;}if(!music){music=new Audio('./audio/rail-u-theme.wav');music.loop=true;music.preload='none';}music.volume=preferences.volume/100*.55;void music.play().catch(()=>{});}
export function clickSound(){if(!preferences.effects||!preferences.volume)return;try{audio??=new AudioContext();void audio.resume().catch(()=>{});const o=audio.createOscillator(),g=audio.createGain(),t=audio.currentTime;o.type='sine';o.frequency.setValueAtTime(680,t);o.frequency.exponentialRampToValueAtTime(420,t+.07);g.gain.setValueAtTime(.045*preferences.volume/100,t);g.gain.exponentialRampToValueAtTime(.0001,t+.09);o.connect(g).connect(audio.destination);o.start(t);o.stop(t+.1);}catch{/* audio optional */}}

// Short synthesized cues share the player's effects and volume settings.
export function stationCue(kind:'reward'|'departure'){
 if(!preferences.effects||!preferences.volume||document.hidden)return;
 try{
  audio??=new AudioContext();
  void audio.resume().catch(()=>{});
  const frequencies=kind==='reward'?[523,659,784,1047]:[784,988];
  for(const [index,hz] of frequencies.entries()){
   const tone=audio.createOscillator(),gain=audio.createGain();
   const at=audio.currentTime+index*(kind==='reward'?.085:.025);
   const duration=kind==='reward'?.32:.75;
   tone.frequency.setValueAtTime(hz,at);
   if(kind==='departure')tone.frequency.linearRampToValueAtTime(hz*.95,at+duration);
   gain.gain.setValueAtTime(0,at);
   gain.gain.linearRampToValueAtTime(.065*preferences.volume/100,at+.035);
   gain.gain.exponentialRampToValueAtTime(.0001,at+duration);
   tone.connect(gain).connect(audio.destination);
   tone.start(at);
   tone.stop(at+duration);
  }
 }catch{/* Audio is optional. */}
}

// Reuse the audio context unlocked by game controls.
export function effectsContext(){
 if(!preferences.effects||!preferences.volume||document.hidden)return;
 try{
  audio??=new AudioContext();
  if(audio.state==='suspended')void audio.resume().catch(()=>{});
  return audio;
 }catch{return;}
}
