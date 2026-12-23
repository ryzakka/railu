import type {GraphicsTheme} from './graphics-theme';
import type Phaser from 'phaser';
import {terrainHash,gardenBeds} from './scene-detail';
import {TILE,WIDTH,HEIGHT} from './state';

export function drawGrass(ground:Phaser.GameObjects.Graphics,width:number,height:number){
 ground.fillStyle(0x7f9d60).fillRect(0,0,width*TILE,height*TILE);
 for(let y=0;y<height;y++)for(let x=0;x<width;x++){
  const h=terrainHash(x,y),px=x*TILE,py=y*TILE;
  if(h<.26)ground.fillStyle(h<.12?0x8aa965:0x739454,.55).fillRect(px,py,TILE,TILE);
  if(h>.32&&h<.74){
   const dx=2+Math.floor(terrainHash(x,y,2)*10),dy=3+Math.floor(terrainHash(x,y,3)*9);
   ground.fillStyle(0x557647,.62).fillRect(px+dx,py+dy,1,3).fillRect(px+dx+2,py+dy+1,1,2);
   ground.fillStyle(0x95ab6e,.7).fillRect(px+dx+1,py+dy-1,1,2);
  }
  if(h>.94)ground.fillStyle(0xa3b77b,.55).fillRect(px+4,py+6,2,1);
 }
}

export function grassExtensionTexture(scene:Phaser.Scene,theme:GraphicsTheme){
 if(theme.active('landscape'))return theme.key('meadow');
 const key='station-grass-extension';
 if(!scene.textures.exists(key)){
  const ground=scene.add.graphics();
  drawGrass(ground,16,16);
  ground.generateTexture(key,16*TILE,16*TILE);
  ground.destroy();
 }
 return key;
}

// Stable spacing for the planted beds across redraws.
function landscapeNoise(seed:number){
 return ()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
}
export function createLandscape(scene:Phaser.Scene,theme:GraphicsTheme){
 const group=scene.add.group(),width=WIDTH*TILE,random=landscapeNoise(123);
 group.add(scene.add.tileSprite(0,0,width,HEIGHT*TILE,grassExtensionTexture(scene,theme)).setOrigin(0).setDepth(-1.9));
 group.add(meadowShade(scene,0,0,width,HEIGHT*TILE,-1.85));
 const g=scene.add.graphics().setDepth(-1.8);
 group.add(g);
 const rect=(x:number,y:number,w:number,h:number,c:number)=>g.fillStyle(c).fillRect(x,y,w,h);
 // Garden walls and flowers occupy only the original roadside beds.
 for(const bed of gardenBeds){
  const x=bed.x*TILE,y=bed.y*TILE,w=bed.w*TILE,h=bed.h*TILE;
  rect(x,y+4,w,h,0x48714f);rect(x,y,w,h,0x775340);rect(x+1,y+1,w-2,h-5,0xffdfa5);
  rect(x+3,y+3,w-6,h-9,0x375a46);
  for(let u=8;u<w-8;u+=6){
   const py=y+9+Math.floor(random()*6);
   g.fillStyle(0x1e6047).fillCircle(x+u,py+5,7);
   g.fillStyle(random()<.5?0x598942:0x719b40).fillCircle(x+u,py,6);
   rect(x+u-3,py-4,4,2,0xb3cb5c);
  }
  for(let u=8;u<w-9;u+=5){
   const v=random(),py=y+9+Math.floor(random()*11);
   if(v<.24)continue;
   const c=v>.7?0xea614b:v>.45?0xf8b640:0xffeac0;
   rect(x+u,py+1,5,3,c);rect(x+u+1,py,3,5,c);
   rect(x+u+1,py+1,2,2,0xffe798);
  }
  for(let u=16;u<w;u+=16)rect(x+u,y+h-6,1,5,0x9c7557);
 }
 const road=4*TILE;
 drawRoad(g,0,width);
 const crossing=39*TILE;
 rect(crossing-4,road+1,4*TILE+8,46,0x515865);
 for(let y=road+3;y<road+46;y+=7)rect(crossing+3,y,4*TILE-6,4,0xf9edcf);
 for(const x of [crossing-7,crossing+4*TILE+6])rect(x,road+3,2,42,0xf6cb72);
 return group;
}

export function drawRoad(g:Phaser.GameObjects.Graphics,start:number,width:number){
 const rect=(x:number,y:number,w:number,h:number,c:number)=>g.fillStyle(c).fillRect(x,y,w,h);
 const road=4*TILE;
 rect(start,road-6,width,3*TILE+12,0x353747);
 rect(start,road,width,3*TILE,0x535d6c);
 for(const dy of [5,26]){
  rect(start,road+dy,width,18,0x656d79);
  rect(start,road+dy+2,width,3,0x606976);
  rect(start,road+dy+13,width,3,0x606976);
 }
 for(let x=start;x<start+width;x+=47){
  const y=road+6+Math.floor(terrainHash(x,17)*32);
  rect(x,y,14,2,0x596673);
  rect(x+5,y+2,8,1,0x77828b);
  if(x%4===0){
   g.fillStyle(0x3e4954).fillEllipse(x+10,y,10,6);
   g.fillStyle(0x88919a).fillEllipse(x+10,y-1,8,4);
   rect(x+8,y-2,4,2,0x434c58);
  }
 }
 for(const y of [road-5,road+3*TILE+1]){
  for(let x=start;x<start+width;x+=16)rect(x,y,15,4,0xd9bb99);
 }
 for(const y of [road+3,road+3*TILE-4])rect(start,y,width,1,0xe5b562);
 // Stone kerbs, gutter shadows and short cast-iron storm grates.
 rect(start,road+3*TILE+5,width,2,0x657c57);
 for(let x=start+20;x+18<start+width;x+=112){
  for(const y of [road-5,road+3*TILE+1]){
   rect(x,y,16,4,0x5b5353);
   for(let j=1;j<15;j+=3)rect(x+j,y,1,3,0xb4a597);
  }
 }
 for(let x=start+(40-start%40)%40;x<start+width;x+=40){
  rect(x,road+23,22,2,0xf9edcf);
  const y=road+5+Math.floor(terrainHash(x,3)*35);
  rect(x+8,y,16,1,0x747784);rect(x+6,y+2,5,1,0x484f60);
 }
}

// Sparse transparent patches sit above the meadow, below paths and ballast.
// One repeatable texture serves the whole map, including future yard space.
export function meadowShade(scene:Phaser.Scene,x:number,y:number,w:number,h:number,depth:number){
 const key='refined-meadow-shade',size=1024;
 if(!scene.textures.exists(key)){
  const texture=scene.textures.createCanvas(key,size,size)!;
  const ctx=texture.context,random=landscapeNoise(2407);
  function dab(x:number,y:number,w:number,h:number){
   const u=(Math.round(x)+size)%size,v=(Math.round(y)+size)%size;
   ctx.fillRect(u,v,w,h);
   if(u+w>size)ctx.fillRect(u-size,v,w,h);
   if(v+h>size)ctx.fillRect(u,v-size,w,h);
  }
  for(let i=0;i<98;i++){
   const u=random()*size,v=random()*size;
   const colour=['#416c48','#e6ce70','#467854','#af864c'][i%4];
   const r=28+random()*82;
   ctx.fillStyle=colour;
   ctx.globalAlpha=.043;
   for(let j=0;j<57;j++){
    const x=u+r*(random()+random()-1),y=v+r*.55*(random()+random()-1);
    const w=10+Math.floor(random()*26);
    for(let k=0;k<5;k++)dab(x+Math.abs(k-2)*3,y+2*k,w-6*Math.abs(k-2)+4,2);
   }
   ctx.globalAlpha=.53;
   for(let j=0;j<23;j++){
    const x=u+r*(random()+random()-1),y=v+r*.55*(random()+random()-1);
    ctx.fillStyle=i%4===3?'#9c834e':'#547043';
    dab(x,y,5,1);dab(x+1,y-2,1,3);dab(x+3,y-1,1,2);
    ctx.fillStyle=i%4===3?'#ead69a':'#c9d676';dab(x+2,y-2,1,2);
   }
  }
  texture.refresh();
 }
 return scene.add.tileSprite(x,y,w,h,key).setOrigin(0).setTilePosition(x,y).setDepth(depth);
}

// At minimum zoom a monitor can show more than the entire map. Continue
// the meadow behind the bounds without expanding the camera or the build grid.
export function meadowBorder(scene:Phaser.Scene,group:Phaser.GameObjects.Group,theme:GraphicsTheme,w:number,h:number){
 const key='refined-field-border',size=1024;
 if(!scene.textures.exists(key)){
  const tex=scene.textures.createCanvas(key,size,size)!;
  const c=tex.context;
  const source=(name:string)=>scene.textures.get(theme.key(name)).getSourceImage() as HTMLImageElement;
  const grass=source('meadow');
  for(const x of [0,512])for(const y of [0,512])c.drawImage(grass,x,y);
  c.drawImage(scene.textures.get('refined-meadow-shade').getSourceImage() as HTMLCanvasElement,0,0);
  tex.refresh();
 }
 const strip=(x:number,y:number)=>scene.add.tileSprite(x,y,1,1,key)
  .setTilePosition(x,y).setDepth(-1).setOrigin(0);
 const east=strip(w,0),south=strip(0,h);
 const road=scene.add.graphics().setDepth(-.995);
 group.addMultiple([east,south,road]);
 // Never repeat a clump at the texture boundary. The first trees start
 // beyond the service tracks and the last south-side house.
 const wood=scene.add.container(0,h).setDepth(-.997);
 group.add(wood);
 const fit=()=>{
  const right=Math.max(0,scene.scale.width*2-w),bottom=Math.max(0,scene.scale.height*2-h);
  east.setVisible(right>0).setSize(Math.max(1,right),h+bottom);
  south.setVisible(bottom>0).setSize(w,Math.max(1,bottom));
  wood.removeAll(true);
  const random=landscapeNoise(135);
  for(let x=48;x<w+right;x+=130+random()*140){
   const y=90+random()*215;
   if(y>bottom+110)continue;
   for(let i=0,n=2+Math.floor(random()*5);i<n;i++){
    const width=36+random()*41,key=theme.key('tree'+Math.floor(random()*3));
    wood.add(scene.add.image(x+random()*110-55,y+i*9,key).setOrigin(.5,1)
     .setDisplaySize(width,width*1.35));
   }
  }
  road.clear();
  if(right&&theme.active('country'))drawRoad(road,w,right);
 };
 fit();
 scene.scale.on('resize',fit);
 east.once('destroy',()=>scene.scale.off('resize',fit));
}
