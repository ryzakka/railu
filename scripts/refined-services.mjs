import {sheet} from './refined-sheet.mjs';
import {brush,hipRoof,ink,cream,gold,stone,pine,rust,slate} from './refined-streets.mjs';

// Use the original items on the shelves, set into the same counter as the
// ticket office. The roundels stay above the clerk at normal playing scale.
const counters={
 clinic:[pine,['..###..','..###..','#######','#######','#######','..###..','..###..']],
 securityPost:[slate,['...#...','.#####.','#.....#','#..#..#','.#.#.#.','..#.#..','...#...']],
 dispatchDesk:[pine,['..###..','.#.#.#.','#..#..#','#..###.','#.....#','.#...#.','..###..']],
 workshopDesk:[rust,['....#..','...##.#','...####','..###..','.##....','##.....','#......']],
};
export function counter(tile,kind,source){
 const ticket=kind==='ticket',a=tile(ticket?192:128,ticket?128:144);
 const b=brush(a),{w,h,box,panel,bar}=b;
 const [p,mark]=ticket?[pine]:counters[kind];
 panel(1,8,w-2,h-8,p[1]);box(2,11,w-4,h-18,ink);
 if(ticket){
  for(const x of [4,25]){
   panel(x,11,19,13,0x426487);
   box(x+1,12,17,4,0x6192b7);box(x+1,12,17,1,0xbbe1e7);
   for(let i=0;i<8;i++)box(x+2+i,20-i,2,1,0x83b5cf);
   box(x+9,12,1,10,ink);box(x+1,15,17,1,ink);
   panel(x+5,20,9,4,ink,gold);
  }
 }else{
  for(let row=0;row<48;row++){
   const start=((59+row)*128+16)*4;
   source.pixels.copy(a.pixels,((row+59)*128+16)*4,start,start+96*4);
  }
 }
 for(const x of [1,w-5]){
  panel(x,10,4,h-10,cream);box(x+2,11,1,h-12,0xc68c55);
  bar(x-1,h-5,6,gold);bar(x-1,12,6,gold);
 }
 for(let i=0;i<3;i++){
  const width=(w-8)/3,x=4+i*width;
  panel(x,h-6,width,6,p[1],p[0]);box(x+1,h-5,width-2,.5,p[3]);
  box(x+2,h-4,width-4,2,p[0]);
 }
 bar(0,h-9,w,gold);
 hipRoof(b,0,6,w,6,p,4);
 if(ticket){
  panel(12,0,24,12,p[0]);panel(13,1,22,10,p[1],gold);
  box(18,3,12,6,gold);box(18,3,12,1,cream);
  for(const x of [18,29])box(x,5,1,2,p[1]);
  for(const y of [3,5,7])box(26,y,1,1,p[0]);
 }else{
  for(let y=0;y<52;y++)for(let x=0;x<52;x++){
   const r=Math.hypot(x-25.5,y-25.5);
   if(r<=26)box(9.5+x/4,y/4,.25,.25,r>23?ink:r>20?gold:cream);
  }
  mark.forEach((row,y)=>[...row].forEach((v,x)=>{
   if(v==='#')box(12.5+x,3+y,1,1,p[0]);
  }));
 }
 return a;
}

// The top plane spans the back window, roof and hood. Keep the original
// traffic anchors, with lamps at the right-hand end before mirroring.
const urban=sheet('kota');
export function roadVehicle(i){
 return urban([418*i,930,418,324],136,68,{stretch:true,grid:1});
}

export function timberBench(tile,width){
 const a=tile(width,64),{w,box,panel}=brush(a);
 for(const x of [2,w-6]){
  panel(x,6,4,10,pine[1]);box(x-1,15,6,1,ink);
 }
 for(const y of [1,4,8]){
  panel(1,y,w-2,4,rust[1]);box(2,y+1,w-4,.5,0xe8ab6f);
  box(3,y+2,w-6,.5,0xc47c4b);
  for(const u of [4,w-5])box(u,y+1,1,1,ink);
 }
 for(const x of [0,w-4]){
  panel(x,6,4,7,pine[1]);box(x+1,7,2,2,gold);box(x+1,7,1,1,cream);
 }
 return a;
}

// Junction traffic turns through 180 degrees. Only a true roof view can
// follow the curve without turning the door panels and wheels on their side.
export function junctionVehicle(tile,i){
 const a=tile(136,68),body=[0xb73a32,0xdc891e,0xe6d8b6][i],
  lit=[0xfa6350,0xffcd49,0xfff4da][i],shade=[0x69293b,0x945026,0x797589][i];
 const outline=0x222339,glass=0x30436d,bus=i===2;
 const box=(x,y,w,h,c)=>a.box(x,y,w,h,c);
 function panel(x,y,w,h,r,c){
  for(let j=0;j<h;j++){
   const v=Math.max(0,r-Math.min(j,h-1-j));
   const step=Math.round(r-Math.sqrt(r*r-v*v));
   box(x+step,y+j,w-2*step,1,c);
  }
 }
 for(const y of [2,55]){
  for(const x of [20,95])panel(x,y,23,11,4,outline);
  panel(87,y-1,10,13,4,outline);
  box(89,y+2,6,6,lit);
 }
 const r=bus?8:i===1?12:17;
 panel(1,4,134,60,r,outline);
 panel(4,7,128,54,r-2,shade);
 panel(6,8,124,50,r-4,lit);
 panel(8,11,120,46,r-5,body);
 for(const y of [14,44]){
  box(3,y,6,10,outline);box(4,y+1,4,8,0xf14a2e);
  box(125,y,7,10,outline);box(125,y+1,5,8,0xfff9cd);
 }
 panel(19,9,bus?104:90,50,10,outline);
 panel(22,12,bus?98:84,44,8,glass);
 for(const y of [13,50]){
  box(35,y,50,4,0x668bc1);box(56,y,4,4,outline);
 }
 for(let j=0;j<17;j++){
  const x=(bus?115:100)-Math.round(j*j/60);
  box(x,17+j,4,1,0x91bce5);box(x,34+j,4,1,0x527fb3);
 }
 panel(bus?11:33,16,bus?98:56,36,7,outline);
 panel(bus?13:35,18,bus?94:52,32,5,body);
 panel(bus?15:37,19,bus?90:48,27,4,lit);
 panel(bus?17:39,22,bus?86:44,23,4,bus?0x2f786f:body);
 if(bus)for(const x of [23,53,78]){
  panel(x,24,20,20,3,outline);box(x+2,26,16,16,0xbec0ca);
  for(let y=28;y<42;y+=4)box(x+4,y,12,2,0x525473);
 }
 if(i===1){
  panel(54,21,13,25,3,outline);box(56,23,9,21,0xfff2d1);
  for(let y=24;y<43;y+=6)box(58,y,5,3,shade);
 }
 return a;
}
