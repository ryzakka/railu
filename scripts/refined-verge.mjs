// The verge is purely scenery. No sprites are registered as buildable items.
export function buildVerge({cut,tile,save}){
 const put=(key,art)=>save('verge','life_'+key,art,true);
 for(let i=0;i<8;i++){
  const y=[36,38,272,336,535,548,807,807][i];
  const bottom=[250,250,507,507,761,761,980,980][i];
  put('garden'+i,cut('748x'+(bottom-y)+'+'+(i%2*768+10)+'+'+y,512,Math.round((bottom-y)*.685),'verge'));
 }
 // Soft-edged light source. Its tint and dimensions depend on each fitting.
 const glow=tile(128,128);
 for(let y=0;y<128;y++)for(let x=0;x<128;x++){
  const d=Math.hypot(x-63.5,y-63.5)/64;
  const falloff=Math.max(0,1-d*d);
  glow.pixels.writeUInt32BE(0xffffff00+Math.round(255*falloff**3),4*(128*y+x));
 }
 save('verge','life_glow',glow);
 const ink=0x36243a,fur=0xe87c35,white=0xffeac4;
 for(let frame=0;frame<6;frame++){
  const a=tile(112,80);
  const lift=[0,3,6,3,0,-2][frame];
  for(let i=0;i<11;i++){
   const x=35-i*3,y=56-Math.round(6*Math.sin(i*.58)+i*lift/4);
   a.box(x,y,12,12,ink);a.box(x+2,y+2,9,8,i>=8?white:i%4===0?0x9d4432:fur);
  }
  function block(x,y,w,h,c){
   a.box(x+3,y,w-6,h,ink);a.box(x,y+3,w,h-6,ink);a.box(x+3,y+3,w-6,h-6,c);
  }
  block(30,39,52,35,fur);block(51,31,33,44,fur);
  a.box(56,45,20,26,white);
  for(const u of [45,69])block(u,65,20,13,white);
  for(const u of [37,46])a.box(u,42,5,12,0xa34426);
  const bob=frame===3?2:0;
  for(const x of [46,78]){
   for(let i=0;i<9;i++){
    a.box(x+7-i,6+bob+i*2,5+2*i,2,ink);
    if(i>2)a.box(x+10-i,6+bob+i*2,2*i-1,2,0xf7a27e);
   }
  }
  block(43,21+bob,56,34,fur);
  for(const x of [57,69,81])a.box(x,24+bob,5,7,0x9b422e);
  for(const x of [56,82])a.box(x,35+bob,6,frame===4?2:7,ink);
  a.box(62,43+bob,20,9,white);a.box(69,42+bob,6,5,ink);
  for(const x of [37,92])a.box(x,46+bob,14,2,white);
  put('cat'+frame,a);
 }
}
