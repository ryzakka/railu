import {waitingCorners} from './hall-life';
import {settlement,plotDistrict,type DistrictPlan} from './districts';
import {cityRank} from './city-projects';
import {townFacade,solarAngle} from './miniature-layout';
import type Phaser from 'phaser';
import type {GraphicsTheme} from './graphics-theme';
import {TILE as T,catalog,type State} from './state';
import {platformStart,platformUsage} from './railway';
import {bridgeX} from './passengers';
import {preferences} from './experience';
import {isFloor} from './catalog';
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

// Low contrast inlaid borders keep the walking surface visually flat. The
// same station colours run through the brass wheel, hills and viaducts.
function marquetry(g:Graphics,x:number,y:number,level:number,east:boolean){
 const {front,upper,highlight,rib}=hallPalette(level);
 const veneer=0x874629;
 const frame=(inset:number,color:number,alpha:number)=>{
  const w=121-inset,h=39-inset,c=14-inset;
  g.fillStyle(color,alpha).fillPoints([
   {x:x-w+c,y:y-h},{x:x+w-c,y:y-h},{x:x+w,y:y-h+c},{x:x+w,y:y+h-c},
   {x:x+w-c,y:y+h},{x:x-w+c,y:y+h},{x:x-w,y:y+h-c},{x:x-w,y:y-h+c},
  ],true);
 };
 frame(0,veneer,.55);frame(2,cream,.9);frame(4,front,.82);
 frame(7,highlight,.8);frame(8,upper,.83);
 for(const d of [-1,1]){
  const bar=(u:number,v:number,w:number,h:number,color:number,a=1)=>
   box(g,x+(d===1?u:-u-w),y+v,w,h,color,a);
  if((d===1)===east){
   g.fillStyle(highlight,.86).fillCircle(x+d*76,y-15,9);
   bar(47,-22,19,2,cream,.68);bar(54,-19,22,1,cream,.68);
  }else{
   g.fillStyle(cream).fillCircle(x+d*71,y-19,8);
   g.fillStyle(upper).fillCircle(x+d*67,y-22,7);
   for(const [u,v] of [[48,-23],[57,-14],[84,-22],[102,-17]])diamond(g,x+d*u,y+v,2,cream);
  }
  for(const [u,w,h,c] of [[44,21,20,rib],[66,18,9,rib],[92,20,24,rib],[83,25,15,front],[55,25,13,front]]){
   g.fillStyle(c,.92).fillTriangle(x+d*(u-w),y-1,x+d*u,y-h,x+d*(u+w),y-1);
  }
  for(let i=0;i<5;i++){
   const u=30+i*15;
   bar(u,6,15,15,highlight,.92);
   g.fillStyle(front).fillCircle(x+d*(u+8),y+15,6);
   bar(u+2,15,12,7,front);
  }
  bar(28,3,78,3,cream);bar(30,22,75,1,rib);
  for(const [i,width] of [67,57,46].entries())bar(30,24+i*2,width,1,rib,.74);
  for(const sign of [-1,1]){
   const u=x+d*125,v=y+sign*29;
   diamond(g,u,v,6,veneer);diamond(g,u,v,4,cream);diamond(g,u,v,2,front);
  }
  for(const u of [101,108,113])diamond(g,x+d*u,y-8,3,highlight);
 }
 for(const [r,c] of [[33,front],[31,highlight],[29,cream],[26,front],[22,upper],[18,highlight],[16,cream]]){
  g.fillStyle(c).fillCircle(x,y,r);
 }
 for(let i=0;i<12;i++){
  const a=i*Math.PI/6,dx=Math.cos(a),dy=Math.sin(a);
  g.lineStyle(2,front).lineBetween(x,y,x+16*dx,y+16*dy);
  diamond(g,x+22*dx,y+22*dy,2,highlight);
 }
 g.fillStyle(front).fillCircle(x,y,7);
 diamond(g,x,y,5,highlight);
 // A single wash over the entire motif avoids dark seams between overlapping shapes.
 frame(0,level<=3?0xedc08d:0xd7e3ea,.4);
}

// Small fans at the corners of the parquet and at the ends of the aisle.
function fan(g:Graphics,x:number,y:number,dx:number,dy:number,level:number){
 const {front,highlight}=hallPalette(level);
 for(const [u,v] of [[2,21],[6,16],[14,14],[16,6],[21,2]]){
  g.lineStyle(3,front,.64).lineBetween(x,y,x+dx*u,y+dy*v);
  diamond(g,x+dx*u,y+dy*v,2,highlight);
 }
 diamond(g,x,y,5,front);diamond(g,x,y,3,cream);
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
 // Outbound turquoise and inbound terracotta inlays flank the compass.
 for(const direction of [-1,1]){
  const u=x-direction*12;
  for(const mid of [12*T,18*T]){
   for(const offset of [-4,3]){
    const v=mid+offset;
    const color=direction===1?0x236563:0xa75335;
    for(let d=0;d<5;d++)for(const side of [-1,1]){
     box(g,u+side*d-1,v-direction*d,3,2,color,.82);
     box(g,u+side*d-1,v-direction*d+2,2,1,cream,.85);
    }
   }
  }
 }
 // The two wings have a matching inlaid border. Custom floor tiles paint over it.
 for(const [l,r] of [[19,39],[43,65]]){
  for(const dx of [-1,1])for(const dy of [-1,1]){
   fan(g,(dx===1?l:r)*T+dx*10,(dy===1?10:20)*T+dy*10,dx,dy,level);
  }
  marquetry(g,(l+r)*T/2,15*T,level,l>41);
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
  if(k==='bench'||k==='premiumBench'||k==='waitingSeatRow'){
   const w=catalog[k].w*T,x=i.x*T,y=i.y*T;
   if(i.y>=10&&i.y<=18){
    const family=k==='waitingSeatRow';
    box(g,x-3,y+5,w+6,T+6,ink,.4);
    box(g,x-2,y+5,w+4,T+4,family?0x297476:0x964f3e,.88);
    for(let n=0;n<2;n++)box(g,x-1,y+6+n*(T+1),w+2,1,brass);
    for(let n=8;n<w;n+=T)diamond(g,x+n,y+T+2,3,cream);
   }
  }
  if(k==='ticket'){
   for(let n=0;n<4;n++){
    const v=(i.y+2+n)*T;
    if(v>19*T)break;
    for(const d of [-1,1])box(g,(i.x+1.5)*T+d*10,v,2,9,0x367672,.65);
   }
  }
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

// Flower boxes hang on the cutaway wall, clear of the central exit.
function balustrade(g:Graphics,level:number){
 const {front,highlight,rib}=hallPalette(level);
 const y=21*T;
 for(const [left,right] of [[19,40],[42,65]]){
  const mid=(left+right)*T/2;
  for(const d of [-1,1]){
   const x=mid+d*108;
   for(const offset of [-24,24]){
    box(g,x+offset-3,y-15,6,14,ink);
    box(g,x+offset-2,y-14,4,12,rib);
    box(g,x+offset-1,y-12,2,9,front);
    box(g,x+offset-3,y-14,6,2,highlight);
   }
   box(g,x-21,y-8,42,8,ink,.46);
   planter(g,x,y-2,40,d===1?0xff9e88:0xffca50);
   for(const offset of [-18,18])diamond(g,x+offset,y-5,2,highlight);
  }
  for(const d of [-1,1]){
   box(g,mid+(d===1?9:-76),y-9,67,2,rib,.58);
   diamond(g,mid+d*76,y-8,3,highlight);
  }
  diamond(g,mid,y-8,7,ink);diamond(g,mid,y-8,6,highlight);
  diamond(g,mid,y-8,4,front);diamond(g,mid,y-8,2,cream);
 }
}

// Static layers are rebuilt only on changes to land, architecture or track
// layout. The moving hands and boarding cues have their own small layer.
export class StationDiorama{
 private garden:Graphics;
 private shade:Graphics;
 private street:Graphics;
 private fans:Graphics;
 private floor:Graphics;
 private wall:Graphics;
 private ledge:Graphics;
 private platform:Graphics;
 private live:Graphics;
 private signature='';
 private houses:ReturnType<typeof neighbourhood>=[];
 private clocks:{x:number,y:number}[]=[];
 constructor(scene:Phaser.Scene,private theme:GraphicsTheme,private draw:Draw){
  const layer=(depth:number)=>scene.add.graphics().setDepth(depth);
  this.garden=layer(-.95);
  this.shade=layer(-.91);
  this.street=layer(-.72);
  this.fans=layer(9*T+2);
  this.floor=layer(.08).setAlpha(.82);
  this.wall=layer(9*T+1);
  this.ledge=layer(21*T+1);
  this.platform=layer(2);
  this.live=layer(3);
 }
 update(s:State,original:boolean,elapsed:number,animate:boolean,night:number){
  const level=s.progress.level;
  const hall=this.theme.active(level===1?'hall':'level'+level);
  const platform=this.theme.active(level===1?'platform':'level'+level);
  const district=this.theme.active('district');
  // The station can request its houses even before a depot is available.
  const modern=district&&this.theme.key('town_0')!=='town_0';
  this.garden.setVisible(district);
  this.street.clear().setVisible(district);
  this.shade.clear().setVisible(district);
  this.fans.clear().setVisible(hall&&original);
  if(hall&&original)this.ventilation(animate?elapsed:0);
  this.floor.setVisible(hall&&original);
  this.wall.setVisible(hall&&original);
  this.ledge.setVisible(hall&&original);
  this.platform.setVisible(platform);
  this.live.setVisible(platform);
  if(!hall&&!platform&&!district)return;
  const plan=s.progress.book?.city?.districts;
  const sig=[level,...Object.values(plan?.levels??{}),s.progress.land.join(','),...s.rail.lanes.map(l=>[l.id,l.row,l.platform,l.offset,l.usage].join(',')),
   ...s.items.filter(i=>i.y>=22||!isFloor(i.kind)).map(i=>i.kind+','+i.x+','+i.y)].join('|');
  if(this.signature!==sig){
   this.signature=sig;
   mosaic(this.floor.clear(),level);
   serviceMats(this.floor,s);
   waitingCorners(this.floor,s);
   facade(this.wall.clear(),level);
   balustrade(this.ledge.clear(),level);
   this.houses=neighbourhood(level,s.progress.land);
   this.neighbours(plan);
   this.platforms(s);
  }
  const rank=cityRank(s.progress.book?.city)+settlement(plan).tier;
  const sun=solarAngle(s.minute);
  if(district)for(const [i,h] of this.houses.entries()){
   const lot=townFacade(Math.min(6,level+(i<rank?1:0)+(plan?.levels[plotDistrict(h.x)]??0)),(h.x>42?2:0)+(h.y===18?1:0),h.size*T,(h.y-8)*T);
   const w=modern?lot.size:h.size*T,height=modern?w:w*360/384;
   const x=h.x*T,y=h.y*T;
   const districtKey=plotDistrict(h.x);
   const cafe=modern&&districtKey==='market'&&(plan?.levels.market??0)<3;
   const key=cafe?'town_coffee':modern?'town_'+lot.model:'district_house'+h.model;
   const street=this.street,minute=s.minute%1440;
   const phase=animate?elapsed/690+i:0;
   const open=minute>=360&&minute<1260;
   if(modern&&plan?.tenants?.[districtKey]){
    const u=x-w*.26,v=y+4;
    street.fillStyle(ink,.23).fillEllipse(u,v,36,9);
    if(districtKey==='homes'){
     for(const d of [-9,9])street.lineStyle(2,ink).strokeCircle(u+d,v-5,6);
     street.lineStyle(2,0xda5843).strokeTriangle(u-9,v-5,u,v-5,u-4,v-15).lineBetween(u,v-5,u+7,v-15).lineBetween(u+9,v-5,u+6,v-17);
    }else if(districtKey==='market'){
     box(street,u-13,v-15,26,15,0x81503c);
     if(open)for(let j=0;j<7;j++)street.fillStyle(j%2?0xe87742:0xf6ba48).fillCircle(u-10+j*3,v-9+j%2*3,3);
     for(let j=-3;j<=3;j++)box(street,u+j*4-2,v-21,4,7,j%2?cream:0xc34d41);
    }else{
     box(street,u,v-32,3,32,ink);
     box(street,u-10,v-31,23,16,0x195565);
     box(street,u-7,v-23,17,3,cream);
     box(street,u-7,v-27,4,4,cream);
     box(street,u-2,v-26,12,3,cream);
     if(night>.1)street.fillStyle(0xffbc50,.19*night).fillCircle(u,v-22,17);
    }
   }
   if(cafe){
    for(const sign of [-1,1]){
     const u=x+sign*w*.245;
     if(!open){
      box(street,u-w*.113,y-w*.202,w*.226,w*.136,ink);
      for(let n=0;n<6;n++)box(street,u-w*.108,y-w*(.2-.022*n),w*.216,w*.016,0x5c6c75);
     }else if(animate){
      for(let j=0;j<3;j++){
       const f=(phase*.3+j/3)%1;
       street.fillStyle(cream,(1-f)*.7).fillCircle(u+2*Math.sin(f*5),y-w*.74-f*18,1+f*2);
      }
     }
    }
   }
   if(plan?.works?.district===districtKey&&s.minute<plan.works.until){
    for(const d of [-.42,0,.42])box(street,x+w*d,y-w*.66,3,w*.67,0x835235);
    for(const d of [.06,.33,.64]){
     box(street,x-w*.45,y-w*d,w*.9,4,ink);
     box(street,x-w*.45,y-w*d,w*.9,2,0xffc464);
    }
    const u=x+Math.cos(phase*.5)*w*.35;
    street.fillStyle(ink).fillCircle(u,y-9,5);
    box(street,u-4,y-8,8,6,0x296e78);box(street,u-5,y-14,10,4,brass);
   }
   if(modern&&!cafe&&open&&s.progress.weather==='clear'&&districtKey==='homes'&&w>=60){
    const left=x-w*.4;
    for(const d of [0,33])box(street,left+d,y,2,14,0x67514a);
    for(let n=0;n<4;n++){
     const a=left+n*8+1,b=y+1+(n===1||n===2?1:0);
     box(street,a,b,8,1,ink);
     const shade=[0xeaffdd,0xe68554,0x48788d,0xffcb62][n];
     box(street,a+1,b,6,5,shade);
     box(street,a+1+Math.round(Math.sin(phase*2+n)),b+5,6,2,shade);
     box(street,a+2,b,1,4,cream);
    }
   }
   const u=x+w*.37;
   for(let j=0;j<4;j++){
    const a=u+j*3+Math.round(Math.sin(phase+j)),b=y+10+j%2*3;
    street.fillStyle(0x315f43).fillCircle(a,b,4);
    street.fillStyle(0x9cc958).fillCircle(a-1,b-2,2);
    box(street,a,b-3,2,2,j%2?cream:0xf27549);
   }
   this.draw('house'+i,this.theme.key(key),x,y-height/2,-.8,1,w,height);
   const dx=sun.dx*.72,dy=sun.dy;
   if(preferences.weather&&s.progress.weather==='clear')this.shade.fillStyle(0x203545,.24*sun.strength)
    .fillPoints([{x:x-w*.42,y:y-1},{x:x+w*.42,y:y-1},{x:x+w*.42+dx,y:y+dy},{x:x-w*.42+dx,y:y+dy}],true);
   if(night>.1&&this.theme.active('verge')){
    if(cafe&&!open)continue;
    const asleep=!cafe&&(minute>=1280+i*26%150||minute<265+i*17%85);
    if(asleep&&i%3!==1)continue;
    if(modern&&!cafe&&!asleep&&lot.upper>0){
     for(const d of [-1,1]){
      this.draw('attic'+i+':'+d,this.theme.key('life_glow'),x+d*w*.25,y-lot.upper,8995,.65*night,w*.43,w*.25)
       .setTint(lot.model===6||lot.model===7?0xa8ddff:0xffc071).setBlendMode(1);
     }
    }
    const dx=[21,20,25,24,23,22][h.model]*w/96;
    const groundFloor=y-(modern?lot.ground:height*17/90);
    for(const sign of [-1,1]){
     if(sign===1&&(asleep||minute<340+(i%3)*15))continue;
     this.draw('districtLight'+i+':'+sign,this.theme.key('life_glow'),x+sign*dx,groundFloor,8995,.55*night,w*.54,w*(modern ? .27 : .49))
      .setTint(h.model===5?0x9adeff:0xffbd6a).setBlendMode(1);
    }
   }
  }
  if(!platform)return;
  const g=this.live.clear();
  for(const {x,y} of this.clocks){
   hands(g,x,y,7,s.minute);
   if(s.studio?.theme===1)planter(g,x,y+17,26,0xf08067);
   if(s.studio?.theme===2){
    for(let j=-2;j<=2;j++){
     const u=x+j*10,v=y-12+Math.abs(j)*-2;
     box(g,u-5,v,11,1,ink);
     g.fillStyle(j%2?brass:0xc14947).fillTriangle(u-3,v,u+3,v,u,v+6);
    }
   }
  }
  for(const trip of s.rail.trips){
   const approaching=trip.phase==='entering'&&trip.scheduled-s.minute<6;
   if(!approaching&&(trip.phase!=='stopped'||!doorFrame(trip,s.minute)))continue;
   const lane=s.rail.lanes.find(l=>l.id===trip.lane);
   if(!lane)continue;
   const down=!approaching&&s.minute-trip.since<1;
   const last=!approaching&&Math.max(trip.meeting?.until??0,trip.since+trip.service.dwell)-s.minute<=4;
   for(const u of boardingMarks(approaching?{...trip,phase:'stopped'}:trip,lane)){
    const x=u*T,y=lane.row*T-18;
    const shift=animate?Math.round(Math.sin(elapsed*.006)*2):0;
    for(const d of [-8,6])box(g,x+d,y-5,2,11,last?0xe86238:0x12685f);
    if(approaching||down){
     for(const d of [-1,1])for(let i=0;i<3;i++)box(g,x+d*7,y-i*5,3,2,brass);
     if(down)g.fillStyle(cream).fillTriangle(x-4,y,x+4,y,x,y-6);
     continue;
    }
    for(const v of [y-5+shift,y+shift]){
     g.fillStyle(0x165e53).fillTriangle(x-5,v,x+5,v,x,v+5);
     g.fillStyle(0xfff0ae).fillTriangle(x-3,v,x+3,v,x,v+3);
    }
   }
  }
 }
 private ventilation(time:number){
  const g=this.fans;
  for(const col of [26,56]){
   const x=col*T,y=9*T-8;
   box(g,x-2,y-17,4,18,ink);
   for(const [r,c] of [[10,ink],[9,brass],[8,0x365052]])g.fillStyle(c).fillCircle(x,y,r);
   for(let i=0;i<3;i++){
    const a=time*.006+i*2*Math.PI/3;
    const u=x+Math.round(6*Math.cos(a)),v=y+Math.round(6*Math.sin(a));
    g.lineStyle(3,cream,.95).lineBetween(x,y,u,v);
   }
   box(g,x-2,y-2,4,4,brass);
  }
 }
 private neighbours(plan?:DistrictPlan){
  const g=this.garden.clear();
  for(const h of this.houses){
   const x=h.x*T,y=h.y*T,w=h.size*T;
   const base=20*T;
   // Drain, roadside gravel and a pair of sagging lines over the verge.
   box(g,x-w*.48,base+1,w*.96,4,0x46464a);
   box(g,x-w*.48,base+2,w*.96,2,0x729699);
   for(let j=0;j<Math.floor(w*.9);j++){
    const a=x-w*.45+j,b=base+6+(j*j*17+j*11)%23;
    box(g,a,b,1+j%3,1+j%2,[0x918454,0xc4b474,0x557541][j%3],.72);
   }
   for(const d of [-1,1]){
    const u=x+d*w*.42;
    box(g,u-2,base-38,4,34,0x573e3a);
    box(g,u-1,base-37,2,33,0xbd8156);
    box(g,u-6,base-36,12,3,ink);
   }
   for(let j=0;j<30;j++){
    const v=base-35+6*Math.sin(j*Math.PI/30);
    box(g,x-w*.42+j*w*.028,v,w*.028+1,1,ink);
   }
   // Patches of worn earth around the yard, with a fence on the street side.
   for(let j=0;j<6;j++){
    const u=x+(j-2.5)*w*.13;
    g.fillStyle(j%2?0x8a8950:0xc8b07b,.35).fillEllipse(u,y+8+j%3*2,w*.35,19+j*2);
   }
   for(const d of [-1,1]){
    const a=x+d*17,b=x+d*(w*.48);
    for(const dy of [3,7])box(g,Math.min(a,b),base-14+dy,Math.abs(a-b),2,0x845339);
    for(let u=17;u<w*.48;u+=6){
     box(g,x+d*u,base-13,4,11,0x674534);
     box(g,x+d*u,base-14,3,10,0xca9162);
     box(g,x+d*u,base-14,3,2,cream);
    }
   }
   // Each front walk meets the same narrow, paved street.
   box(g,x-13,y,26,base-y,0x797759,.72);
   for(let v=y;v<base;v+=8)box(g,x-12,v,24,7,0xe2c495);
   box(g,x-w*.48,y-6,w*.96,17,0x466845,.4);
   box(g,x-w*.45,y-5,w*.90,10,0xd9b987);
   box(g,x-14,y+4,28,3,0xffdfa8);
   // One enamel pennant per completed stage, on the garden side of the fence.
   const key=plotDistrict(h.x);
   const color={homes:0x168578,market:0xd96532,junction:0x3865ac}[key];
   for(let j=0;j<(plan?.levels[key]??0);j++){
    const u=x-20-j*11,v=base-30;
    box(g,u,v,2,20,0x624231);
    box(g,u-1,v-2,4,3,brass);
    box(g,u+2,v+1,8,9,0x513b40);
    box(g,u+2,v,8,9,color);
    box(g,u+2,v+6,8,2,cream);
   }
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
   if(!last.length)continue;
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
    // Tactile paving and a second band of recessed, colour-coded tiles.
    box(g,x,y-10,T,5,0x915e39,.45);
    box(g,x,y-10,T-1,4,0xf8bd5c);
    for(let u=1;u<T;u+=4)box(g,x+u,y-9,2,2,cream,.84);
    if(i!==40&&i!==41){
     box(g,x,y-42,T,1,accent,.45);
     if((i-start)%3===0)diamond(g,x+8,y-42,3,accent);
    }
    box(g,x,edge,T,3,accent);
    box(g,x+2,edge,T-4,1,cream,.8);
    if((i-start)%4===0){
     box(g,x+2,y-11,12,3,0xfff2cb);
     box(g,x+6,y-13,4,2,0xfff2cb);
    }
    // Painted edging at the back of the platform. Keep the hall doors clear.
    if(Math.abs(i-41)>4&&(i-start)%8===3&&i<end-2){
     // Painted platform sectors, flush with the paving and clear of the tactile strip.
     const sector=Math.floor((i-start)/8);
     box(g,x-2,y-31,20,14,accent,.76);box(g,x-1,y-30,18,12,cream,.95);
     const glyph=['010101111101101','110101110101110','111100100100111','110101101101110','111100110100111','111100110100100','111100101101111','101101111101101'][sector%8];
     for(let bit=0;bit<15;bit++)if(glyph[bit]==='1')box(g,x+5+(bit%3)*2,y-29+Math.floor(bit/3)*2,2,2,accent);
    }
    if(i!==40&&i!==41)box(g,x,y-46,T,2,accent,.7);
   }
   for(const [slot,f] of platformDecor(lane,s.items).entries()){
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
     if(slot%3===1){
      // A low baggage cart with strapped cases and a folded handle.
      for(const dx of [-9,9])g.fillStyle(ink).fillCircle(x+dx,b,3);
      box(g,x-14,b-4,28,3,ink);box(g,x-14,b-4,28,1,brass);
      box(g,x+12,b-16,2,13,ink);box(g,x+11,b-16,6,2,ink);
      for(const dx of [-12,0]){
       const top=b-(dx?14:18);
       box(g,x+dx+3,top-2,5,3,ink);box(g,x+dx,top,11,b-top-4,ink);
       box(g,x+dx+1,top+1,9,b-top-6,dx?0xbf6739:0x3b6571);
       box(g,x+dx+3,top+1,1,b-top-6,cream);
      }
     }else planter(g,x,b,32,0xef7251);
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
