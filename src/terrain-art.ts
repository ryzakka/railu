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

export function grassExtensionTexture(scene:Phaser.Scene,refined=false){
 const key=refined?'refined-grass':'station-grass-extension';
 if(!scene.textures.exists(key)){
  const ground=scene.add.graphics();
  if(refined)drawMeadow(ground);else drawGrass(ground,16,16);
  ground.generateTexture(key,16*TILE,16*TILE);
  ground.destroy();
 }
 return key;
}

// Cache one seamless patch shared by the station grounds and depot margins.
function landscapeNoise(seed:number){
 return ()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
}
function drawMeadow(g:Phaser.GameObjects.Graphics){
 const random=landscapeNoise(1247);
 const size=TILE*16;
 // Wide low-contrast patches behind the strongly outlined architecture.
 // Wrap the strokes at both edges so the tile has no empty border.
 g.fillStyle(0x89aa77).fillRect(0,0,size,size);
 function stroke(x:number,y:number,w:number,h:number,c:number){
  x=(x+size)%size;
  y=(y+size)%size;
  for(const u of [x,x-size])for(const v of [y,y-size]){
   if(u+w>0&&v+h>0)g.fillStyle(c).fillRect(u,v,w,h);
  }
 }
 for(let i=0;i<74;i++){
  const x=Math.floor(random()*size),y=Math.floor(random()*size),w=8+Math.floor(random()*17);
  const tint=i%3?0x83a673:0x91af7b;
  stroke(x,y,w,3,tint);stroke(x+4,y+3,w-6,2,tint);
 }
 for(let i=0;i<56;i++){
  const x=Math.floor(random()*size),y=Math.floor(random()*size);
  stroke(x,y,4,1,0x729763);stroke(x+1,y-1,1,1,0x729763);
  stroke(x+3,y-2,1,2,0xaec885);
 }
}

export function createLandscape(scene:Phaser.Scene){
 const group=scene.add.group(),width=WIDTH*TILE,random=landscapeNoise(123);
 group.add(scene.add.tileSprite(0,0,width,HEIGHT*TILE,grassExtensionTexture(scene,true)).setOrigin(0).setDepth(-1.9));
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
 rect(start,road-6,width,3*TILE+12,0x464152);
 rect(start,road,width,3*TILE,0x626775);
 for(const y of [road-5,road+3*TILE+1]){
  for(let x=start;x<start+width;x+=16)rect(x,y,15,4,0xd9bb99);
 }
 for(const y of [road+3,road+3*TILE-4])rect(start,y,width,1,0xe5b562);
 for(let x=start;x<start+width;x+=40){
  rect(x,road+23,22,2,0xf9edcf);
  const y=road+5+Math.floor(terrainHash(x,3)*35);
  rect(x+8,y,16,1,0x747784);rect(x+6,y+2,5,1,0x484f60);
 }
}
