import {catalog} from './catalog.ts';
import {recentDepartures} from './departure-report.ts';
import {secondDailyContractRoute} from './station-grants.ts';
import {dialogueCast} from './dialogue-cast.ts';
import {campaignChapters} from './progression.ts';
import {busiestTicketQueue,firstContractTripCompleted,openingCatalogRoute} from './opening-mission.ts';
import type {Passenger} from './passengers.ts';
import type {State} from './state.ts';

type Speaker = keyof typeof dialogueCast;
type Localized = readonly [id:string,en:string];
type DialogueLine = { speaker:Speaker; pose?:string; copy:Localized };

export type StationDialogue = {
  id:string;
  lines:readonly DialogueLine[];
  action?:{label:Localized;route:string};
};

type Milestone = StationDialogue & { reached:(state:State)=>boolean; route?:(state:State)=>string };

export const firstTrainBriefing:StationDialogue={
  id:'opening-briefing',
  lines:[{speaker:'ratri',pose:'smile',copy:[
    'Selamat datang, Manajer! Target kita hari ini sederhana: layani kereta penumpang pertama. Pilih kontrak pengumpan. Operator akan menyediakan kereta dan awaknya.',
    'Welcome, Manager! Today’s goal is simple: serve our first passenger train. Choose a feeder contract. The operator will supply the train and crew.',
  ]}],
  action:{label:['Pilih kontrak','Choose contract'],route:openingCatalogRoute},
};

const milestones:readonly Milestone[] = [
  {
    id:'first-trip',
    reached:firstContractTripCompleted,
    lines:[
      {speaker:'bayu',copy:['Peron sudah kosong. Layanan kita tercatat di riwayat perjalanan.','The platform is clear. Our service is on the books.']},
      {speaker:'nisa',copy:['Saat kereta berikutnya datang, perhatikan antrean loket. Kalau mulai padat, buka Informasi untuk melihat loket mana yang perlu dibantu.','Watch the ticket line when the next train comes in. If it gets busy, open Information to see which counter needs help.']},
      {speaker:'ratri',pose:'smile',copy:['Bagus. Jalankan dua kontrak harian, masing-masing dengan satu perjalanan tepat waktu. Setelah 100 penumpang naik atau turun, kita mendapat bantuan renovasi 3.000 koin.','Well done. Run two daily contracts, each with an on-time trip. Once 100 passengers have boarded or alighted, we’ll earn a 3,000-coin renovation grant.']},
    ],
    action:{label:['Lanjutkan ke kontrak harian','Continue to daily contracts'],route:'progress:0'},
    route:secondDailyContractRoute,
  },
  {
    id:'ticket-queue-help',
    reached:s=>s.progress.level<=2&&firstContractTripCompleted(s)&&s.money>=catalog.ticketMachine.cost&&
      !s.items.some(item=>item.kind==='ticketMachine')&&
      ((busiestTicketQueue(s)?.count??0)>=3||recentDepartures(s.rail,s.minute).some(report=>(report.misses.ticket_queue??0)>=3)),
    lines:[{speaker:'nisa',copy:[
      `Antrean loket mulai padat. Mesin tiket seharga ${catalog.ticketMachine.cost} koin bisa melayani sebagian penumpang. Setelah kereta berikutnya berangkat, buka kartu di peta dan bandingkan jumlah yang berhasil naik.`,
      `The ticket line is getting busy. A ${catalog.ticketMachine.cost}-coin ticket machine can serve some of those passengers. After the next departure, open the map card and compare how many passengers boarded.`,
    ]}],
    action:{label:['Tempatkan mesin tiket','Place a ticket machine'],route:'build:ticket-machine'},
  },
  {
    id:'first-renovation',
    reached:s=>s.progress.level>=2,
    lines:[
      {speaker:'ratri',pose:'smile',copy:['Renovasi pertama selesai! Kita sudah siap melayani lebih banyak tujuan. Kita bisa membuka layanan Komuter Lokal untuk perjalanan siang dan sore.','Our first renovation is complete! We’re ready to serve more destinations. We can now run Local Commuter services in the afternoon and evening.']},
      {speaker:'sari',copy:['Kalau kontrak lokalnya punya dua jendela, atur keduanya agar tidak berbenturan dengan layanan pengumpan.','If the local contract has two windows, schedule both around the feeder service.']},
    ],
    action:{label:['Lihat rute Komuter Lokal','View Local Commuter route'],route:'region:1:commuter'},
  },
  {
    id:'first-locomotive',
    reached:s=>s.rail.units?.some(u=>u.kind==='loco')===true||s.rail.fleet.length>0,
    lines:[
      {speaker:'damar',pose:'surprised',copy:['Lokomotif pertama milik kita! Cek pengirimannya di depo, lalu siapkan gerbong sebelum merakit rangkaian.','Our first locomotive! Check its delivery at the depot, then get the carriages ready before assembling the train.']},
      {speaker:'lestari',copy:['Setelah rangkaian siap, tugaskan masinis dan pilih jam perjalanan yang cocok dengan peron.','Once the train is ready, assign a driver and choose a service time that works with the platform.']},
    ],
  },
  {
    id:'first-owned-trip',
    reached:s=>(s.rail.routeDays??[]).some(r=>r.completed>0&&r.fleetId!==undefined),
    lines:[
      {speaker:'lestari',copy:['Rangkaian kita sendiri sudah menuntaskan perjalanan pertamanya. Cek catatan perjalanan untuk melihat biaya dan hasilnya.','Our own train has finished its first trip. Check the trip record for its costs and earnings.']},
    ],
  },
  {
    id:'first-freight',
    reached:s=>s.regional.manifests.some(m=>m.status==='handled')||s.regional.contracts.some(c=>(c.performance?.handledCargoUnits??0)>0),
    lines:[
      {speaker:'joko',pose:'delighted',copy:['Manifest pertama selesai ditangani! Periksa laporan kontrak untuk melihat biaya dan pendapatan penanganannya.','Our first manifest has been handled! Check the contract report for handling costs and revenue.']},
    ],
  },
  {
    id:'campaign-complete',
    reached:s=>(s.progress.campaign?.completedStages??0)>=campaignChapters.length,
    lines:[
      {speaker:'ratri',pose:'smile',copy:['Dari stasiun perintis sampai Terminal Nasional. Kamu sudah menuntaskan kampanye ini. Sekarang arah stasiun sepenuhnya di tanganmu!','From a pioneer station to the National Terminal. You’ve finished the campaign. Where the station goes next is up to you!']},
    ],
  },
];

export function stationDialogueQueue(initial:State){
  // A loaded station begins at its existing milestones and never replays them.
  const observed=new Set(milestones.filter(scene=>scene.reached(initial)).map(scene=>scene.id));
  const pending:StationDialogue[]=[];
  return {
    observe(state:State){
      for(const scene of milestones){
        if(observed.has(scene.id)||!scene.reached(state))continue;
        observed.add(scene.id);
        if(scene.route&&scene.action){
          const route=scene.route(state);
          const label=route==='progress:0'?['Lihat bantuan renovasi','View renovation grant'] as const:scene.action.label;
          pending.push({...scene,action:{label,route}});
        }else pending.push(scene);
      }
    },
    next(){return pending.shift();},
  };
}

const passengerScenes:Partial<Record<Passenger['appearance'],Speaker>>={
  student_girl:'ayu',university_woman:'ayu',elder_woman:'sri',
  tourist_woman:'maya',photographer_woman:'maya',commuter_man:'arman',office_man:'arman',
};
const passengerReactions:Partial<Record<Speaker,Passenger['emotion']>>={
  ayu:'ticket_need',sri:'seat_need',maya:'delighted',arman:'delighted',
};

export function passengerDialogue(p:Passenger):StationDialogue|undefined {
  const speaker=passengerScenes[p.appearance];
  if(!speaker)return;
  const cast=dialogueCast[speaker];
  const pose=passengerReactions[speaker]===p.emotion?cast.poses[1]?.key:undefined;
  return {id:'passenger',lines:[{speaker,pose,copy:cast.advice}]};
}
