import {RefinedShadows,type Sun} from './refined-shadows';
import {plantPaddy} from './refined-fields';
import {residentPose,townFacade,windowLight} from './miniature-layout';
import {terrainHash} from './scene-detail';
import type Phaser from 'phaser';
import type {GraphicsTheme} from './graphics-theme';
import {drawRoad} from './terrain-art';
import {depotWidth} from './depot';
import {TILE as T} from './state';
import {bankWidth,boatPose,countryPlots,countryClearance,riverLine,shopSign,villageLot} from './country-layout';

type Graphics=Phaser.GameObjects.Graphics;
const ink=0x293b42,cream=0xffe7ae;
const rect=(g:Graphics,x:number,y:number,w:number,h:number,c:number,alpha=1)=>
 g.fillStyle(c,alpha).fillRect(Math.round(x),Math.round(y),w,h);

// This scenery lives on the same grass as the depot extension. Everything
// belongs to the depot group and is removed with it on a theme/layout change.
export class RefinedCountry{
 private residents:{actor:Phaser.GameObjects.Sprite,group:string,x:number,y:number}[]=[];
 private shadows:RefinedShadows;
 private theme:GraphicsTheme;
 private live:Graphics;
 private river:Graphics;
 private boat?:Phaser.GameObjects.Image;
 private lantern?:Phaser.GameObjects.Image;
 private grove:Phaser.GameObjects.Image[]=[];
 private umbrellas:Graphics;
 private lamps:{image:Phaser.GameObjects.Image,address?:number,shop?:boolean}[]=[];
 private scene:Phaser.Scene;
 constructor(scene:Phaser.Scene,theme:GraphicsTheme,group:Phaser.GameObjects.Group,lanes:number,level:number){
  this.theme=theme;
  this.shadows=new RefinedShadows(scene,group,-.904);
  this.scene=scene;
  const banks=scene.add.graphics().setDepth(-.95);
  this.river=scene.add.graphics().setDepth(-.94);
  this.live=scene.add.graphics().setDepth(-.93);
  const bridge=scene.add.graphics().setDepth(-.91);
  group.addMultiple([banks,this.river,this.live,bridge]);
  const lots=scene.add.graphics().setDepth(-.87);
  this.umbrellas=scene.add.graphics().setDepth(-.77);
  group.addMultiple([lots,this.umbrellas]);
  const pathLamp=(x:number,y:number,size:number)=>{
   const image=scene.add.image(x,y,'fx_lamp_warm_small').setBlendMode('ADD')
    .setDepth(8993).setDisplaySize(size,size*.84);
   group.add(image);this.lamps.push({image});
   return image;
  };
  const upper=lanes===3?12:15,lower=lanes===3?upper:23;
  // Off-station footpaths never cross the last track reserve or depot lead.
  const streets=[[95,upper],[139,upper],[20,65],[57,65]];
  if(level>=3)streets.push([117,lower],[163,lower]);
  if(level>=5)streets.push([32,65],[74,65]);
  if(lanes===1)streets.push([29,37],[53,37]);
  for(const [i,[x,y]] of streets.entries()){
   const person=i%2?'p_casual_woman':'p_casual_man';
   const actor=scene.add.sprite(x*T,y*T+9,person,person+'_idle_north_0').setOrigin(.5,1)
    .setDepth(-.78).setVisible(false);
   group.add(actor);
   this.residents.push({actor,group:person,x:x*T,y:y*T+9});
  }
  // Thin telephone wires stay behind the eaves.
  const wires=scene.add.graphics().setDepth(-.905);
  group.add(wires);
  for(const y of lanes===1?[37,65]:[65]){
   const posts=y===37?[11,24,38,55,71]:[2,16,28,39,55,73,87];
   for(const [i,col] of posts.entries()){
    const x=col*T,b=y*T-1;
    if(i){
     const start=posts[i-1]*T;
     for(const offset of [0,5]){
      for(let j=0;j<18;j++){
       const point=(k:number)=>b-47+offset+Math.round(8*Math.sin(k*Math.PI/18));
       wires.lineStyle(1,ink,.67).lineBetween(start+(x-start)*j/18,point(j),start+(x-start)*(j+1)/18,point(j+1));
      }
     }
    }
    rect(lots,x-2,b-50,5,51,ink);rect(lots,x-1,b-50,2,49,0xba8a5b);
    rect(lots,x-7,b-47,15,3,ink);rect(lots,x-6,b-46,13,1,0xd6b584);
    for(const u of [-5,5])rect(lots,x+u,b-50,2,4,0x799bac);
    rect(lots,x-3,b-21,7,9,ink);rect(lots,x-2,b-20,5,7,0x93a19b);
   }
  }
  drawRoad(banks,84*T,(depotWidth-84)*T);
  for(let i=0;i<20;i++){
   const x=(86+5*i)*T;
   if(theme.active('town')&&(i===2||i===12)){
    group.add(scene.add.image(x,3.55*T,theme.key('town_stop')).setDisplaySize(59,59).setOrigin(.5,1).setDepth(-.9));
    continue;
   }
   const key=theme.key('tree'+Math.floor(terrainHash(i*97,13)*3));
   const scale=theme.scale(key)*(.73+.27*terrainHash(i*27,42));
   group.add(scene.add.image(x+Math.round(12*Math.sin(i)),3.4*T-i%4*3,key)
    .setScale(scale).setOrigin(.5,1).setDepth(-.9));
  }
  // Connect both streets to the road through the gaps between the plots.
  for(const y of new Set([upper,lower])){
   rect(banks,84*T,y*T,(depotWidth-84)*T,13,0x997a5c);
   rect(banks,84*T,y*T+1,(depotWidth-84)*T,10,0xe2c495);
   for(let x=84;x<depotWidth;x++)rect(banks,x*T,y*T+1,1,10,0xb79e89);
  }
  const joinY=Math.max(20,lower)*T;
  rect(banks,84*T,upper*T,13,joinY-upper*T+12,0x997a5c);
  rect(banks,84*T+1,upper*T+1,11,joinY-upper*T+10,0xe2c495);
  rect(banks,84*T-1,20*T-2,10,13,0xe2c495);
  for(const x of [108,156]){
   const h=(lower-7)*T;
   rect(banks,x*T-7,7*T+6,14,h,0x997a5c);
   rect(banks,x*T-6,7*T+6,12,h,0xe2c495);
   for(let y=8;y<=lower;y++)rect(banks,x*T-6,y*T,12,1,0xb79e89);
  }
  for(const {model,x,y,w} of countryPlots(lanes)){
   let base=y*T;
   // Keep fields and native groves between the new shops. Use shorter
   // buildings along narrow verges so roofs never project over a railway.
   let clearance=countryClearance(x,y,upper)*T;
   // Urban infill is purely decorative. Leave the rice fields across the
   // footbridge intact even after the station reaches the final level.
   const infill=level>=4&&model===1&&y<38;
   const town=theme.active('town')&&(infill||[0,2,4].includes(model));
   if(town){
    const land=villageLot(x,y,upper,T);
    base=land.base;clearance=land.room;
   }
   const width=town?w*T*(x<84?.90:.96):Math.min(w*T,clearance*448/332);
   if(!infill&&model===1&&theme.active("town")){
    plantPaddy(scene,group,theme,banks,x*T,base,width,clearance);
    continue;
   }
   if(theme.active('town')&&(model===3||model===5)){
    // A grove is several independent crowns. Never stretch one plant to fill a plot.
    const size=Math.min(87,width*.66,clearance*.83)*(.77+.23*terrainHash(x*17,y));
    const reverse=terrainHash(x*29,y)>.5;
    for(const [ox,oy,scale,key] of [
     [-.16,-.14,1,model===3?'13':'14'],[.21,-.05,.77,model===3?'banana':'13'],
     [-.31,0,.43,'12'],[.08,0,.38,'hibiscus']
    ] as const){
     if(scale===.43&&reverse)continue;
     const u=x*T+width*ox*(reverse?-1:1),v=base+size*oy,r=size*scale;
     banks.fillStyle(0x234239,.31).fillEllipse(u+r*.08,v-2,r*.85,r*.22);
     this.shadows.add(u,v,r,true);
     const tree=scene.add.image(u,v,theme.key('town_'+key)).setOrigin(.5,1)
      .setDisplaySize(r,r).setDepth(-.89+oy*.01).setFlipX(x%2===0);
     group.add(tree);this.grove.push(tree);
    }
    continue;
   }
   const plot=x>=84?(Math.floor((x-84)/12)+Number(y>upper))%8
    :y<38?(model===0?4:model===2?5:6):(x<25?7:x<41?6:x<60?4:5);
   const lot=townFacade(level,infill?(x<84?3:0):plot,width,clearance);
   // Shops vary by street. Keep tall residential lots and their lights intact.
   const shopfront=shopSign(lot.model,x,y,upper);
   const key=theme.key(town?'town_'+shopfront:'country_'+model);
   const footprint=town?lot.size:width;
   if(town){
    // A broken ochre verge and worn centre strip tie the door to its street.
    for(let k=0;k<24;k++){
     const u=x*T+(terrainHash(k,x)-.5)*footprint*1.15;
     const v=base-12+terrainHash(y,k)*16;
     banks.fillStyle(k%2?0x7d703e:0xcfad67,.33).fillEllipse(u,v,9+k%6,4);
    }
   }
   for(let i=0;i<7;i++){
    const u=x*T+footprint*(i-3)*.13;
    banks.fillStyle(i%2?0x8f804c:0x6d8248,.27).fillEllipse(u,base-5-i%3*4,footprint*.46,18+i%4*6);
   }
   banks.fillStyle(0x354f3a,.28).fillEllipse(x*T+2,base-8,footprint*.84,14);
   const sprite=scene.add.image(x*T,base,key).setOrigin(.5,1).setDisplaySize(footprint,town?lot.size:width*332/448).setDepth(-.89);
   if(model===3||model===5)sprite.setFlipX(x%3===0);
   group.add(sprite);
   if(town||model===0||model===2||model===4){
    this.shadows.add(x*T,base,footprint);
    const address=Math.floor(x),shop=town&&[1,11,15].includes(lot.model);
    const door=x*T-(!town&&model===4?width*13/112:0);
    const street=x>=84?(y>upper?lower:upper):y<38?37:65;
    rect(banks,door-10,base-1,20,street*T-base+2,0xe2c495);
    if(town){
     for(let v=base+2;v<street*T-1;v+=6){
      rect(banks,door-10,v,20,1,0xb28d6a);
      rect(banks,door-10,v+1,20,1,cream);
     }
     // Leave the centre of the garden fence open to the pavement.
     for(const side of [-1,1]){
      const u=door+side*footprint*.38,v=street*T-2;
      const length=Math.floor(footprint*.23);
      rect(lots,u-length/2,v-5,length,4,ink);
      rect(lots,u-length/2,v-5,length,2,0xe0a066);
      for(let dx=0;dx<length;dx+=7){
       rect(lots,u-length/2+dx,v-8,4,9,0x674435);
       rect(lots,u-length/2+dx+1,v-8,2,7,0xffd18a);
      }
      if(side===(x%3===0?1:-1)&&footprint>90){
       group.add(scene.add.image(u,v-4,theme.key('town_hibiscus'))
        .setOrigin(.5,1).setDisplaySize(22,22).setDepth(-.88));
      }
     }
    }
    if(town&&lot.upper>0){
     for(const d of [-1,1]){
      const upstairs=scene.add.image(door+lot.size*.25*d,base-lot.upper,
       lot.model>=6&&lot.model<=7?'fx_lamp_cool_small':'fx_lamp_warm_small')
       .setDepth(8993).setBlendMode('ADD').setDisplaySize(lot.size*.41,lot.size*.25);
      this.lamps.push({image:upstairs,address});group.add(upstairs);
     }
    }
    const light=scene.add.image(door,base-(town?lot.ground:width*.19),'fx_lamp_warm_small')
     .setDepth(8993).setBlendMode('ADD').setDisplaySize(footprint*.82,footprint*(town ? .27 : .54));
    this.lamps.push({image:light,address,shop});group.add(light);
   }
  }
  // The palms and fruit trees grow in scattered groups beside the path.
  if(theme.active('town')){
   for(const [x,y,w,n] of [
    [8,42,4,14],[12,42.5,3,12],[21,41,3,12],
    [46,42,4,13],[52,42.7,3,12],[62,42,4,14],[72,41.8,3,13],
    [13,59,3,12],[26,58,3,13],[38,60,3,14],[44,58,2.5,12],[56,60,3.5,14],[73,58.5,4,13],
   ]){
    banks.fillStyle(0x264a38,.27).fillEllipse(x*T+4,y*T-1,w*T*.8,11);
    this.shadows.add(x*T,y*T,w*T,true);
    const tree=scene.add.image(x*T,y*T,theme.key('town_'+n)).setOrigin(.5,1)
     .setDisplaySize(w*T,w*T).setDepth(-.90).setFlipX(x%2===0);
    this.grove.push(tree);group.add(tree);
   }
  }
  // The two banks erode independently. Draw nested contours once instead
  // of submitting thousands of separate rectangles on every camera move.
  const river=this.river,end=86*T;
  const edge=(x:number,sign:number,depth=1)=>riverLine(x/T)*T+sign*bankWidth(x/T,sign)*depth;
  if(theme.active('town')){
   for(const [name,x,y,w] of [['cart',45,64.9,46],['gazebo',35,43,72]] as const){
    this.shadows.add(x*T,y*T,w);
    banks.fillStyle(ink,.25).fillEllipse(x*T+4,y*T-1,w,12);
    group.add(scene.add.image(x*T,y*T,theme.key('town_'+name)).setOrigin(.5,1)
     .setDisplaySize(w,w).setDepth(-.88));
   }
   // A short tiled walk links the pavilion to the footbridge landing.
   for(let i=0;i<9;i++){
    const x=35*T-6+i*11;
    rect(banks,x,43*T-1,11,9,0x977653);
    rect(banks,x+1,43*T,10,7,i%3?0xdebe86:0xd0aa75);
    rect(banks,x+1,43*T,10,1,cream);
   }
   const dock=25*T,landing=Math.round(edge(dock,-1));
   rect(banks,dock-7,38*T,14,landing-38*T,0xc4a06a);
   for(let v=38*T;v<landing-22;v+=12){
    rect(banks,dock-7,v,14,1,0xa68968);
    rect(banks,dock-7,v+1,14,1,0xe2c189);
   }
   group.add(scene.add.image(dock,landing+16,theme.key('town_pier')).setOrigin(.5,1)
    .setDisplaySize(49,49).setDepth(-.915));
   this.boat=scene.add.image(0,0,theme.key('town_canoe')).setOrigin(.5,1)
    .setDisplaySize(49,49).setDepth(-.925);
   group.add(this.boat);
   pathLamp(35*T,43*T-17,59);
   pathLamp(dock+11,landing+9,37);
   this.lantern=pathLamp(0,0,33);
  }
  for(const [depth,color] of [[1.21,0x729250],[1.13,0xa2af66],[1.09,0xd8b572],
    [1.025,0x927952],[1,0x365e53],[.96,0x89c6a7],[.89,0x56b7a5],[.72,0x349d9e],[.47,0x258699]]){
   const points=[];
   for(const sign of [-1,1]){
    for(let k=0;k<=end;k+=4){
     const x=sign<0?k:end-k;
     points.push({x,y:Math.round(edge(x,sign,depth))});
    }
   }
   river.fillStyle(color).fillPoints(points,true);
  }
  for(let i=0;i<36;i++){
   const x=19+37*i;
   if(Math.abs(x-41*T)<46)continue;
   const sign=i%3===0?-1:1;
   const y=edge(x,sign,.95);
   river.fillStyle(0x173f49,.26).fillEllipse(x,y,24+i%9,7);
   if(i%3!==1&&theme.active('town')){
    const w=18+i%5*5;
    group.add(scene.add.image(x,y+4,theme.key('town_reeds')).setOrigin(.5,1)
     .setDisplaySize(w,w).setDepth(-.918).setFlipX(i%2===0));
   }
  }
  for(let x=4;x<end-4;x+=11){
   const sign=x%2?1:-1,y=edge(x,sign,1.04);
   rect(river,x,y,5,2,cream,.58);
   if(x%3===0){
    const u=edge(x,sign,.79);
    river.fillStyle(0x236859).fillEllipse(x,u,11,6);
    river.fillStyle(0x7ab853).fillEllipse(x,u-2,9,5);
    if(x%5<2)rect(river,x-2,u-4,4,3,0xffadc2);
   }
  }
  for(let n=0;n<66;n++){
   const x=Math.floor(terrainHash(n,17,4)*end);
   if(Math.abs(x-41*T)<34)continue;
   const y=edge(x,n%2?1:-1,.94+terrainHash(n,7)*.18);
   for(let j=0;j<3;j++){
    const w=3+(n+j*7)%8,u=x+6*j,v=y+(n*j)%6;
    rect(river,u,v,w,4,0x516354);
    rect(river,u+1,v-1,w-1,3,0xa4a183);
    rect(river,u+1,v-1,w/2,1,0xe5d799);
   }
  }
  // Reed beds break up the regular shoreline. Leave both bridge landings clear.
  for(let i=0;i<38;i++){
   const x=15+i*33+Math.round(8*Math.sin(i*3));
   if(Math.abs(x-41*T)<48)continue;
   const y=edge(x,i%3===0?1:-1,1.08);
   for(let n=0;n<7;n++){
    const h=3+(n*7+i)%9,u=x+2*n,v=y+n%3;
    rect(river,u,v-1,4,2,0x476948);
    rect(river,u,v-h,2,h,n%2?0x548348:0x709848);
    rect(river,u,v-h,1,h-1,0xadc365);
    if(n%3===1)rect(river,u,v-h-2,2,3,0x975636);
   }
  }
  for(const [x,y,w] of [[85,43,6],[86,52,5],[71,57,4],[11,56,4],[28,55,3],[58,58,4]]){
   const key=theme.key(theme.active('town')?'town_banana':'country_5');
   group.add(scene.add.image(x*T,y*T,key).setOrigin(.5,1).setDisplaySize(w*T,w*T*.74).setDepth(-.88));
  }
  // A narrow village footpath leads to a wooden footbridge.
  const cx=41*T,cy=Math.round(riverLine(41)*T);
  for(const [x,y,w,h] of [[0,65*T,89*T,19],[cx-12,cy+46,24,73*T-cy-46],[cx-12,37*T,24,cy-37*T-48],[10*T,37*T,62*T,15]]){
   rect(banks,x,y,w,h,0xb38c56);rect(banks,x+1,y+1,w-2,h-2,0xe3c48e);
  }
  for(let i=0;i<89;i++){
   for(const [left,right,y] of [[0,89,65],[10,72,37]]){
    if(i<left||i>=right||i===40||i===41)continue;
    rect(banks,i*T,y*T+1,1,14,0xac8d62,.65);
    if(i%5===0){
     rect(banks,i*T,y*T-7,5,8,ink);
     rect(banks,i*T+1,y*T-6,3,4,cream);
     if(i%10===0)pathLamp(i*T+2,y*T-4,54);
    }
   }
  }
  // Mismatched stone slabs and worn shoulders leading to the bridge.
  for(let y=38*T;y<73*T;y+=10){
   if(Math.abs(y-cy)<57)continue;
   rect(banks,cx-11,y,22,1,0xb69468);
   rect(banks,cx-11,y+1,22,1,0xffdf9b);
   for(const side of [-1,1]){
    const x=cx+side*(12+Math.round(terrainHash(y,4)*6));
    rect(banks,x,y,4,3,0xc59e60,.66);
    rect(banks,x+side*4,y+3,3,2,0x688244);
   }
  }
  // Stone abutments, iron straps and a raised red hardwood handrail.
  for(const sign of [-1,1]){
   const y=cy+sign*58;
   rect(bridge,cx-25,y-7,50,15,ink);
   for(let i=0;i<4;i++){
    rect(bridge,cx-24+i*12,y-6,11,12,0x887363);
    rect(bridge,cx-24+i*12,y-6,11,8,0xcebaa0);
    rect(bridge,cx-23+i*12,y-6,10,2,cream);
   }
  }
  rect(bridge,cx-18,cy-57,45,124,ink,.38);
  for(let j=-60;j<60;j+=6){
   rect(bridge,cx-18,cy+j,36,6,0x603c32);
   rect(bridge,cx-17,cy+j,34,5,j%4?0xc9854c:0xb66d41);
   rect(bridge,cx-17,cy+j,34,1,cream);
   rect(bridge,cx-12+Math.abs(j%7),cy+j+3,8+Math.abs(j%9),1,0x8f5032);
   for(const d of [-13,12])rect(bridge,cx+d,cy+j+2,2,2,ink);
  }
  for(const sign of [-1,1]){
   const x=cx+sign*17;
   rect(bridge,x-3,cy-65,7,125,ink);rect(bridge,x-2,cy-65,5,125,0xac422d);
   rect(bridge,x-2,cy-65,1,125,0xe99259);
   for(const dy of [-61,57]){
    rect(bridge,x-5,cy+dy-9,11,15,ink);
    rect(bridge,x-4,cy+dy-7,9,11,0x237271);
    rect(bridge,x-3,cy+dy-6,7,6,cream);
    pathLamp(x,cy+dy-4,49);
   }
   for(let y=cy-65;y<=cy+55;y+=24){
    rect(bridge,x-4,y,9,10,ink);rect(bridge,x-3,y+1,7,6,0xf2a74b);
    rect(bridge,x-2,y+1,5,2,cream);
   }
  }
 }
 update(elapsed:number,animate:boolean,night:number,rain:boolean,sun:Sun,minute:number){
  this.shadows.update(sun);
  for(const {image,address,shop} of this.lamps){
   const light=address===undefined?1:windowLight(minute,address,!!shop);
   image.setVisible(night*light>.05).setAlpha(.76*night*light);
  }
  const g=this.live.clear();
  const view=this.scene.cameras.main.worldView;
  const time=animate?elapsed:0;
  this.umbrellas.clear();
  for(const [i,tree] of this.grove.entries()){
   tree.setRotation(animate?.022*Math.sin(time*.0016+i*2):0);
  }
  for(const [i,r] of this.residents.entries()){
   const visible=night<.86&&r.x>view.x-98&&r.x<view.right+98&&r.y>view.y&&r.y<view.bottom+25;
   r.actor.setVisible(visible);
   if(!visible)continue;
   const p=residentPose(i,time);
   const key=this.theme.actor(r.group);
   const frame=r.group+'_'+p.action+'_'+p.dir+'_'+p.frame;
   if(r.actor.texture.key!==key||r.actor.frame.name!==frame)r.actor.setTexture(key,frame);
   r.actor.setScale(key===r.group?1:.5).setX(Math.round(r.x+(p.position-.5)*145));
   if(rain){
    const x=r.actor.x,y=r.actor.y-22;
    rect(this.umbrellas,x+4,y,1,14,ink);
    for(let j=0;j<7;j++){
     const w=5+Math.round(8*Math.sin(j*.22));
     rect(this.umbrellas,x-w-1,y-6+j,2*w+2,2,ink);
     rect(this.umbrellas,x-w,y-6+j,2*w,1,i%2?0xd85542:0xe6aa47);
    }
   }
  }
  const visible=view.bottom>=43*T&&view.y<=55*T&&view.x<=86*T;
  this.river.setVisible(visible);
  this.boat?.setVisible(visible);
  if(!visible){this.lantern?.setVisible(false);return;}
  for(let i=0;i<108;i++){
   const x=((i*173+i*i*19)%1280+time*.012)%1280;
   if(x<view.x-14||x>view.right)continue;
   const fraction=((i*29+i*i*7)%71-35)/40;
   const y=riverLine(x/T)*T+fraction*bankWidth(x/T,Math.sign(fraction));
   rect(g,x,y,5+i%9,1.5,0xc4ffea,.4+.26*Math.sin(time*.003+i));
  }
  if(rain&&animate){
   for(let i=0;i<30;i++){
    const t=(time*.0017+i*.39)%1,x=16+(i*241)%1260;
    if(x<view.x-8||x>view.right+8)continue;
    const y=riverLine(x/T)*T+Math.sin(i*9)*26;
    g.lineStyle(1,0xc0eaf1,.55*(1-t)).strokeEllipse(x,y,3+11*t,2+4*t);
   }
  }
  if(night>.12)for(const side of [-1,1]){
   const x=41*T+side*24,y=riverLine(41)*T;
   for(let i=0;i<9;i++){
    const shimmer=Math.sin(time*.002+i);
    rect(g,x+side*shimmer*3,y+i*8-32,5+shimmer*3,2,cream,.34*night);
   }
  }
  const pose=boatPose(time);
  const x=pose.x*T,y=pose.y*T,dir=pose.east?1:-1;
  for(const s of [-1,1])for(let i=0;i<7;i++){
   rect(g,x-dir*(16+i*4),y+s*(4+i),4,1,0xd2ffee,(7-i)*.1);
  }
  g.fillStyle(ink,.42).fillEllipse(x,y+3,44,14);
  if(this.boat){
   this.lantern?.setPosition(x+dir*15,y-4);
   this.boat.setFlipX(!pose.east).setPosition(x,y+7);
   return;
  }
  for(let i=0;i<5;i++)rect(g,x-21+i*2,y-5+i*2,42-i*4,3,i===0?cream:i===4?ink:0xab4c32);
  rect(g,x-11,y-9,22,12,ink);rect(g,x-9,y-8,18,9,0xbf804b);
  for(let i=-8;i<=8;i+=4)rect(g,x+i,y-10,2,11,cream);
  rect(g,x+dir*14-2,y-8,5,6,ink);rect(g,x+dir*14-4,y-10,9,4,0xf9bb54);
  rect(g,x+dir*14-2,y-12,5,2,cream);
 }
}
