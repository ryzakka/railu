import type {Passenger} from './passengers.ts';
import type {State} from './state.ts';
import type Phaser from 'phaser';

export function arrivalMode(p:Passenger){
 if(p.feeder)return ['Angkot','Minibus'];
 if(p.kind==='transit'||p.kind==='arrival')return ['Kereta','Train'];
 if(p.family)return ['Diantar keluarga','Family drop-off'];
 return [['Jalan kaki','Walking'],['Taksi','Taxi'],['Bus kota','City bus'],['Mobil pribadi','Private car']][p.id%4];
}
export function pastime(p:Passenger){
 if(p.walked||p.phase!=='wait'||p.family||p.companion?.met)return;
 if(p.seated&&p.fatigue>65)return 'nap';
 if(p.seated&&p.id%5===1)return 'charge';
 if(!p.seated&&/photographer|tourist/.test(p.appearance))return 'photo';
}
export function routine(p:Passenger,minute:number){
 if(p.vehicle&&minute<p.spawned+4)return ['Berjalan dari halte','Walking from the kerb'];
 if(p.missAt!==undefined)return ['Kecewa tertinggal','Disappointed after missing the train'];
 if(p.phase==='ticket'&&minute-(p.queueSince??p.spawned)>12)return ['Melirik jam di antrean','Checking the time in line'];
 if(p.neighbour)return p.phase==='exit'?['Pulang','Going home']:['Menunggu jemputan','Waiting for a lift'];
 if(p.visit?.kind==='prayerRoom')return ['Ke musala','Visiting the prayer room'];
 if(p.visit?.kind==='atm')return ['Menarik uang','Withdrawing cash'];
 if(p.visit?.kind==='clinic')return ['Berobat','Receiving care'];
 if(p.visit?.kind==='lounge')return ['Beristirahat di lounge','Relaxing in the lounge'];
 if(p.visit)return p.visit.retrieve?['Mengambil titipan','Collecting bags']:['Menitipkan barang','Storing bags'];
 const task=pastime(p);
 if(task==='nap')return ['Tertidur sebentar','Napping'];
 if(task==='charge')return ['Mengisi daya ponsel','Charging a phone'];
 if(task==='photo')return ['Memotret stasiun','Taking a photo'];
 if(p.experienceFlags?.preferEarly&&p.ticket&&p.phase==='wait')return ['Lebih awal ke peron','Heading to the platform early'];
 if(p.retried&&p.phase==='ticket')return ['Menunggu kereta pengganti','Waiting for another train'];
 if(p.phase==='dining')return ['Makan di meja','Having a meal'];
 if(p.phase==='platform'&&!p.path.length&&p.goal&&(p.goal.x!==p.pos.x||p.goal.y!==p.pos.y))return ['Mencari akses peron','Looking for platform access'];
 if(p.phase==='platform'&&p.walked&&p.scheduled<=minute)return ['Mengejar kereta','Catching the train'];
 if(p.phase==='wait'&&p.seated)return p.id%2===0?['Membaca kabar kota','Reading the paper']:['Mengecek ponsel','Checking phone'];
 if(p.companion?.met&&p.phase!=='exit')return ['Bersama teman','With a friend'];
 if(p.family?.role==='child')return ['Mengikuti orang tua','Following parent'];
}

type People=ReadonlyMap<number,{sprite:Phaser.GameObjects.Sprite}>;
export function riderDetails(g:Phaser.GameObjects.Graphics,s:State,people:People,time:number){
 for(const p of s.passengers.people){
  const sprite=people.get(p.id)?.sprite;
  if(!sprite?.visible||sprite.alpha<.7)continue;
  const x=sprite.x,y=sprite.y,side=p.dir==='west'?-1:1;
  const t=time/420+p.id;
  const task=pastime(p);
  if(p.appearance.startsWith('elder')&&!p.seated){
   const u=x+side*6,v=y-(p.walked?Math.round(2*Math.abs(Math.sin(t*4))):0);
   g.lineStyle(2,0x553c32).lineBetween(x+4*side,y-10,u,v);
   g.fillStyle(0xf3bf6e).fillRect(u-2,y-11,5,2);
  }
  if(p.family&&p.phase==='wait'&&!p.walked&&p.family.role==='parent'){
   const child=people.get(p.family.other)?.sprite;
   if(child?.visible&&Math.abs(child.x-x)<19&&Math.abs(child.y-y)<7){
    g.lineStyle(2,0xffc491).lineBetween(x+4,y-9,child.x-4,child.y-7);
   }
  }
  if(task==='nap'){
   for(let i=0;i<2;i++){
    const v=y-25-i*6-Math.round(2*Math.sin(t));
    g.lineStyle(1,0x154367).beginPath().moveTo(x+3,v).lineTo(x+7,v).lineTo(x+3,v+4).lineTo(x+7,v+4).strokePath();
   }
  }else if(task==='photo'){
   g.fillStyle(0x202337).fillRect(x-4,y-15,9,6);
   g.fillStyle(0xa5eaff).fillCircle(x,y-12,2);
   if(time&&t%9<.24)g.fillStyle(0xfffcd3).fillCircle(x+3,y-16,3);
  }else if(task==='charge'){
   g.lineStyle(1,0xfff1be).lineBetween(x+4,y-7,x+9,y+1);
   g.fillStyle(0x2e344d).fillRect(x+1,y-13,6,8);
   g.fillStyle(0x81ec9e).fillRect(x+2,y-8,4,2);
  }else if(p.seated&&p.phase==='wait'&&p.id%2===1){
   const v=y-11+Math.round(Math.sin(t));
   g.fillStyle(0x302442).fillRoundedRect(x+2,v,5,7,1);
   g.fillStyle(0x83eef2).fillRect(x+3,v+1,3,4);
  }else if(!p.seated&&!p.lockerId&&/tourist|photographer|office/.test(p.appearance)&&p.id%3!==0){
   const u=x-8*side,v=y-6+(p.walked?Math.round(Math.sin(t*4)):0);
   g.lineStyle(1,0x463341).lineBetween(u,v,u+side*3,v-4);
   g.fillStyle(0x302442).fillRoundedRect(u-4,v,8,7,2);
   g.fillStyle(p.id%2?0xc75835:0x287983).fillRect(u-3,v+1,6,4);
   g.fillStyle(0xffce7b).fillRect(u-2,v+1,1,4);
  }else if(p.family?.role==='child'&&!p.walked&&p.phase==='wait'){
   const u=x+Math.round(Math.sin(t)*4),v=y-8-Math.round(Math.abs(Math.sin(t))*3);
   g.fillStyle(0x3b2843).fillRect(u,v,7,4);
   g.fillStyle(0xf8ac2d).fillRect(u+1,v,5,3);
  }
  if(p.phase==='platform'&&p.goal&&!p.path.length&&(p.pos.x!==p.goal.x||p.pos.y!==p.goal.y)){
   g.fillStyle(0xffda63).fillCircle(x,y-27,5);
   g.fillStyle(0x453550).fillRect(x-2,y-30,4,1).fillRect(x+1,y-29,1,2).fillRect(x,y-27,2,1).fillRect(x,y-25,1,1);
  }
 }
}
