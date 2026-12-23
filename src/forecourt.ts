import {identities} from './station-identity.ts';
import {approachingBus} from './feeder';
import type Phaser from 'phaser';
import type {GraphicsTheme} from './graphics-theme';
import {TILE as T,type State} from './state';
import {preferences} from './experience';
import {cityRank,projects,projectKeys} from './city-projects';
import {lightingAt} from './atmosphere';

const ink=0x342c43,cream=0xffe6b9;
type Sprite=Phaser.GameObjects.Sprite;

// Decorative actors stay outside the passenger manifest and never occupy
// navigation cells, spend money, or queue for station services.
export class Forecourt{
 private people:Sprite[]=[];
 private cart:Phaser.GameObjects.Graphics;
 private shadows:Phaser.GameObjects.Graphics;
 private taxi:Phaser.GameObjects.Image;
 constructor(private scene:Phaser.Scene,private theme:GraphicsTheme){
  this.shadows=scene.add.graphics().setDepth(.2);
  this.cart=scene.add.graphics().setDepth(136);
  this.taxi=scene.add.image(0,0,'road_car_1').setDepth(113);
 }
 private actor(id:number,model:string,x:number,y:number,facing:string,walk:boolean,time:number,gesture?:string){
  const group='p_'+model,texture=this.theme.actor(group);
  const pose=walk?'walk':gesture&&texture!==group?gesture:'idle';
  const frame=walk?Math.floor(time/148+id)%4:pose==='idle'?0:Math.floor(time/540+id)%2+1;
  const key=group+'_'+pose+'_'+facing+'_'+frame;
  const image=this.people[id]??=this.scene.add.sprite(x,y,texture,key).setOrigin(.5,1);
  if(image.frame.name!==key||image.texture.key!==texture)image.setTexture(texture,key);
  image.setPosition(x,y).setScale(group===texture?1:.5).setDepth(y).setVisible(true);
  this.shadows.fillStyle(ink,.23).fillEllipse(x,y,14,5);
 }
 update(s:State,time:number,active:boolean){
  const g=this.cart.clear();
  this.shadows.clear();
  for(const p of this.people)if(p)p.setVisible(false);
  this.taxi.setVisible(false);
  const city=s.progress.book?.city;
  if(city&&this.theme.active('verge')&&!s.progress.land.includes(5)){
   // The municipal shelter gains one enamel pennant per completed project.
   const rank=cityRank(city);
   const x=54*T,y=8*T;
   const box=(u:number,v:number,w:number,h:number,c:number)=>g.fillStyle(c).fillRect(x+u,y+v,w,h);
   for(const u of [-24,22]){
    box(u,-22,4,25,ink);box(u+1,-22,1,23,cream);
   }
   this.shadows.fillStyle(ink,.26).fillEllipse(x,y,58,8);
   box(-29,-32,60,13,ink);box(-27,-30,56,9,city.identities?.length?identities[city.identities[0]][4]:projects[city.active].color);
   box(-27,-30,56,2,cream);box(-25,-25,52,2,0xffffff);
   box(-19,-6,40,5,ink);box(-18,-6,38,2,0xf6a353);
   for(let j=0;j<rank;j++){
    const key=projectKeys.filter(k=>(city.progress[k]??0)>=projects[k].target)[j];
    box(-19+8*j,-19,7,9,ink);box(-18+8*j,-19,5,7,projects[key].color);
   }
   if(active&&s.minute%1440>=350&&s.minute%1440<1240){
    this.actor(8,city.active==='tourism'?'tourist_man':'office_woman',x+33,y,'west',false,time,'clock');
    if(rank>=2)this.actor(9,'elder_woman',x-33,y,'east',false,time,'watch');
   }
  }
  if(!active)return;
  const m=s.minute%1440,day=m>=345&&m<1240;
  const rain=preferences.weather&&s.progress.weather==='rain';
  const night=preferences.weather?lightingAt(s.minute).night:0;
  const visit=s.rail.trips.find(t=>!t.service.pass&&t.phase!=='waiting');
  const scenic=s.rail.traffic?.active.find(t=>Math.abs(t.through.at-s.minute)<8);
  const box=(x:number,y:number,w:number,h:number,c:number)=>g.fillStyle(c).fillRect(Math.round(x),Math.round(y),w,h);
  // Snack cart with striped canopy, fruit crates and a hanging lantern.
  if(!s.progress.land.includes(4)&&(day||rain)){
   const x=34*T,y=8*T+4;
   this.actor(0,'elder_man',x,y-3,'south',false,time);
   this.shadows.fillStyle(ink,.26).fillEllipse(x,y,51,10);
   for(const edge of [-17,16]){
    box(x+edge,y-29,2,29,ink);box(x+edge-2,y-1,6,5,ink);box(x+edge,y,2,2,cream);
   }
   box(x-20,y-11,40,12,ink);box(x-18,y-10,36,9,0x248577);
   for(let j=0;j<9;j++)box(x-17+4*j,y-13+j%2,3,5,[0xf27445,0xffc74b,0xbdda6a][j%3]);
   box(x-23,y-32,46,12,ink);
   for(let j=0;j<7;j++)box(x-21+6*j,y-30,6,9+j%2*2,j%2?cream:0xda5740);
   g.fillStyle(0xffc656,.25*night).fillEllipse(x+19,y-16,37,33);
   box(x+18,y-19,5,7,night>.3?0xffed9e:0xdf653b);
   const phase=(time%17000)/17000;
   const distance=rain?0:Math.max(0,Math.abs(phase-.5)-.12)*110;
   this.actor(1,'tourist_woman',x+27+distance,y+4,phase<.62?'west':'east',distance>0,time,'purchase');
  }
  const goodbye=s.passengers.people.find(p=>p.family?.role==='parent'&&p.kind==='departure'&&s.minute-p.spawned<9);
  if(goodbye){
   const t=s.minute-goodbye.spawned;
   this.actor(21,'casual_woman',(42+Math.max(0,t-4)*.72)*T,8.45*T,t<4?'south':'east',t>=4,time,'wave');
  }
  const drop=s.passengers.people.find(p=>p.vehicle&&p.vehicle!=='bus'&&s.minute-p.spawned<5);
  const cityBus=s.passengers.people.find(p=>p.vehicle==='bus'&&s.minute-p.spawned<6);
  const pickup=s.passengers.pickup;
  const age=pickup?s.minute-pickup.at:99;
  if(cityBus){
   const f=Math.max(0,s.minute-cityBus.spawned-2)/4;
   const x=(36-20*f*f)*T,y=7.48*T;
   box(x-30,y-13,60,17,ink);box(x-28,y-12,56,14,0xcc5438);
   box(x-28,y-12,56,5,cream);box(x-27,y,54,2,0xffcf54);
   for(let i=0;i<7;i++){box(x-26+8*i,y-8,7,7,ink);box(x-25+8*i,y-7,5,4,0x7490b9);}
   for(const d of [-20,20])g.fillStyle(ink).fillCircle(x+d,y+2,3);
  }
  const bus=approachingBus(city?.districts,s.rail.services,s.minute);
  if(bus&&!s.progress.land.includes(5)){
   const {t,route}=bus,sign=route==='homes'?1:-1;
   const travel=t< -6?-Math.pow((t+6)/6,2):t>0?Math.pow(t/5,2):0;
   const color=sign>0?0x187f69:0x315797;
   const x=(49+travel*sign*37)*T,y=7.15*T;
   box(x-26,y-7,52,20,ink);box(x-25,y-6,50,16,color);
   box(x-24,y-5,48,6,cream);box(x-24,y+8,48,2,0xffac39);
   for(let i=0;i<6;i++){box(x-23+8*i,y+1,7,6,ink);box(x-22+8*i,y+1,5,4,0x84c1dc);}
   box(x+sign*23-1,y+4,2,3,cream);
   if(t>=-6&&t<0){
    const level=city!.districts!.levels[route]+Number(!!city!.identities?.includes('hub'));
    for(let i=0;i<level;i++){
     const f=Math.min(1,Math.max(0,(t+6-i*.55)/4.8));
     this.actor(11+i,i%2?'office_man':'commuter_woman',(48-7.5*f)*T,(8.4+i*.15)*T,'west',true,time);
     this.people[11+i].setAlpha(Math.min(1,(1-f)*9));
    }
   }
  }
  if(!s.progress.land.includes(5)&&(drop||age<10)){
   const car=drop?.vehicle==='car';
   const d=drop?s.minute-drop.spawned:age;
   const shift=drop?Math.max(0,d-1)**2*14:d<2?140*(1-d/2)**2:-(Math.max(0,d-6)**2)*12;
   const privateCar=this.theme.active('landscape')?'road_car_0':'road_car_2';
   this.theme.apply(this.taxi,car?privateCar:'road_car_1');
   this.taxi.setPosition(44*T+shift,7.64*T).setDisplaySize(37,16).setFlipX(!drop).setAlpha(Math.min(1,drop?5-d:10-d)).setVisible(true);
  }else if(!bus&&!s.progress.land.includes(5)&&(day||visit)){
   const rush=m<540||m>=960&&m<1140;
   const loop=rush?17000:27000,phase=time%loop;
   if(phase<13500){
    const shift=phase<3000?(1-phase/3000)**2*215:phase>10500?((phase-10500)/3000)**2*(-215):0;
    this.theme.apply(this.taxi,'road_car_1');
    this.taxi.setPosition(48*T+shift,7.63*T).setDisplaySize(37,16).setFlipX(true).setVisible(true);
    this.taxi.setAlpha(Math.min(1,phase/600,(13500-phase)/600));
    if(phase>=3000&&phase<10500){
     const t=(phase-3000)/7500,pickup=visit?.phase==='stopped'||visit?.phase==='leaving';
     const travel=Math.max(0,Math.min(1,(t-.1)/.72));
     const x=(41.8+5.1*(pickup?travel:1-travel))*T;
     for(let i=0;i<2;i++){
      this.actor(2+i,i?'child_boy':'parent_woman',x+i*11,8.62*T-i*3,pickup?'east':'west',travel>0&&travel<1,time,'wave');
      this.people[2+i].setAlpha(Math.min(1,t*15,(1-t)*15));
     }
    }
   }
  }
  if(day&&!s.progress.land.includes(0)){
   const cycle=time%34000;
   const east=cycle<17000,f=(cycle%17000)/17000;
   const progress=east?f:1-f;
   const x=(6+progress*11)*T;
   const y=8*T+5;
   this.actor(16,'casual_woman',x,y,east?'east':'west',true,time);
   this.actor(17,'casual_man',x-15,y+1,east?'east':'west',true,time);
  }
  // Friends arrive together at the kerb. Leave purchased lots clear.
  if(!s.progress.land.includes(4)&&!rain&&day){
   const school=m>=360&&m<510&&Math.floor(s.minute/1440)%7<5;
   const lunch=m>=720&&m<840;
   const home=m>=960&&m<1140;
   const cycle=time%18000;
   if((school||lunch||home)&&cycle<13200){
    const step=Math.min(1,cycle/9300),right=home?1-step:step;
    const group=school?['student_boy','student_girl','student_boy']:lunch?['office_man','office_woman']:['commuter_man','commuter_woman'];
    group.forEach((model,i)=>{
     const x=(lunch?40-right*4:36+right*5)*T+(home||lunch?1:-1)*i*12;
     this.actor(5+i,model,x,8.55*T-i%2*4,step===1?'north':home||lunch?'west':'east',step<1,time,lunch?'meal':'wave');
     this.people[5+i].setAlpha(Math.min(1,cycle/600,(13200-cycle)/600));
    });
   }
  }
  // A relative stays on the public side of the gate. Their appearance
  // and departure are tied to a real traveller, with no extra fare or seat.
  const escort=s.passengers.people.find(p=>p.family?.role==='parent'&&p.phase!=='exit'&&p.spawned+17>s.minute);
  const incoming=s.passengers.people.find(p=>p.kind==='arrival'&&p.pos.y<17);
  if(!s.progress.land.includes(5)&&(incoming||escort)){
   const leaving=incoming?.phase==='exit'&&incoming.pos.y<=10;
   const progress=incoming?0:Math.min(1,(s.minute-escort!.spawned)/17);
   const shift=leaving?3:Math.max(0,progress-.6)*10;
   this.actor(10,'elder_woman',(42+shift)*T,8.65*T,shift?'east':'west',shift>0,time,'wave');
   this.people[10].setAlpha(1-shift/5);
  }
  if(pickup&&age<6&&!s.progress.land.includes(5)){
   const f=Math.min(1,age/5);
   this.actor(22,pickup.look,(40.5+4*f)*T,8.82*T,'east',f<1,time,'wave');
   this.people[22].setAlpha(Math.min(1,6-age));
  }
  if(scenic&&s.rail.lanes[0].platform>=16){
   const x=46*T,y=23.6*T;
   if(!s.items.some(a=>Math.abs(a.x-46)<2&&a.y>=22)){
    this.actor(4,'photographer_man',x,y,'south',false,time,'photo');
    this.people[4].setAlpha(Math.min(1,8-Math.abs(scenic.through.at-s.minute)));
    if(Math.abs(scenic.through.at-s.minute)<.28){
     box(x-3,y-16,7,2,cream);box(x,y-19,2,8,cream);
    }
   }
  }
 }
}
