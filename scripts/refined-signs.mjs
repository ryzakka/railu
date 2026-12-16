// Passenger status bubbles. Keep all ten symbols legible at 14px on the map.
export function buildSigns({save,tile}){
 const ink=0x193840,cream=0xfff7d5,gold=0xffbc45,red=0xc34739,teal=0x167466;
 const symbols={
  waiting:['..#####..','.##...##.','##..#..##','#...#...#','#...###.#','#.......#','##.....##','.##...##.','..#####..'],
  ticket_need:['.........','#########','#..#....#','.##.####.','..#......','.##.####.','#..#....#','#########','.........'],
  boarding:['....#....','....##...','.....##..','####..##.','#########','####..##.','.....##..','....##...','....#....'],
  angry:['.........','##.....##','.##...##.','..##.##..','..##.##..','.........','..#####..','.##...##.','.........'],
  seat_need:['##.......','##.......','##.......','##.......','##.......','#########','#########','.##...##.','.##...##.'],
  delighted:['.........','.###.###.','#########','#########','#########','.#######.','..#####..','...###...','....#....'],
  hunger:['#.#.#..##','#.#.#..##','#.#.#..##','#####..##','.###...##','..#...###','..#....##','..#....##','..#....##'],
  thirst:['...#####.','...#.....','#########','.#######.','.#.#.#.#.','.#.#.#.#.','.#.#.#.#.','..#####..','..#####..'],
  sold_out:['...###...','...###...','...###...','...###...','...###...','.........','...###...','...###...','.........'],
 };
 symbols.alighting=symbols.boarding.map(s=>[...s].reverse().join(''));
 for(const [name,rows] of Object.entries(symbols)){
  const a=tile(88,100),warn=['angry','sold_out'].includes(name);
  const fill=warn?red:name==='delighted'?teal:cream;
  for(let y=0;y<18;y++)a.box(26+y,81+y,36-2*y,1,ink);
  for(let i=0;i<3;i++)for(let y=0;y<84-i*10;y++){
   const edge=Math.max(0,15-Math.min(y,83-i*10-y));
   a.box(2+i*5+edge,2+i*5+y,84-10*i-2*edge,1,[ink,gold,fill][i]);
  }
  rows.forEach((line,y)=>[...line].forEach((v,x)=>{
   if(v==='#')a.box(17+x*6,17+y*6,6,6,warn?cream:name==='delighted'?gold:ink);
  }));
  save('signs','bubble_'+name,a);
 }
}

export function buildActivitySigns({save,tile}){
 const ink=0x252d40,cream=0xfff2cf;
 for(const type of ['bag','food','shop']){
  const a=tile(64,64);
  const box=(x,y,w,h,c)=>a.box(x*4,y*4,w*4,h*4,c);
  if(type==='food'){
   box(6,1,4,3,ink);box(3,4,10,8,ink);box(2,6,12,6,ink);box(0,11,16,3,ink);
   box(4,5,8,6,0xf7a648);box(3,7,10,4,0xf7a648);box(5,5,5,2,cream);box(1,12,14,1,cream);
  }else{
   box(4,1,8,5,ink);box(6,3,4,2,cream);box(1,5,14,10,ink);
   box(2,6,12,8,type==='bag'?0x398681:0xe88643);
   box(2,6,12,1,cream);
   for(const x of [4,10])box(x,7,2,type==='bag'?7:2,0xffcc4d);
  }
  save('signs','activity_'+type,a);
 }
}
