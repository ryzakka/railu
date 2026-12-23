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
