import type Phaser from 'phaser';
import type {GraphicsTheme} from './graphics-theme';
import {ricePlot,riverLine} from './country-layout';
import {TILE} from './state';

// Bake the two growing stages into one small texture per lot size.
// No individual stalks, physics objects or ticks are added to the scene.
export function plantPaddy(scene:Phaser.Scene,group:Phaser.GameObjects.Group,theme:GraphicsTheme,
 banks:Phaser.GameObjects.Graphics,x:number,base:number,width:number,room:number){
 const {w,h,shed,split,inlet}=ricePlot(width,room);
 const left=Math.round(x-w/2),top=Math.round(base-h);
 const young=x>84*TILE,mirror=x<40*TILE;
 const key='refined-field-'+w+'-'+h+'-'+Number(young);
 if(!scene.textures.exists(key)){
  const plot=scene.textures.createCanvas(key,w,h)!;
  const c=plot.context;
  const box=(x:number,y:number,a:number,b:number,color:string)=>{
   c.fillStyle=color;c.fillRect(x,y,a,b);
  };
  const ripe=scene.textures.get(theme.key('town_rice')).getSourceImage() as HTMLImageElement;
  const green=scene.textures.get(theme.key('town_shoots')).getSourceImage() as HTMLImageElement;
  // Staggered terraces, with an eight-pixel water channel in the middle.
  function terrace(u:number,v:number,a:number,b:number,gold:boolean){
   if(b<16)return;
   box(u,v,a,b,'#535637');
   box(u+2,v+1,a-4,b-4,'#b59455');
   box(u+2,v+1,a-4,2,'#e8c37a');
   box(u+4,v+4,a-8,b-9,gold?'#998035':'#507f65');
   for(let j=v+5;j<v+b-14;j+=9){
    box(u+5,j+7,a-10,2,gold?'#bea34f':'#84b9a2');
    for(let i=u+4;i<=u+a-15;i+=9){
     c.drawImage(gold?ripe:green,i,j-(i%3),12,12);
    }
   }
  }
  box(split,20,9,h-23,'#3b664c');box(split+2,20,6,h-23,'#5faaa0');
  for(let j=23;j<h-8;j+=17)box(split+3,j,2,8,'#b7d9ab');
  const step=Math.round((h-12)*(young?.38:.53));
  terrace(1,15,split,step,true);
  terrace(4,14+step,split-3,h-step-14,false);
  terrace(split+8,24,w-split-10,h-28,!young);
  for(let i=0;i<4;i++)box(split-2,32+i*3,14,2,'#dda367');
  plot.refresh();
 }
 const u=left+(mirror?w-inlet:inlet);
 if(base===65*TILE){
  const edge=Math.floor(riverLine(u/TILE)*TILE+39);
  banks.fillStyle(0x676034).fillRect(u-6,edge,12,top+24-edge);
  banks.fillStyle(0x44978c).fillRect(u-4,edge,8,top+24-edge);
  banks.fillStyle(0x92d3bf).fillRect(u-3,edge,2,top+24-edge);
 }
 group.add(scene.add.image(left,top,key).setOrigin(0).setFlipX(mirror).setDepth(-.895));
 group.add(scene.add.image(u+(mirror?-8:8),top,theme.key('town_shelter')).setOrigin(.5,0)
  .setDisplaySize(shed,shed).setDepth(-.884));
}
