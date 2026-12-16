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

// Side-on road sprites use the coach window colours, tyre outlines and
// horizontal waist stripe. Preserve the original centres for headlights.
export function roadVehicle(tile,i){
 const a=tile(136,68),{box,panel}=brush(a),bus=i===2;
 const p=[rust,[0x774627,0xd58630,0xf6b64e,0xffdf88],slate][i];
 const left=bus?1:6,right=bus?33:26,top=bus?1:3;
 box(1,8,32,7,ink);box(0,9,34,5,ink);box(1,9,32,5,p[1]);
 if(!bus){
  // Sloped windscreen and boot, stepped rather than antialiased.
  for(let v=0;v<5;v++)for(const d of [-1,1]){
   const u=(d===1?right-1:left)+d*v;
   box(u,4+v,1,5-v,ink);
   if(v>0)box(u-d,4+v,1,5-v,p[2]);
  }
 }
 panel(left,top,right-left,8,cream);box(left+1,top,right-left-2,1,cream);
 box(left+1,top-1,right-left-2,1,ink);
 for(let u=left+1;u<right-1;u+=6){
  panel(u,top+1,6,9-top,0x47608c);
  box(u+1,top+2,4,1,0x91bad6);
  box(u+1,top+3,1,1,0x779ec4);box(u+2,top+2,1,1,0xc8e7f0);
  box(u+5,10,.5,4,p[0]);
 }
 box(1,9,32,1,cream);box(1,12,32,1,p[2]);box(1,13,32,1,p[0]);
 box(1,10,2,2,0xdf5a40);box(31,10,2,2,0xffe6a1);
 for(const x of [4,24]){
  for(let y=0;y<24;y++)for(let u=0;u<24;u++){
   const r=Math.hypot(y-11.5,u-11.5);
   if(r<=12)box(x+u/4,11+y/4,.25,.25,r>8?ink:r>6?slate[2]:r>3?stone:slate[0]);
  }
  box(x+2,13,1,1,cream);
 }
 if(i===1){box(12,0,7,3,ink);box(13,1,5,1,gold);}
 return a;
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
