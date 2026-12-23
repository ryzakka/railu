import type Phaser from 'phaser';
import {warehousePoint} from './architecture';
import {TILE,type State} from './state';

// One curbside bay represents the active batch, even for multi-SKU baskets.
export function drawTruck(g:Phaser.GameObjects.Graphics,s:State,motion:boolean){
 const c=s.commerce;
 const incoming=c.orders.find(o=>o.road&&o.due-s.minute<=12);
 const age=s.minute-(c.lastTruck??-100);
 if(!incoming&&age>=10)return;
 const left=incoming?incoming.due-s.minute:0;
 const q=warehousePoint(s.progress);
 const distance=left?Math.max(0,left-4)*-14:Math.max(0,age-3)*16;
 const x=(q.x+.5)*TILE+(motion?distance:0),y=7*TILE;
 g.fillStyle(0x2c263c,.32).fillRoundedRect(x-29,y-8,62,23,5);
 g.fillStyle(0x302c41).fillRoundedRect(x-31,y-13,61,24,4);
 g.fillStyle(0xe58b3f).fillRoundedRect(x+12,y-11,16,20,3);
 g.fillStyle(0x43607d).fillRect(x+21,y-9,5,16);
 g.fillStyle(0xf7e2be).fillRect(x-29,y-11,39,20);
 for(let i=-26;i<9;i+=6)g.fillStyle(0xc6b99f).fillRect(x+i,y-10,2,16);
 for(const v of [-9,5])g.fillStyle(0xffedbb).fillRect(x+28,y+v,2,3);
 if(left<=4&&incoming){
  const v=y+13+(motion?(4-left)*5:0);
  g.fillStyle(0x62402f).fillRect(x-14,v,14,11);
  g.fillStyle(0xdb9a53).fillRect(x-13,v+1,12,8);
  g.fillStyle(0xffde94).fillRect(x-9,v+1,3,8);
 }
}
