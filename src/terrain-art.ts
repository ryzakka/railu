import type Phaser from 'phaser';
import {terrainHash} from './scene-detail';
import {TILE} from './state';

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

export function grassExtensionTexture(scene:Phaser.Scene){
 const key='station-grass-extension';
 if(!scene.textures.exists(key)){
  const ground=scene.add.graphics();
  drawGrass(ground,16,16);
  ground.generateTexture(key,16*TILE,16*TILE);
  ground.destroy();
 }
 return key;
}
