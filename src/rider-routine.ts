import type {Passenger} from './passengers.ts';
import type {State} from './state.ts';
import type Phaser from 'phaser';

export function routine(p:Passenger,minute:number){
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
  if(p.seated&&p.phase==='wait'&&p.id%2===1){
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
