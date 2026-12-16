import {industrialBuilding} from "./refined-industrial.mjs";
// World coordinates mirror the original depot atlas. Draw at 4x, including
// the removable roof, so opening a workshop never shifts the tracks.
export function buildDepot({tile,save}){
 const ink=0x222637,slate=0x3a4857,teal=0x205752,rib=0x39736a,
  cream=0xffefcd,brass=0xe4a44e,rust=0xa24938,glass=0x5487ac;
 for(let i=0;i<6;i++){
  const art=industrialBuilding(tile,i);
  save('yard','yard_building'+i,art,true);
 }
 function draw(name,w,h,paint){
  const art=tile(w*4,h*4);
  const box=(x,y,w,h,c)=>art.box(x*4,y*4,w*4,h*4,c);
  const panel=(x,y,w,h,c,edge=ink)=>{
   box(x,y,w,h,edge);box(x+1,y+1,w-2,h-2,c);
  };
  const window=(x,y,w,h)=>{
   panel(x,y,w,h,glass);
   box(x+1,y+1,w-2,2,0x9bc4d6);
   for(let i=3;i<8;i++)box(x+i,y+9-i,2,1,0x82b6dc);
   for(let u=x+6;u<x+w-2;u+=6)box(u,y+1,1,h-2,slate);
   box(x,y+h/2,w,1,ink);
  };
  const stripe=(x,y,w)=>{
   box(x,y,w,3,ink);
   for(let i=0;i<w-6;i+=8)for(let j=0;j<3;j++)box(x+i+2-j,y+j,4,1,brass);
  };
  paint({box,panel,window,stripe});
  save('yard','yard_'+name,art);
 }
 draw('service_ground',32,32,({box})=>{
  box(0,0,32,32,0xb3a498);
  box(0,0,32,.5,0x907d73);box(0,0,.5,32,0x907d73);
  box(.5,.5,31,.5,0xc5b8a3);box(.5,.5,.5,31,0xc5b8a3);
  // Sanded concrete, patches, staggered joints and recessed anchor bolts.
  for(let y=0;y<32;y+=16){
   box(0,y,32,.5,0x8c7d72);box(0,y+.5,32,.5,0xcebfaa);
   const x=y?8:22;
   box(x,y,.5,16,0x89766b);box(x+.5,y+1,.5,15,0xcebfaa);
   for(const u of [x-2,x+2])box(u,y+2,1,1,0x75685f);
  }
  for(let i=1;i<32;i++)box((i*13)%27+1,(i*i*7)%30+1,1+i%3,.75,i%2?0xc4b6a2:0xa19288);
 });
 draw('service_walk',16,16,({box})=>{
  box(0,0,16,16,0x817566);
  for(let i=0;i<4;i++){
   box(.5,i*4,15.5,3.5,0xe3cda1);box(.5,i*4,15.5,.5,cream);
   box(i%2?4:12,i*4,.5,4,0xa49278);
  }
 });
 draw('cabin',56,40,({box,window,panel})=>{
  panel(4,10,48,30,rust);panel(5,11,46,16,cream);
  window(7,13,42,12);
  for(const v of [28,31,34,37])box(6,v,44,1,0x783936);
  panel(31,26,12,14,teal);box(32,28,8,1,rib);box(39,33,2,2,brass);
  panel(0,0,56,12,teal);box(2,1,52,2,rib);
  for(let x=2;x<55;x+=4)box(x,1,1,9,rib);
  box(1,9,54,2,brass);box(2,9,52,.5,cream);
 });
 draw('workshop',352,112,({box,panel,window,stripe})=>{
  panel(1,10,350,100,0xc5bba0);
  for(let x=3;x<338;x+=16)box(x,34,1,74,0xa89c85);
  for(let y=41;y<108;y+=12)box(2,y,348,1,0xb0a48f);
  panel(1,3,350,31,rust);
  for(let j=0;j<6;j++){
   const y=6+4*j;
   box(2,y,348,1,0x723435);
   for(let x=5+j%2*6;x<350;x+=12)box(x,y,1,4,0x793f36);
  }
  panel(0,0,352,6,teal);box(2,1,348,1,rib);
  for(let i=0;i<5;i++){
   const x=3+69*i;
   window(x+16,9,38,16);
   box(x+15,25,40,2,cream);box(x+15,27,40,1,brass);
   panel(x+20,30,28,4,cream);
   // Tool cabinets and the suspended, painted gantry.
   panel(x+6,33,13,11,teal);panel(x+50,33,13,11,slate);
   for(const u of [x+8,x+52])for(const v of [35,38,41])box(u,v,8,1,brass);
   box(x+9,52,48,1,cream);
   stripe(x+9,96,48);
  }
  for(const x of [2,71,140,209,278,343]){
   for(const [y,h] of [[5,46],[99,11]]){
    panel(x,y,7,h,slate);box(x+1,y+1,2,h-2,rib);
    stripe(x,y+h-5,7);
   }
  }
  box(2,108,348,2,ink);box(3,107,346,1,brass);
 });
 draw('workshop_roof',352,112,({panel,box,window})=>{
  panel(0,0,352,110,teal);
  box(2,2,348,48,0x336961);
  for(let x=2;x<346;x+=8){
   box(x,1,2,106,0x103e4b);box(x+2,1,1,106,rib);
  }
  for(const y of [2,48,101]){
   panel(0,y,352,7,slate);box(1,y+1,350,2,brass);
  }
  for(let i=0;i<5;i++){
   const x=12+i*69;
   panel(x,14,50,24,slate);window(x+3,16,44,18);
   box(x+1,35,48,2,brass);
   panel(x+12,65,26,19,slate);
   for(let j=0;j<4;j++){
    box(x+16,68+j*4,18,2,ink);box(x+16,68+j*4,18,1,rib);
   }
   box(x+13,66,23,1,0xb6a190);
   for(const u of [x+3,x+44])for(const v of [16,35])box(u,v,2,2,cream);
  }
 });
 draw('rack',48,24,({panel,box})=>{
  panel(0,0,48,23,slate);
  for(const v of [2,12]){
   for(let j=0;j<4;j++){
    const x=2+j*11;
    panel(x,v,10,9,[teal,rust,0xb37642,glass][(j+v)%4]);
    box(x+3,v+2,4,2,cream);
   }
   box(1,v+9,46,1,brass);
  }
 });
 draw('crates',32,24,({box,panel})=>{
  for(const [x,y] of [[8,1],[1,11],[16,11]]){
   panel(x,y,15,12,0xbd703d);box(x+1,y+1,13,2,0xffcf81);
   for(const u of [x+2,x+11])box(u,y+1,2,10,0x77402c);
   box(x+6,y+4,4,3,cream);
  }
 });
 draw('cart',26,22,({panel,box})=>{
  for(const x of [4,18])panel(x,16,5,6,slate);
  panel(0,1,5,16,brass);panel(2,5,23,13,rust);
  for(const y of [7,11,15])box(6,y,15,1,cream);
  panel(9,0,8,6,teal);
 });
 draw('buffer',32,32,({panel,box,stripe})=>{
  panel(1,1,10,30,rust);panel(11,4,6,24,slate);
  for(const y of [4,23]){panel(2,y,19,6,slate);box(5,y+1,14,1,cream);}
  stripe(1,14,14);
 });
 draw('fence',16,24,({panel,box})=>{
  for(const y of [7,16])panel(0,y,16,4,teal);
  for(const x of [0,8]){panel(x,4,4,19,slate);box(x+1,4,2,3,brass);}
 });
 draw('parking_marker',24,12,({stripe,box})=>{
  stripe(0,2,24);box(0,5,3,6,cream);box(3,9,18,2,cream);
 });
}

// Sample the straight Refined ballast and rails along the original depot
// centre lines. At a turnout, either rail head wins over bare ballast.
export function buildTurnouts({tile,save,track}){
 function curve(name,w,h,paths){
  const art=tile(4*w,4*h),rank=new Float32Array(art.w*art.h);
  for(const path of paths){
   let distance=0;
   for(let i=1;i<path.length;i++){
    const [ax,ay]=path[i-1],[bx,by]=path[i];
    const len=Math.hypot(bx-ax,by-ay),dx=(bx-ax)/len,dy=(by-ay)/len;
    for(let y=0;y<art.h;y++)for(let x=0;x<art.w;x++){
     const u=(x+.5)/4-ax,v=(y+.5)/4-ay;
     const along=u*dx+v*dy,across=v*dx-u*dy;
     const end=Math.max(0,-along,along-len);
     if(end>11||end*end+across*across>=256)continue;
     const row=Math.floor(64+across*4),col=Math.floor((distance+along)*4+track.w)%track.w;
     const weight=257-end*end-across*across+(Math.abs(Math.abs(across)-8)<2?300:0);
     const index=y*art.w+x;
     if(weight<=rank[index])continue;
     rank[index]=weight;
     art.pixels.writeUInt32BE(track.pixels.readUInt32BE((row*track.w+col)*4),index*4);
    }
    distance+=len;
   }
  }
  if(name!=='lead_turn'){
   for(let i=0;i<94;i++)art.box(613+i,228+Math.floor(i*.44),2,9,0x2d303f);
   art.box(700,256,32,24,0x242637);art.box(704,260,24,12,0xffb239);
   art.box(704,260,24,3,0xffefbc);
  }
  save('yard','yard_'+name,art);
 }
 const branch=[[16,112],[96,96],[176,32]];
 curve('switch',208,128,[branch,[[176,0],[176,66]]]);
 curve('switch_end',208,128,[branch,[[176,0],[176,32]]]);
 curve('lead_turn',64,64,[[[55,16],[24,16],[16,24],[16,60]]]);
 const pit=tile(64,128);
 for(let y=0;y<128;y++)track.pixels.copy(pit.pixels,256*y,4*y*track.w,4*y*track.w+256);
 pit.band(43,43,0x272837);
 for(const y of [44,79]){
  pit.band(y,6,0x736260);pit.box(8,y,29,4,0xffc24b);
 }
 pit.box(28,52,6,24,0x525861);
 save('yard','yard_inspection_track',pit);
}
