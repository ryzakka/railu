import type Phaser from 'phaser';
import type {solarAngle} from './miniature-layout';

export type Sun=ReturnType<typeof solarAngle>;

// One retained drawing per scenery layer. Direction changes only a few times
// per game hour, so the clock can fade the whole layer without redrawing it.
export class RefinedShadows{
 private layer:Phaser.GameObjects.Graphics;
 private shapes:{x:number,y:number,w:number,canopy:boolean}[]=[];
 private dx=NaN;
 private dy=NaN;
 constructor(scene:Phaser.Scene,group:Phaser.GameObjects.Group,depth:number){
  this.layer=scene.add.graphics().setDepth(depth);
  group.add(this.layer);
 }
 add(x:number,y:number,w:number,canopy=false){this.shapes.push({x,y,w,canopy});}
 update(sun:Sun){
  this.layer.setVisible(sun.strength>0).setAlpha(.24*sun.strength);
  if(!sun.strength||this.dx===sun.dx&&this.dy===sun.dy)return;
  this.dx=sun.dx;this.dy=sun.dy;
  const g=this.layer.clear().fillStyle(0x203545);
  for(const {x,y,w,canopy} of this.shapes){
   const scale=Math.min(1,w/105),dx=sun.dx*.72*scale,dy=sun.dy*scale;
   if(canopy){
    g.fillEllipse(x+dx,y+dy-3,w*.76,w*.21);
   }else{
    const r=w*.42;
    g.fillPoints([{x:x-r,y:y-2},{x:x+r,y:y-2},{x:x+r+dx,y:y+dy},{x:x-r+dx,y:y+dy}],true);
   }
  }
 }
}
