// The hall uses the same 4x logical pixel grid as the rolling stock.
// Keep open/closed states and the matching extensions in the same load group.
export function buildConcourse({cut,save,tile,flip,rect}){
 const ink=0x292739,cream=0xffebca,gold=0xe4a44e,pine=0x1e6157,shade=0x143b3d;
 const hall=(key,art)=>save('hall','theme1_'+key,art);
 const furniture=(key,art)=>save('furniture','theme1_'+key,art,true);
 const booth=(box,w=192,h=128)=>cut(box,w,h,'concourse');
 furniture('ticket',booth('638x470+66+24'));
 furniture('bench',booth('712x350+794+634',128,64));
 const shutter=(a,x,y,w,h)=>{
  rect(a,x,y,w,h,ink);
  for(let j=y+2;j<y+h-5;j+=6){
   rect(a,x+2,j,w-4,4,0x696474);
   rect(a,x+2,j,w-4,1,0xaba0a1);
  }
  rect(a,x+3,y+h-4,w-6,3,0xba8657);
  rect(a,x+w/2-5,y+h-8,10,7,ink);
  rect(a,x+w/2-3,y+h-7,6,4,gold);
 };
 function extension(market,side,closed){
  const a=tile(64,128);
  a.band(22,103,ink);a.band(24,97,market?pine:0x8d4930);
  a.band(41,53,0x3d2324);
  for(const y of [66,86]){
   for(let x=4;x<60;x+=12){
    a.box(x,y-13,9,12,market?(x%8?0xca4a31:gold):0xd79556);
    a.box(x+1,y-12,7,3,cream);
   }
   a.band(y,4,0x98603b);
  }
  if(closed)shutter(a,0,45,64,45);
  a.band(90,7,gold);a.band(91,3,cream);a.band(115,3,shade);
  for(let x=0;x<64;x+=16){
   a.box(x,26,16,20,x%32?cream:market?pine:0xc14733);
   a.box(x+2,46,12,3,x%32?0xe3b693:market?shade:0x8c3123);
  }
  if(side!=='middle'){
   const x=side==='left'?0:56;
   a.box(x,19,8,107,ink);a.box(x+2,21,4,101,gold);
  }
  return a;
 }
 for(const [kind,box,x,y,w,h] of [
  ['cafe','682x490+807+5',18,53,156,41],
  ['market','686x454+40+536',19,42,154,46],
 ]){
  const art=booth(box);
  for(const closed of [false,true]){
   const suffix=closed?'_closed':'';
   if(closed)shutter(art,x,y,w,h);
   save(kind,'theme1_'+kind+suffix,art,true);
   for(const side of ['left','middle','right']){
    save(kind,'theme1_module_'+kind+'_'+side+suffix,extension(kind==='market',side,closed));
   }
  }
 }

 // Wide planks, a quieter stone aisle and a contrasting inlaid edge.
 for(const [key,tones] of [
  ['floor',[0xd6b28d,0xdab993,0xd3ad87,0xd9b68e]],
  ['floorA',[0xcfa57e,0xd4ac86,0xd1a77f,0xd5ac83]],
 ]){
  const a=tile(64,64);
  for(let i=0;i<4;i++){
   const x=i*16,y=[18,48,32,59][i];
   a.box(x,0,16,64,tones[i]);a.box(x,0,1,64,0xb3896d);
   a.box(x+1,0,1,64,0xe5c49b);a.box(x,y,16,1,0xb78f70);
   a.box(x+4,y-12,1,10,0xc89f7c);a.box(x+11,y-16,1,9,0xddbc95);
  }
  hall(key,a);
 }
 function stone(base,edge,shine){
  const a=tile(64,64);
  a.band(0,64,edge);a.box(1,1,63,63,shine);a.box(2,2,61,61,base);
  return a;
 }
 const aisle=stone(0xf0dbb6,0xc7aa8d,cream);
 for(let i=0;i<10;i++)for(const x of [0,54+i]){
  aisle.box(x,i,10-i,1,0x43766a);aisle.box(x,63-i,10-i,1,0x43766a);
 }
 hall('floorB',aisle);
 hall('altFloor',stone(0xe4c99e,0xb09b87,cream));
 const border=stone(0x50766a,shade,0x8ea797);
 border.box(2,2,60,60,0x456c60);border.band(48,3,0xc3a276);
 hall('borderFloor',border);
 const paving=stone(0xc7b49c,0x917f74,0xe3d0b3);
 paving.band(32,2,0xac9888);paving.box(32,0,2,32,0xac9888);
 hall('paving',paving);hall('floorPaving',paving);
 const step=tile(64,64);
 for(let y=0;y<64;y+=16){
  step.band(y,16,0x907260);step.band(y,13,0xcda883);step.band(y,3,cream);
 }
 hall('threshold',step);
 for(const name of ['hallRug','mat']){
  const a=tile(64,64);
  a.band(0,64,0x73362c);a.band(3,58,0xac4a36);
  for(const y of [6,54])a.band(y,4,0xefb86d);
  for(let x=0;x<64;x+=16)for(let i=0;i<6;i++){
   a.box(x+7-i,26+i,2+i*2,1,gold);a.box(x+7-i,37-i,2+i*2,1,gold);
  }
  hall(name,a);
 }

 // Cream plaster above a panelled dado. Windows share the same sill height.
 function wall(){
  const a=tile(64,128);
  a.band(0,128,ink);a.band(4,117,0xefd6ad);
  a.band(4,4,cream);a.band(9,8,0xc89a68);a.band(17,5,0xd7b686);
  a.band(78,45,shade);a.band(81,5,gold);a.band(81,2,cream);
  for(let x=0;x<64;x+=32){
   a.box(x+1,88,30,29,0x4a8876);
   a.box(x+4,91,26,26,pine);a.box(x+7,94,20,20,0x1a504b);
  }
  a.band(120,4,0xa96839);
  return a;
 }
 hall('wall',wall());hall('wallH',wall());
 for(let i=1;i<=3;i++){
  const a=wall();
  a.box(6,14,52,90,0xae7c58);a.box(6,13,52,86,cream);
  a.box(9,15,46,81,shade);a.box(12,19,40,73,0x27405c);
  a.box(14,22,36,68,0x5487ac);a.box(14,22,36,27,0x78adca);
  for(let n=0;n<34;n++){
   a.box(15+n,63-n,1,7,0x9bc4d6);a.box(15+n,74-n,1,3,0x80b2cc);
  }
  if(i!==1)a.box(11,38,42,4,shade);
  a.box(30,19,4,74,shade);
  if(i===3)a.box(11,64,42,4,shade);
  a.box(3,94,58,8,shade);a.box(3,94,58,4,gold);
  hall('windowAlt'+i,a);
 }
 const post=tile(64,128);
 post.box(9,0,46,128,ink);post.box(13,2,38,121,0xc99260);
 post.box(16,2,30,119,cream);post.box(22,17,17,81,0xead3ac);
 for(const y of [1,102]){
  post.box(4,y,56,24,shade);post.box(6,y+4,52,13,pine);post.box(6,y+5,52,4,gold);
 }
 hall('column',post);hall('pillar',post);
 const front=tile(64,64);
 front.band(35,29,ink);front.band(38,20,pine);front.band(40,4,cream);
 front.band(45,5,0xd69a55);front.band(51,4,0x327567);
 hall('front',front);
 const side=tile(64,64);
 side.box(0,0,29,64,ink);side.box(4,0,21,64,pine);
 side.box(5,0,5,64,cream);side.box(11,0,4,64,gold);
 hall('sideL',side);hall('sideR',flip(side));hall('wallV',side);
 const back=wall();
 back.box(0,0,28,128,shade);back.box(4,3,10,125,cream);back.box(14,3,5,125,gold);
 for(let y=0;y<64;y++)for(let x=0;x<29;x++){
  const index=(y*64+x)*4;
  front.pixels.writeUInt32BE(side.pixels.readUInt32BE(index),index);
 }
 for(const [name,art] of [['cornerB',back],['facadeCorner',back],['cornerF',front],['facadeFront',front]]){
  hall(name+'L',art);hall(name+'R',flip(art));
 }
 const door=tile(128,128);
 for(const x of [0,108]){
  door.box(x,0,20,128,ink);door.box(x+3,0,14,125,pine);
  door.box(x+5,6,5,118,cream);door.box(x+10,6,4,118,gold);
 }
 door.band(0,22,ink);door.band(3,16,pine);door.band(4,4,cream);door.band(9,4,gold);
 for(let x=20;x<108;x+=22){
  door.box(x,22,22,13,shade);door.box(x+2,22,18,10,0x75a9bf);
 }
 hall('door',door);
 const board=tile(256,128);
 board.band(5,118,ink);board.box(5,10,246,107,cream);
 board.box(8,14,240,99,gold);board.box(12,19,232,89,shade);
 board.box(14,24,228,80,pine);
 for(const x of [7,242])for(const y of [12,108])board.box(x,y,7,7,ink);
 hall('departureBoard',board);

 function lantern(lit,standing){
  const a=tile(48,standing?128:64);
  if(standing){
   a.box(17,45,14,81,ink);a.box(19,45,8,80,pine);a.box(20,45,3,77,gold);
   a.box(8,116,32,12,ink);a.box(12,111,24,11,pine);a.box(12,110,24,4,gold);
  }
  a.box(6,13,36,43,ink);a.box(10,16,28,35,lit?0xffbc54:0x89a8aa);
  a.box(13,20,22,27,lit?0xffffda:0xd2dfcf);a.box(22,16,4,35,0x745437);
  a.box(8,53,32,6,pine);a.box(10,55,28,2,gold);
  for(let i=0;i<7;i++)a.box(20-3*i,2+i*2,8+6*i,2,shade);
  a.box(1,15,46,4,ink);a.box(4,15,40,2,gold);
  return a;
 }
 for(const lit of [false,true]){
  furniture(lit?'lamp':'lamp_off',lantern(lit,true));
  hall(lit?'wallLanternOn':'wallLantern',lantern(lit,false));
 }

 // Programmatic faces replace the source hands. Phaser draws the current minute.
 function face(a,cx,cy,r){
  for(let y=-r;y<=r;y++)for(let x=-r;x<=r;x++){
   if(x*x+y*y<=r*r)rect(a,cx+x,cy+y,1,1,y<-r*.65?0xf9dfa2:0xffedc2);
  }
  for(let i=0;i<12;i++){
   const t=i*Math.PI/6;
   for(let d=r*.77;d<r*.97;d++){
    const size=r>40?4:2;
    rect(a,Math.round(cx+d*Math.sin(t))-size/2,Math.round(cy-d*Math.cos(t))-size/2,size,size,ink);
   }
  }
 }
 const gable=cut('1520x800+8+96',912,480,'gable');
 face(gable,456,360,79);
 save('hall','theme1_roofClock',gable,true);
 const clock=tile(64,64);
 for(let y=0;y<64;y++)for(let x=0;x<64;x++){
  const r=Math.hypot(x-32,y-32);
  if(r<32)clock.box(x,y,1,1,r>29?ink:r>26?gold:pine);
 }
 face(clock,32,32,22);
 hall('wallClock',clock);
}
