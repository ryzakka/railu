import type Phaser from 'phaser';
import type {GraphicsTheme} from './graphics-theme';
import {TILE as T,type State} from './state';
import {visibleTrips} from './through-traffic';
import {crossingClosed,crossingX,signalAspect,switchLength,switchStart,turnoutY} from './junction';
import {lightingAt} from './atmosphere';
import {preferences} from './experience';

type G=Phaser.GameObjects.Graphics;
const ink=0x2c2c45,cream=0xffe9bb,steel=0x99a0aa,gold=0xffbd43,red=0xba4144;
const cx=crossingX*T;
function box(g:G,x:number,y:number,w:number,h:number,tint:number,a=1){
 g.fillStyle(tint,a).fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h));
}
function stripe(g:G,x:number,y:number,u:number,v:number,w:number,color:number){
 g.lineStyle(w,color).lineBetween(x,y,u,v);
}

// Small tiled roof, glazed control room and striped plinth. Everything stays
// outside construction plots, platform extensions and the service walk.
function cabin(g:G,x:number,y:number){
 box(g,x-27,y-22,59,29,ink,.28);
 box(g,x-25,y-30,50,31,ink);box(g,x-23,y-25,46,24,cream);
 box(g,x-23,y-7,46,5,0x317d78);
 for(let i=-20;i<19;i+=10){
  box(g,x+i,y-20,9,12,ink);box(g,x+i+1,y-18,7,9,0x416092);
  box(g,x+i+2,y-17,5,2,0x91cced);
 }
 box(g,x-28,y-43,56,24,ink);box(g,x-26,y-41,52,20,0x923e3c);
 for(let i=-25;i<24;i+=4){
  box(g,x+i,y-40,3,16,0xd76745);box(g,x+i,y-39,2,7,0xf59959);
 }
 box(g,x-28,y-34,56,4,ink);box(g,x-27,y-34,54,2,0xffbe75);
 box(g,x-29,y-22,58,2,cream);
 box(g,x+11,y-42,9,6,ink);box(g,x+12,y-41,7,3,steel);
 box(g,x-8,y-4,16,5,ink);box(g,x-9,y-2,18,2,steel);
}

function turnout(g:G,row:number){
 const first=switchStart*T,last=first+switchLength*T;
 for(let x=first;x<last;x+=4){
  const at=(u:number)=>turnoutY(row,u/T)*T;
  const y=at(x),dy=at(x+4)-y;
  if(x%8===0){
   stripe(g,x+dy*3,y-13,x-dy*3,y+13,6,0x47383b);
   stripe(g,x+dy*3,y-12,x-dy*3,y+12,3,0x93664f);
  }
  for(const side of [-7,7]){
   stripe(g,x,y+side,x+5,y+dy+side,4,ink);
   stripe(g,x,y+side-1,x+5,y+dy+side-1,2,0xd2c8b3);
  }
 }
}

export class JunctionArt{
 private ground:G;
 private lamps:G;
 private machine:G;
 private huts:Phaser.GameObjects.Image[]=[];
 private detailed=false;
 private vehicles:Phaser.GameObjects.Image[]=[];
 private positions=[12,9,6];
 private lastMinute=-1;
 private lanes=0;
 private arm=0;
 private blades=new Map<number,number>();
 constructor(scene:Phaser.Scene,private theme:GraphicsTheme){
  this.ground=scene.add.graphics().setDepth(.3);
  this.machine=scene.add.graphics().setDepth(790);
  this.lamps=scene.add.graphics().setDepth(8995);
  for(let i=0;i<3;i++)this.vehicles.push(scene.add.image(0,0,'road_car_'+i).setRotation(Math.PI/2).setDepth(386));
 }
 private rebuild(s:State){
  const g=this.ground.clear(),bottom=40*T;
  this.lanes=s.rail.lanes.length;
  box(g,cx-32,7*T,64,bottom-7*T,0x786b59);
  box(g,cx-30,7*T,60,bottom-7*T,0xd5c5a7);
  box(g,cx-25,7*T,50,bottom-7*T,ink);
  box(g,cx-23,7*T-5,46,bottom-7*T+5,0x6b7080);
  for(let i=7*T;i<bottom;i+=18)box(g,cx-1,i,2,9,cream);
  // Turnaround for the riverside access road.
  g.fillStyle(0xd5c5a7).fillCircle(cx,bottom,37).fillStyle(ink).fillCircle(cx,bottom,33);
  g.fillStyle(0x6b7080).fillCircle(cx,bottom,31).fillStyle(cream).fillCircle(cx,bottom,9);
  g.fillStyle(0x527052).fillCircle(cx,bottom,7);
  for(let j=0;j<6;j++)box(g,cx+(j%3-1)*3,bottom-3+4*Math.floor(j/3),2,3,j%2?gold:0xf58c6e);
  for(let i=0;i<6;i++)box(g,cx-22+i*8,7*T+6,5,12,cream);
  for(const lane of s.rail.lanes){
   const y=(lane.row+1)*T;
   for(let i=-15;i<15;i+=5){
    box(g,cx-25,y+i,50,5,ink);box(g,cx-25,y+i+1,50,4,0x92775a);
   }
   for(const side of [-7,7]){
    box(g,cx-29,y+side-2,58,5,ink);box(g,cx-29,y+side-1,58,2,0xd2c8b3);
   }
   if(lane.id>1)turnout(g,lane.row);
  }
  for(const y of [24*T,(s.rail.lanes.at(-1)!.row+2.65)*T]){
   for(const x of [cx-29,cx+29]){
    box(g,x-3,y-4,6,10,ink);box(g,x-2,y-3,4,5,gold);
   }
   box(g,cx-23,y-6,46,3,cream);
  }
  this.detailed=this.theme.active('town');
  for(const hut of this.huts)hut.setVisible(this.detailed);
  for(const x of [cx-67,8*T]){
   if(!this.detailed){cabin(g,x,23*T+2);continue;}
   box(g,x-22,23*T-3,47,8,ink,.28);
   if(this.huts.length<2)this.huts.push(g.scene.add.image(x,23*T+2,this.theme.key('town_16'))
    .setOrigin(.5,1).setDisplaySize(48,45).setDepth(.35));
  }
  if(this.detailed){
   for(const d of [-1,1]){
    for(let y=8*T;y<bottom-24;y+=18){
     box(g,cx+d*24,y,1,17,0xe7b469);
     box(g,cx+d*29,y,3,1,ink,.6);
    }
    for(let i=0;i<5;i++)box(g,cx+d*20-2,22*T+i*6,5,4,i%2?ink:gold);
    box(g,cx+d*30-3,bottom-7,6,10,ink,.6);
   }
   for(let i=0;i<=18;i++){
    const a=Math.PI*i/18,u=cx+34*Math.cos(a),v=bottom+34*Math.sin(a);
    box(g,u-2,v-2,4,4,i%2?cream:0x917d65);
    if(i%2===1)box(g,cx+21*Math.cos(a)-1,bottom+21*Math.sin(a),3,2,cream,.75);
   }
   g.fillStyle(0xa2a768).fillCircle(cx,bottom,8);
   g.fillStyle(0x295849).fillCircle(cx,bottom-3,7);
   g.fillStyle(0x82a34e).fillCircle(cx-1,bottom-5,5);
   for(const d of [-4,0,4])box(g,cx+d-1,bottom-5+d%3,3,3,d?gold:cream);
  }
  for(let i=0;i<10;i++){
   const x=cx-165+i*11;
   box(g,x,24*T,11,4,0x776856);box(g,x,24*T,10,1,cream);
   box(g,x,24*T-3,3,9,ink);box(g,x,24*T-3,2,6,steel);
  }
  for(let i=0;i<38;i++){
   const x=cx+27+(i%2)*2,y=(9+i*.37)*T;
   box(g,x,y,3,3,i%3?0x738252:0xe7bd69);
  }
 }
 update(s:State,motion:boolean){
  if(this.lanes!==s.rail.lanes.length||this.detailed!==this.theme.active('town'))this.rebuild(s);
  const initial=this.lastMinute<0;
  const dt=initial?0:Math.max(0,Math.min(1,s.minute-this.lastMinute));
  this.lastMinute=s.minute;
  const g=this.machine.clear(),lights=this.lamps.clear();
  const night=preferences.weather?lightingAt(s.minute).night:0;
  const runs=visibleTrips(s.rail),closed=crossingClosed(runs,s.minute);
  const blink=motion&&Math.floor(s.minute*2)%2;
  const step=(value:number,active:boolean)=>motion&&!initial?value+(Number(active)-value)*Math.min(1,dt*2):Number(active);
  this.arm=step(this.arm,closed);
  for(const lane of s.rail.lanes){
   const py=(lane.row+2)*T;
   for(const x of [15,69]){
    const px=x*T,aspect=signalAspect(s.rail,lane,x===69);
    box(g,px-6,py-4,12,5,ink);box(g,px-2,py-18,4,16,steel);
    box(g,px-6,py-30,12,23,ink);box(g,px-5,py-29,10,1,0x999497);
    for(const [i,cell] of ['red','amber','green'].entries()){
     const y=py-25+7*i;
     g.fillStyle(cell===aspect?[0xff5247,0xffbf4d,0x59eda0][i]:0x545163).fillCircle(px,y,2.7);
     if(cell===aspect)box(lights,px-1,y-2,2,2,0xfffcdf);
    }
   }
   if(lane.id===1)continue;
   const diverted=runs.some(t=>t.lane===lane.id&&t.through?.approach);
   const p=step(this.blades.get(lane.id)??0,diverted);
   this.blades.set(lane.id,p);
   for(const end of [0,1]){
    const x=(switchStart+switchLength*end)*T,y=(lane.row+1-5*end)*T,d=end?-1:1;
    stripe(g,x,y-7*d,x+34*d,y-(7+p*5)*d,2,cream);
    box(g,x-6,y+12,13,9,ink);box(g,x-5,y+13,11,6,steel);
    box(g,x-4+6*p,y+13,4,6,diverted?gold:0x364557);
   }
  }
  for(const [i,y] of [24*T,(s.rail.lanes.at(-1)!.row+2.65)*T].entries()){
   const d=i?-1:1,x=cx-d*29;
   const dx=d*54*Math.sin(this.arm*Math.PI/2),dy=-d*34*Math.cos(this.arm*Math.PI/2);
   stripe(g,x,y,x+dx,y+dy,6,ink);
   for(let j=0;j<8;j++)stripe(g,x+dx*j/8,y+dy*j/8,x+dx*(j+1)/8,y+dy*(j+1)/8,4,j%2?red:cream);
   box(g,x-6,y-7,12,12,ink);box(g,x-4,y-6,8,9,gold);
   for(const side of [-1,1]){
    box(g,x+side*4-4,y-14,8,8,ink);
    g.fillStyle(closed&&(!motion||blink===Number(side>0))?0xff4430:0x84454a).fillCircle(x+side*4,y-10,3);
   }
  }
  for(const x of [cx-67,8*T]){
   for(let i=-19;i<20;i+=10)box(lights,x+i,23*T-16,7,8,0xffcd73,night*.88);
   lights.fillStyle(gold,night*.14).fillEllipse(x,23*T-4,82,43);
  }
  // A car already beyond the stop line clears the crossing. Approaching
  // vehicles brake in order and resume only once the barriers have risen.
  const end=s.rail.lanes.at(-1)!.row+2;
  // Distance along the road, semicircular turnaround and return lane.
  const radius=1.1,turn=40+Math.PI*radius;
  for(const [i,car] of this.vehicles.entries()){
   const roof=this.theme.active('landscape');
   this.theme.apply(car,(roof?'road_roof_':'road_car_')+i);
   let d=this.positions[i];
   const ahead=Math.min(...this.positions.filter(v=>v>d));
   const stop=closed||this.arm>.1?(d<=22?22:d<=turn+38-end?turn+38-end:Infinity):Infinity;
   const velocity=d>22&&d<end+2||d>turn+38-end&&d<turn+17?4:1.15;
   if(motion)d=Math.min(d+dt*velocity,ahead-3,stop);
   if(d>turn+34)d=Math.min(8,...this.positions)-3;
   this.positions[i]=d;
   const angle=Math.min(Math.PI,Math.max(0,(d-40)/radius));
   const x=cx+Math.cos(angle)*T*radius;
   const y=(d<40?d:d>turn?40-(d-turn):40+Math.sin(angle)*radius)*T;
   const width=roof&&i===2?40:33;
   car.setPosition(x,y).setRotation(Math.PI/2+angle).setVisible(motion&&y>=8.25*T).setDisplaySize(width,roof?16:14);
   if(car.visible){
    if(roof){
     const dx=-Math.sin(angle),dy=Math.cos(angle);
     for(const side of [-4,4]){
      const u=x+dy*side,v=y-dx*side,r=width/2-2;
      box(g,u+dx*r-1,v+dy*r-1,3,3,cream,night);
      box(g,u-dx*r-1,v-dy*r-1,3,3,0xff5943,d===stop?.95:night*.5);
     }
     lights.fillStyle(cream,night*.16).fillCircle(x+dx*20,y+dy*20,12);
     continue;
    }
    const dy=13*Math.cos(angle);
    box(g,x-4,y+dy,8,2,0xfff6ca,night);
    box(g,x-4,y-dy,8,2,0xff5943,d===stop?.95:night*.5);
    lights.fillStyle(cream,night*.16).fillEllipse(x,y+dy*1.3,17,22);
   }
  }
 }
}
