// Share the station's standing seams, glazed panels and enamel trim. The
// building baseline and animated chimney centres are fixed by RefinedYard.
import {brush,hipRoof,windowPane,ink,cream,gold,stone,pine,rust,slate} from './refined-streets.mjs';

export function industrialBuilding(tile,model){
 const a=tile(384,375),b=brush(a);
 const {box,panel,bar}=b;
 function wall(x,y,w,h,brick=false){
  panel(x,y,w,h,brick?0xb4654c:0xead3ae);
  if(brick)for(let j=1;j<h-3;j+=4){
   box(x+1,y+j,w-2,.5,0x8d453a);box(x+1,y+j+.5,w-2,.5,0xc77c59);
   for(let i=j%8+1;i<w-1;i+=9)box(x+i,y+j,.5,3.5,0x93463e);
  }
  box(x+1,y+1,w-2,3,brick?0x844235:0xc99e76);
  for(const u of [x+1,x+w-5]){
   box(u,y+1,4,h-2,0x93654b);box(u+.5,y+1,2.5,h-2,cream);
   box(u+2,y+1,1,h-2,0xd1b38d);
   bar(u-1,y+h-7,6,gold);
  }
  bar(x-1,y+h-4,w+2,stone);
 }
 function crest(x,y,r,p){
  for(let j=0;j<=r;j++){
   const u=Math.floor(j*.61);
   box(x-j,y+u,2*j+1,6,0xe9d0a5);
  }
  for(let j=0;j<=r;j++){
   const u=Math.floor(j*.61);
   for(const d of [-1,1]){
    box(x+j*d-1,y+u,3,5,ink);
    box(x+j*d,y+u+.75,1,2.5,p[2]);
    box(x+j*d,y+u+2.75,1,1,gold);
   }
  }
  bar(x-r,y+Math.floor(r*.61)+4,2*r+1,p[1]);
  panel(x-7,y+8,15,10,p[0],0xb28a65);
  for(let i=0;i<4;i++)box(x-5,y+9+i*2,11,1,p[2]);
 }
 function railing(x,y,w){
  for(let u=x;u<=x+w;u+=5)box(u,y,1,7,ink);
  box(x,y,w+1,1.5,ink);box(x,y,w+1,.5,gold);
  bar(x-1,y+6,w+3,slate[2]);
 }
 function vent(x,y,w,h){
  panel(x,y,w,h,slate[0]);
  for(let v=2;v<h-1;v+=2)box(x+1,y+v,w-2,1,slate[2]);
 }
 function archDoor(x,y,w,h){
  panel(x-1,y-1,w+2,h+1,cream,0x814738);
  panel(x,y,w,h,pine[1]);
  for(let i=3;i<w-2;i+=4){
   box(x+i,y+1,1,h-2,pine[0]);box(x+i+1,y+1,.5,h-2,pine[2]);
  }
  for(const d of [-1,1]){
   const u=x+w/2+(d===1?2:-w/2+3);
   panel(u,y+4,w/2-5,9,0x5487ac);box(u+1,y+5,w/2-7,1,0x9bc4d6);
   box(u+5,y+5,1,7,ink);
   for(let i=0;i<w/2-3;i++)box(x+w/2+d*(i+1),y+h-4-i,1,2,pine[3]);
   box(x+w/2+d*2-1,y+18,2,3,gold);
  }
  box(x+w/2-.5,y,1,h,ink);bar(x-2,y+h-2,w+4,stone);
 }
 if(model===0){
  // Riveted water tank with lattice supports, a catwalk and sight gauge.
  for(const x of [28,63]){
   panel(x,44,5,48,rust[1]);box(x+1,46,1,44,rust[3]);bar(x-3,90,11,stone);
  }
  for(const y of [51,70]){
   for(let i=0;i<34;i++)for(const d of [-1,1]){
    const v=y+Math.floor(i*.5);
    box(47+d*(i-17),v,2,4,ink);box(47+d*(i-17),v+1,2,1.5,rust[2]);
   }
   bar(27,y,42,rust[1]);
  }
  panel(25,20,46,27,pine[1]);
  for(const [x,w,c] of [[26,6,pine[0]],[33,10,pine[2]],[36,3,pine[3]],[62,8,pine[0]]])
   box(x,21,w,25,c);
  for(const y of [25,39]){
   bar(24,y,48,pine[2]);for(let u=26;u<71;u+=5)box(u,y+1,1,1,cream);
  }
  panel(54,26,5,15,slate[2]);box(55,31,3,8,0x9bc4d6);
  hipRoof(b,20,11,56,10,pine,22);bar(43,8,10,gold);
  railing(18,40,60);
  for(const x of [70,76])box(x,34,1,58,ink);
  for(let y=34;y<92;y+=4)box(70,y,7,1,slate[0]);
 }else if(model===1||model===5){
  const tower=model===5,p=tower?slate:pine;
  const base=tower?36:47;
  wall(23,base,50,93-base,!tower);
  for(const x of [31,51])windowPane(b,x,base+7,14,13);
  if(tower)archDoor(37,63,22,29);
  else for(const x of [30,52])vent(x,76,14,8);
  wall(15,base-25,66,27);
  for(let i=0;i<4;i++)windowPane(b,21+14*i,base-21,12,15);
  railing(13,base-5,70);
  hipRoof(b,10,base-(tower?32:37),76,tower?8:13,p,tower?6:19);
  if(tower){
   for(const x of [30,64]){box(x,0,1,5,ink);box(x,0,3,2,rust[2]);}
  }else{
   panel(73,49,5,42,p[1]);for(let i=0;i<10;i++)bar(74-i,50+4*i,9,stone);
  }
 }else if(model===2||model===3){
  const shed=model===2,p=shed?pine:slate;
  wall(7,39,82,54,shed);
  hipRoof(b,3,21,90,18,p,18);
  if(shed)crest(48,10,39,p);
  else{
   // Raised clerestory distinguishes the rolling shutter store from the
   // peaked engine house even when the district is shown at half scale.
   wall(25,13,46,13);
   for(let u=31;u<66;u+=7){
    panel(u,15,7,8,0x5087af);box(u+1,16,5,1,0x9bc4d6);
   }
   hipRoof(b,22,7,52,6,slate,8);
  }
  for(const x of [15,69]){
   windowPane(b,x,52,12,21);
   vent(x,79,12,6);
  }
  if(shed)archDoor(31,49,34,42);
  else{
   panel(31,51,34,42,slate[0]);
   for(let j=0;j<11;j++){
    box(33,53+j*3,30,2.5,0x748596);box(33,53+j*3,30,.5,0xacb7bd);
   }
   bar(31,86,34,gold);bar(29,90,38,stone);
   hipRoof(b,28,45,40,6,pine,3);
  }
 }else{
  for(const x of [33,63]){
   panel(x-6,11,12,39,rust[1]);
   box(x-4,12,2,36,rust[3]);box(x+3,12,2,36,rust[0]);
   for(const y of [13,21,30])bar(x-7,y,14,y===21?cream:slate[1]);
   bar(x-8,9,16,rust[1]);
  }
  wall(10,48,76,45,true);hipRoof(b,6,36,84,13,pine,13);
  for(const x of [18,41,64]){
   windowPane(b,x,56,14,15);vent(x,78,14,8);
  }
  for(const x of [5,85]){
   panel(x,58,6,34,slate[1]);box(x+1,60,2,30,stone);
   for(const y of [60,75,87])bar(x-1,y,8,gold);
  }
 }
 return a;
}
