import type Phaser from 'phaser';
import type {Passenger} from './passengers.ts';
import type {GraphicsTheme} from './graphics-theme.ts';
import {hands} from './refined-architecture.ts';
import {TILE as T,catalog,type State} from './state.ts';

type Customer=Pick<Passenger,'phase'|'counter'|'serviceProgress'|'shopId'|'shopProgress'>;
export function counterProgress(customers:readonly Customer[],open:ReadonlySet<number>){
 const active=new Map<number,number>();
 for(const p of customers){
  const shop=p.phase==='shop';
  if(!shop&&p.phase!=='ticket')continue;
  const id=shop?p.shopId:p.counter;
  if(id===undefined||(shop&&!open.has(id)))continue;
  const progress=shop?(p.shopProgress??0)/4:p.serviceProgress/3;
  if(progress>0)active.set(id,Math.min(1,Math.max(progress,active.get(id)??0)));
 }
 return active;
}

type Graphics=Phaser.GameObjects.Graphics;
function fountain(g:Graphics,time:number){
 // Two arcs fall back into the basin; the leading droplet starts the ripple.
 for(const sign of [-1,1]){
  const offset=sign===1?0:390;
  for(let i=0;i<6;i++){
   const t=((time+offset+i*165)%990)/990;
   const x=Math.round(sign*(1+10*t)),y=Math.round(-27-25*t+44*t*t);
   g.fillStyle(0x419fc4,.9).fillRect(x,y,2,3);
   g.fillStyle(0xcffffc).fillRect(x,y,1,2);
  }
  const ripple=(time+offset)%660/660;
  g.lineStyle(1,0xd5fcff,1-ripple).strokeEllipse(sign*10,-8,2+7*ripple,1+2*ripple);
 }
}
function counter(g:Graphics,kind:string,t:number){
 const paper=kind==='ticket'||kind==='ticketMachine';
 const rise=Math.round(t*5);
 const y=-8-rise;
 if(paper){
  g.fillStyle(0x30283a).fillRect(-5,y,10,6+rise);
  g.fillStyle(0xffefce).fillRect(-4,y+1,8,4+rise);
  g.fillStyle(0x14605f).fillRect(-3,y+2,6,2);
  g.fillStyle(0xa54e32).fillRect(-3,y+5,3,1);
 }else{
  g.fillStyle(0x532d34).fillRect(-3,y-3,6,5).fillRect(-5,y,10,10);
  g.fillStyle(0xffe0a0).fillRect(-2,y-2,4,2).fillRect(-4,y+1,8,8);
  g.fillStyle(0xcd6135).fillRect(-4,y+6,8,3).fillRect(-2,y+2,4,3);
 }
}

// One small layer per visible fixture keeps its effects behind passing actors.
export class CounterLife{
 private drawings=new Map<number,Graphics>();
 private scene:Phaser.Scene;
 private theme:GraphicsTheme;
 constructor(scene:Phaser.Scene,theme:GraphicsTheme){
  this.scene=scene;
  this.theme=theme;
 }
 update(s:State,open:ReadonlySet<number>,time:number,animate:boolean,refined:boolean){
  const visible=new Set<number>();
  if(refined){
   const progress=counterProgress(s.passengers.people,open);
   for(const item of s.items){
    const {id,kind}=item;
    const serving=progress.get(id);
    if(!serving&&kind!=='clockPole'&&!(kind==='stationFountain'&&animate))continue;
    const key=(kind==='stationFountain'||kind==='ticketMachine'?'':'theme1_')+kind;
    if(this.theme.key(key)===key)continue;
    visible.add(id);
    let g=this.drawings.get(id);
    if(!g){g=this.scene.add.graphics();this.drawings.set(id,g);}
    const {w,h}=catalog[kind],base=(item.y+h)*T;
    g.clear().setPosition((item.x+w/2)*T,base).setDepth(base+.2);
    if(kind==='stationFountain')fountain(g,time+id*71);
    else if(kind==='clockPole'){
     g.fillStyle(0xffefcd).fillRect(-5,-29,10,10);
     hands(g,0,-24,6,s.minute);
    }else if(serving)counter(g,kind,serving);
   }
  }
  for(const [id,g] of this.drawings)if(!visible.has(id)){
   g.destroy();
   this.drawings.delete(id);
  }
 }
}
