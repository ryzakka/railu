import type Phaser from 'phaser';
import type {GraphicsTheme} from './graphics-theme';
import {TILE as T,catalog,type State} from './state';
import {platformStart,platformUsage} from './railway';
import {bridgeX} from './passengers';
import {isShop} from './commercial';
import {hallPalette,hands} from './refined-architecture';
import {boardingMarks,neighbourhood,platformDecor} from './diorama-layout';
import {windowColumns} from './scene-detail';
import {doorFrame} from './train-motion';

type Graphics=Phaser.GameObjects.Graphics;
type Draw=(id:string,key:string,x:number,y:number,depth:number,alpha:number,w:number,h:number)=>Phaser.GameObjects.Image;
const ink=0x222d3d,cream=0xffebbc,brass=0xe7a94f;
const box=(g:Graphics,x:number,y:number,w:number,h:number,color:number,alpha=1)=>
 g.fillStyle(color,alpha).fillRect(x,y,w,h);
function diamond(g:Graphics,x:number,y:number,r:number,color:number){
 g.fillStyle(color).fillPoints([{x,y:y-r},{x:x+r,y},{x,y:y+r},{x:x-r,y}],true);
}

// Planter boxes attach to window ledges and the back edge of platforms.
// They never appear in the build catalogue or accept clicks.
function planter(g:Graphics,x:number,y:number,w:number,bloom:number){
 box(g,x-w/2,y-6,w,6,ink);
 box(g,x-w/2+1,y-5,w-2,4,0xaa593e);
 box(g,x-w/2+1,y-5,w-2,1,cream);
 for(let i=0;i<w-3;i+=4){
  const u=x-w/2+i+1,v=y-8-(i*7%5);
  box(g,u,v,4,y-v-6,0x23574b);
  box(g,u+1,v-1,2,3,i%8?0x6aba49:0x97cf51);
  if(i%12)box(g,u,v,3,2,i%8?bloom:cream);
 }
}

// Flush marquetry in both wings of the original hall. Keep the centre aisle
// and the bright colours of buildable fixtures visually dominant.
function marquetry(g:Graphics,x:number,y:number,level:number){
 const {front,upper,highlight}=hallPalette(level);
 const shade=level<4?0x864e31:front;
 for(const d of [-1,1]){
  for(let i=0;i<4;i++){
   const w=62-i*9,y0=y-11+i*6;
   const x0=d<0?x-18-w:x+18;
   box(g,x0,y0,w,4,shade,.35);
   box(g,x0,y0,w,1,cream,.69);
   box(g,x0+2,y0+1,w-4,2,upper,.31);
  }
  for(const side of [-1,1]){
   const v=y+side*32;
   box(g,d<0?x-99:x+7,v,92,1,shade,.43);
   box(g,d<0?x-99:x+7,v+1,92,1,cream,.6);
   for(let i=0;i<3;i++){
    const u=x+d*(100+4*i);
    box(g,u,v-(side===1?4*i:0),2,4*i+2,shade,.41);
   }
  }
  for(const r of [106,116,124]){
   g.fillStyle(shade,.45).fillPoints([{x:x+d*r,y:y-3},{x:x+d*r+3,y},{x:x+d*r,y:y+3},{x:x+d*r-3,y}],true);
  }
 }
 for(const [r,c,a] of [[26,shade,.32],[24,cream,.58],[22,front,.45],[18,cream,.61],[15,highlight,.5]]){
  g.fillStyle(c,a).fillCircle(x,y,r);
 }
 for(let i=0;i<8;i++){
  const a=i*Math.PI/4;
  g.lineStyle(2,shade,.56).lineBetween(x,y,x+15*Math.cos(a),y+15*Math.sin(a));
 }
 g.fillStyle(front,.52).fillCircle(x,y,7);
 g.fillStyle(cream,.85).fillCircle(x,y,4);
}

function mosaic(g:Graphics,level:number){
 const {front,highlight,upper}=hallPalette(level);
 const x=41*T,y=14.5*T;
 // Two fine pinstripes down the aisle, then a tiled compass rose.
 for(const u of [39*T,43*T-4]){
  box(g,u,10*T,4,10*T,front);
  box(g,u+1,10*T,2,10*T,highlight);
  for(let v=11;v<20;v++)diamond(g,u+2,v*T,3,upper);
 }
 for(const v of [10*T,20*T-4])for(const [u,w] of [[19,20],[43,22]]){
  box(g,u*T,v,w*T,4,front,.7);
  box(g,u*T,v+1,w*T,1,highlight);
 }
 diamond(g,x,y,26,front);diamond(g,x,y,24,highlight);
 diamond(g,x,y,23,cream);diamond(g,x,y,21,upper);
 for(let i=0;i<8;i++){
  const a=i*Math.PI/4,dx=Math.cos(a),dy=Math.sin(a),r=i%2?12:20;
  g.fillStyle(i%2?highlight:cream).fillTriangle(x+dx*r,y+dy*r,x+dy*6,y-dx*6,x-dy*6,y+dx*6);
 }
 diamond(g,x,y,8,front);diamond(g,x,y,5,highlight);
 // The two wings have a matching inlaid border. Custom floor tiles paint over it.
 for(const [l,r] of [[19,39],[43,65]]){
  marquetry(g,(l+r)*T/2,15*T,level);
  for(const u of [l*T+6,r*T-7])box(g,u,10*T+7,1,10*T-14,front,.43);
  for(const v of [10*T+6,20*T-7]){
   box(g,l*T+6,v,(r-l)*T-12,1,front,.43);
   for(let i=l+1;i<r;i+=2)diamond(g,i*T,v,2,front);
  }
 }
}

// Brass edging on each service mat stays behind people and user-painted floors.
function serviceMats(g:Graphics,s:State){
 for(const i of s.items){
  const k=i.kind;
  if(!isShop(k)&&k!=='ticket'&&k!=='infoDesk')continue;
  const {w,h}=catalog[k],x=(i.x+w/2)*T,y=(i.y+h)*T;
  const color=k==='ticket'||k==='infoDesk'?0x286766:k==='cafe'||k==='restaurant'?0x9a4936:0x485574;
  const width=w*T-6;
  box(g,x-width/2,y-3,width,13,0x4d3829,.52);
  box(g,x-width/2+1,y-3,width-2,12,color);
  box(g,x-width/2+2,y+6,width-4,1,brass);
  for(const sign of [-1,1]){
   const u=x+sign*(width/2-5);
   diamond(g,u,y+3,2,cream);
  }
  if(k==='ticket')for(const d of [-2,2])box(g,x+d-1,y+2,2,3,cream);
 }
}

function facade(g:Graphics,level:number){
 const {front,highlight,upper}=hallPalette(level);
 for(const col of windowColumns){
  const x=(col+2.5)*T,y=9*T;
  // Window valances vary between warm arcades and the modern glass terminals.
  box(g,x-14,y-29,28,4,ink);box(g,x-13,y-29,26,3,highlight);
  for(let j=-12;j<12;j+=4)box(g,x+j,y-26,4,level<=3?4:2,j%8?upper:front);
  if(level<=4)planter(g,x,y+2,22,level===3?0xff8ea4:0xf25e48);
  else{
   box(g,x-12,y-3,24,3,ink);box(g,x-11,y-3,22,2,highlight);
  }
 }
 // Small hanging railway tourism prints in the vacant wall bays.
 for(const [i,col] of [22,28,34,46,52,58].entries()){
  const x=col*T-7,y=9*T-25;
  box(g,x,y,14,21,ink);box(g,x+1,y+1,12,19,cream);
  box(g,x+2,y+2,10,13,i%2?0x6296af:0xe9a258);
  box(g,x+7,y+4,3,3,0xffeba5);
  g.fillStyle(front).fillTriangle(x+2,y+14,x+5,y+7,x+12,y+14);
  box(g,x+2,y+14,10,2,upper);box(g,x+4,y+17,6,1,0x9b5940);
 }
}

// Static layers are rebuilt only on changes to land, architecture or track
// layout. The moving hands and boarding cues have their own small layer.
export class StationDiorama{
 private garden:Graphics;
 private floor:Graphics;
 private wall:Graphics;
 private platform:Graphics;
 private live:Graphics;
 private signature='';
 private houses:ReturnType<typeof neighbourhood>=[];
 private clocks:{x:number,y:number}[]=[];
 constructor(scene:Phaser.Scene,private theme:GraphicsTheme,private draw:Draw){
  const layer=(depth:number)=>scene.add.graphics().setDepth(depth);
  this.garden=layer(-.95);
  this.floor=layer(.08).setAlpha(.82);
  this.wall=layer(9*T+1);
  this.platform=layer(2);
  this.live=layer(3);
 }
 update(s:State,original:boolean,elapsed:number,animate:boolean,night:number){
  const level=s.progress.level;
  const hall=this.theme.active(level===1?'hall':'level'+level);
  const platform=this.theme.active(level===1?'platform':'level'+level);
  const district=this.theme.active('district');
  this.garden.setVisible(district);
  this.floor.setVisible(hall&&original);
  this.wall.setVisible(hall&&original);
  this.platform.setVisible(platform);
  this.live.setVisible(platform);
  if(!hall&&!platform&&!district)return;
  const sig=[level,s.progress.land.join(','),...s.rail.lanes.map(l=>[l.id,l.row,l.platform,l.offset,l.usage].join(',')),
   ...s.items.filter(i=>i.y>=22||isShop(i.kind)||i.kind==='ticket'||i.kind==='infoDesk').map(i=>i.kind+','+i.x+','+i.y)].join('|');
  if(this.signature!==sig){
   this.signature=sig;
   mosaic(this.floor.clear(),level);
   serviceMats(this.floor,s);
   facade(this.wall.clear(),level);
   this.houses=neighbourhood(level,s.progress.land);
   this.neighbours();
   this.platforms(s);
  }
  if(district)for(const [i,h] of this.houses.entries()){
   const w=h.size*T,height=w*360/384;
   this.draw('house'+i,this.theme.key('district_house'+h.model),h.x*T,h.y*T-height/2,-.8,1,w,height);
   if(night>.1&&this.theme.active('verge')){
    const dx=[.26,.26,.29,.26,.32,.29][h.model]*w;
    const y=h.y*T-height*(h.model===2?.51:.22);
    for(const sign of [-1,1]){
     this.draw('districtLight'+i+':'+sign,this.theme.key('life_glow'),h.x*T+sign*dx,y,8995,.55*night,w*.54,w*.49)
      .setTint(h.model===5?0x9adeff:0xffbd6a).setBlendMode(1);
    }
   }
  }
  if(!platform)return;
  const g=this.live.clear();
  for(const {x,y} of this.clocks)hands(g,x,y,7,s.minute);
  for(const trip of s.rail.trips){
   if(trip.phase!=='stopped'||!doorFrame(trip,s.minute))continue;
   const lane=s.rail.lanes.find(l=>l.id===trip.lane);
   if(!lane)continue;
   for(const u of boardingMarks(trip,lane)){
    const x=u*T,y=lane.row*T-18;
    const shift=animate?Math.round(Math.sin(elapsed*.006)*2):0;
    for(const d of [-8,6])box(g,x+d,y-5,2,11,0x12685f);
    for(const v of [y-5+shift,y+shift]){
     g.fillStyle(0x165e53).fillTriangle(x-5,v,x+5,v,x,v+5);
     g.fillStyle(0xfff0ae).fillTriangle(x-3,v,x+3,v,x,v+3);
    }
   }
  }
 }
 private neighbours(){
  const g=this.garden.clear();
  for(const h of this.houses){
   const x=h.x*T,y=h.y*T,w=h.size*T;
   const base=20*T;
   // Each front walk meets the same narrow, paved street.
   box(g,x-13,y,26,base-y,0x797759,.72);
   for(let v=y;v<base;v+=8)box(g,x-12,v,24,7,0xe2c495);
   box(g,x-w*.48,y-6,w*.96,17,0x466845,.4);
   box(g,x-w*.45,y-5,w*.90,10,0xd9b987);
   box(g,x-14,y+4,28,3,0xffdfa8);
   for(const sign of [-1,1]){
    const u=x+sign*w*.29;
    box(g,u-w*.14,y+11,w*.28,9,0x456544,.55);
    planter(g,u,y+16,Math.floor(w*.25),0xeb6247);
    for(let v=y+26;v<base-6;v+=14){
     const a=x+sign*21;
     g.fillStyle(0x416d4c).fillCircle(a,v,6);
     g.fillStyle(0x639746).fillCircle(a,v-2,5);
     box(g,a-2,v-6,4,2,0xb8cf56);
    }
   }
  }
  for(const sign of [-1,1]){
   const extent=sign===1?0:84*T;
   const last=this.houses.filter(h=>sign===1?h.x<18:h.x>66);
   const length=Math.max(...last.map(h=>(sign===1?h.x:84-h.x)+h.size/2))*T;
   const start=sign===1?extent:extent-length;
   box(g,start,20*T-3,length,17,0x968462);
   box(g,start,20*T-2,length,14,0xe6ce9c);
   for(let u=start+8;u<start+length;u+=16)box(g,u,20*T-2,1,14,0xb69d74);
  }
 }
 private platforms(s:State){
  const g=this.platform.clear();
  this.clocks=[];
  for(const lane of s.rail.lanes){
   if(!lane.platform)continue;
   const start=platformStart(lane),end=start+lane.platform;
   const y=lane.row*T,edge=y-4;
   const accent=platformUsage(lane)==='cargo'?0x965732:[0x27796f,0xab5142,0x496fab][(lane.id-1)%3];
   for(let i=start;i<end;i++){
    if(i===bridgeX)continue;
    const x=i*T;
    box(g,x,edge,T,3,accent);
    box(g,x+2,edge,T-4,1,cream,.8);
    if((i-start)%4===0){
     box(g,x+2,y-11,12,3,0xfff2cb);
     box(g,x+6,y-13,4,2,0xfff2cb);
    }
    // Painted edging at the back of the platform. Keep the hall doors clear.
    if(i!==40&&i!==41)box(g,x,y-46,T,2,accent,.7);
   }
   for(const f of platformDecor(lane,s.items)){
    const x=f.x*T,b=y-32+(lane.id!==1&&f.kind==='clock'?13:0);
    box(g,x-12,b-2,24,4,ink,.22);
    if(f.kind==='clock'){
     box(g,x-3,b-17,6,17,ink);box(g,x-1,b-15,2,14,brass);
     box(g,x-6,b-3,12,3,ink);
     for(const [r,c] of [[11,ink],[10,brass],[8,cream]])g.fillStyle(c).fillCircle(x,b-19,r);
     for(const sign of [-1,1]){
      box(g,x-1,b-20+sign*6,2,2,ink);
      box(g,x-1+sign*6,b-20,2,2,ink);
     }
     this.clocks.push({x,y:b-19});
    }else if(f.kind==='flowers'){
     planter(g,x,b,32,0xef7251);
    }else{
     for(const u of [x-13,x+1]){
      box(g,u,b-12,13,12,ink);box(g,u+1,b-11,11,10,0xb97042);
      box(g,u+5,b-11,3,10,brass);box(g,u+1,b-8,11,2,cream);
     }
    }
   }
  }
 }
}
