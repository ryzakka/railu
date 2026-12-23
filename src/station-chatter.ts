import type Phaser from 'phaser';
import type {State} from './state';
import type {Employee} from './employees';
import type {Passenger} from './passengers';

type Line = readonly [string, string];
const thoughts:Partial<Record<Passenger['emotion'],Line>>={
  thirst:['Haus juga, ya…','I could use a drink…'],
  hunger:['Cari camilan dulu!','Time for a snack!'],
  delighted:['Asyik sekali!','What a lovely trip!'],
  angry:['Aduh, lama banget…','This is taking ages…'],
  seat_need:['Ada kursi kosong?','Any free seats?'],
  sold_out:['Yah, sudah habis…','Oh, sold out…'],
  ticket_need:['Loket di mana, ya?','Where’s the ticket office?'],
  boarding:['Ayo, naik!','All aboard!'],
  alighting:['Akhirnya sampai!','We’re here!'],
};

function passengerLine(p:Passenger):Line|undefined{
  if(p.regular!==undefined&&p.phase==='wait')return [
   ['Semoga bengkel ramai hari ini!','Hope the bicycle shop is busy!'],
   ['Sudut yang bagus untuk sketsa.','A good spot for sketching.'],
   ['Cucu saya pasti sudah menunggu.','My grandchild must be waiting.'],
  ][p.regular] as [string,string];
  if(p.companion?.met&&p.phase==='platform')return p.companion.group==='school'?
   ['Besok bareng lagi, ya!','Same train tomorrow?']:['Foto dulu, yuk!','Let’s take a picture!'];
  if(p.family&&p.phase!=='exit'&&!p.family.soldOut){
   if(p.seated)return ['Duduk di sini, ya!','Let’s sit here!'];
   if(p.phase==='ticket'&&p.family.role==='parent')return ['Dua tiket, ya.','Two tickets, please.'];
   if(p.phase==='platform')return p.family.role==='child'?['Itu kereta kita?','Is that our train?']:['Kita naik bersama, ya.','Let’s board together.'];
  }
  if(p.phase==='wait'||p.phase==='platform'){
   if(p.appearance.startsWith('student'))return ['Semoga keburu bel…','Hope I beat the bell…'];
   if(p.appearance.startsWith('photographer'))return ['Pas untuk difoto!','Perfect shot!'];
   if(p.appearance.startsWith('commuter'))return p.scheduled%1440<720?['Ada rapat pagi…','Morning meeting…']:['Pulang juga!','Home at last!'];
   if(p.appearance.startsWith('elder')&&p.seated)return ['Enak duduk di sini.','Such a nice seat.'];
  }
  if(thoughts[p.emotion])return thoughts[p.emotion];
  if(p.seated)return ['Duduk sebentar…','A little rest…'];
  if(p.phase==='shop')return ['Beli apa, ya?','What shall I get?'];
  if(p.phase==='platform')return ['Ke peron dulu.','Off to the platform.'];
}

function staffLine(e:Employee):Line|undefined{
  if(!e.active||e.resting)return;
  if(e.activity==='carry')return ['Permisi, barang lewat!','Delivery coming through!'];
  if(e.activity==='clean')return ['Biar saya bersihkan!','I’ll tidy up!'];
  if(e.activity==='patrol')return ['Keliling dulu…','Making the rounds…'];
  if(e.activity==='travel')return ['Saatnya bertugas!','Time for my shift!'];
  if(e.role==='driver'&&e.ready)return ['Siap berangkat.','Ready to depart.'];
  if(e.role==='workshop'&&e.activity==='service')return ['Periksa sambungan…','Checking couplers…'];
  if(e.role==='platform'&&e.ready)return ['Hati-hati di tepi peron.','Mind the platform edge.'];
  if(e.activity!=='service')return;
  if(e.role==='ticket')return ['Mau ke mana?','Where to?'];
  if(e.role==='cashier')return ['Silakan mampir!','Come on in!'];
  if(e.role==='cook')return ['Harum, ya?','Smells good!'];
}

// One short aside at a time. Follow the rendered actor, including between simulation ticks.
export function stationChatter(world:HTMLElement,tr:(id:string,en:string)=>string){
  const bubble=document.createElement('div');
  bubble.className='station-chatter';
  bubble.setAttribute('aria-hidden','true');
  bubble.hidden=true;
  world.append(bubble);
  let speaker:Phaser.GameObjects.Sprite|undefined;
  let lastLine='';
  let nextAt=1800;
  let hideAt=0;

  return function draw(
    state:State, camera:Phaser.Cameras.Scene2D.Camera, time:number, enabled:boolean,
    people:ReadonlyMap<number,{sprite:Phaser.GameObjects.Sprite}>,
    staff:ReadonlyMap<number,{image:Phaser.GameObjects.Sprite}>,
  ){
    if(!enabled||time>=hideAt||!speaker?.active){
      bubble.hidden=true;
      speaker=undefined;
    }
    if(!enabled)return;
    const screenX=(x:number)=>(x-camera.midPoint.x)*camera.zoom+camera.width/2;
    const screenY=(y:number)=>(y-camera.midPoint.y)*camera.zoom+camera.height/2;
    if(time>=nextAt){
      const say=(actor:Phaser.GameObjects.Sprite|undefined,line?:Line)=>{
        if(!actor||!line||actor.alpha<.8||line[0]===lastLine)return false;
        const x=screenX(actor.x), y=screenY(actor.y-26);
        if(x<90||x>camera.width-90||y<44||y>camera.height-36)return false;
        speaker=actor;
        lastLine=line[0];
        bubble.textContent=tr(...line);
        hideAt=time+2800;
        return true;
      };
      const guests=()=>state.passengers.people.some(p=>say(people.get(p.id)?.sprite,passengerLine(p)));
      const team=()=>state.staff.employees.some(e=>say(staff.get(e.id)?.image,staffLine(e)));
      const spoke=Math.floor(time/10500)%2?team()||guests():guests()||team();
      nextAt=time+(spoke?10500:1800);
    }
    if(!speaker)return;
    const x=screenX(speaker.x),y=screenY(speaker.y-26);
    bubble.hidden=x<75||x>camera.width-75||y<36||y>camera.height-30;
    bubble.style.left=Math.round(x)+'px';
    bubble.style.top=Math.round(y)+'px';
  };
}
