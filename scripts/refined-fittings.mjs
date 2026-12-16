import {timberBench} from './refined-services.mjs';
function shade(c,t){
 return [16,8,0].reduce((out,shift)=>out|(Math.round((c>>shift&255)*t)<<shift),0);
}
// Furniture is drawn in 4x source pixels. Keep each silhouette on its original
// footprint, including wider alternate seats and twin lanterns.
export function buildFittings({put,size,tile,cut}){
 const ink=0x282438,pine=0x195652,brass=0xd9923f,ivory=0xffebc8,steel=0x67839a,wood=0xa45335,
  teal=0x328679,red=0xb64342,blue=0x4268a0,mint=0x83d5ce;
 function draw(key,paint,group='fittings'){
  const [w,h]=size(key),a=tile(w,h);
  function box(x,y,b,d,c){
   if(x<0||x+b>w||y<0||y+d>h||b<=0||d<=0)throw Error(key+' '+[x,y,b,d,w,h]);
   a.box(x,y,b,d,c);
  }
  function panel(x,y,b,d,c,rim=ivory){
   box(x+3,y,b-6,d,ink);box(x,y+3,b,d-6,ink);
   box(x+3,y+3,b-6,d-7,c);box(x+4,y+3,b-8,2,rim);
   box(x+4,y+5,2,d-11,rim);
   // Recessed enamel with a narrow return on the unlit lower/right edges.
   if(b>=14&&d>=14){
    const edge=shade(c,.71);
    box(x+b-6,y+6,3,d-10,edge);
    box(x+4,y+d-7,b-8,3,edge);
    box(x+6,y+5,b-13,1,shade(rim,.86));
   }
  }
  paint({w,h,box,panel});
  const family=key.replace(/^variant_/,'').replace(/_\d+(_off)?$|_(left|right)$|Open$/,'');
  put(key,a,group==='fittings'?'fitting_'+family:group);
 }
 function variants(kind,count,paint){
  for(let i=0;i<=count;i++)draw(i?'variant_'+kind+'_'+i:kind,ctx=>paint(ctx,i));
 }
 const seat=(kind,colors)=>variants(kind,colors.length-1,({w,h,box,panel},i)=>{
  const c=colors[i],row=kind.startsWith('waitingSeat'),n=row?w/64:1,b=w/n;
  for(const x of [10,w-19])panel(x,h-25,10,25,steel);
  for(let j=0;j<n;j++){
   const x=j*b;
   panel(x+5,h-60,b-10,38,c);panel(x+2,h-31,b-4,18,c,brass);
   for(let u=x+15;u<x+b-15;u+=18)box(u,h-52,1,18,shade(c,.84));
   box(x+9,h-24,b-18,2,shade(c,.77));
   for(let u=x+17;u<x+b-11;u+=18)box(u,h-48,3,4,brass);
   for(const u of [x+1,x+b-12])panel(u,h-34,11,25,pine,brass);
  }
  if(kind==='lounge'){
   panel(5,6,w-10,47,pine,brass);panel(26,12,w-52,34,ink);
   for(const x of [43,60,77]){box(x,24,8,8,brass);box(x+2,21,4,14,brass);}
  }
 });
 for(const kind of ['waitingSeat','waitingSeatRow'])seat(kind,[blue,teal,red]);
 seat('staffRest',[steel,red,teal]);seat('premiumBench',[0x765084,red,pine]);seat('lounge',[pine,red]);
 for(const [i,c] of [wood,steel,red,pine].entries()){
  const key='variant_bench_'+(i+1);
  if(!i){put(key,timberBench(tile,size(key)[0]),'fitting_bench');continue;}
  draw(key,({w,box,panel})=>{
   for(const x of [10,w-20])panel(x,34,10,28,steel);
   for(let j=0;j<3;j++)panel(6,3+j*15,w-12,16,c);
   for(const x of [2,w-14]){panel(x,20,12,35,ink,brass);box(x+3,27,6,6,brass);}
  });
 }
 variants('diningTable',2,({box,panel},i)=>{
  for(const x of [2,96]){panel(x,32,30,60,wood);panel(x,41,30,32,red);}
  panel(54,43,20,43,wood);panel(41,78,46,15,pine);
  panel(27,18,74,45,[ivory,teal,wood][i],brass);
  for(const y of [25,42,57])box(35,y,58,1,0xb58158);
  for(const x of [36,75]){panel(x,31,18,18,ivory);box(x+6,37,7,6,brass);}
  panel(56,12,16,25,teal);box(60,6,9,10,red);
 });
 for(const [i,c] of [undefined,brass,steel,teal].entries())if(i)for(const off of [true,false]){
  draw('variant_lamp_'+i+(off?'_off':''),({w,box,panel})=>{
   panel(w/2-7,24,14,96,pine,brass);panel(w/2-19,110,38,18,pine,brass);
   if(i===1)panel(16,31,64,14,brass);
   for(const x of i===1?[2,54]:[4]){
    panel(x,11,40,44,c);panel(x+6,19,28,31,off?steel:0xffce56,off?mint:ivory);
    panel(x+7,4,26,14,pine,brass);box(x+18,0,5,8,brass);
   }
  });
 }
 variants('bin',4,({panel,box},i)=>{
  const c=[pine,steel,wood,blue,teal][i];
  panel(6,9,36,54,c);panel(3,3,42,16,c,brass);box(13,10,22,5,ink);
  for(const x of [14,23,32])box(x,23,3,30,i===1?ivory:brass);
 });
 variants('planter',3,({w,h,box,panel},i)=>{
  const y=h-29;
  panel(w/2-21,y,42,29,i===1?teal:wood);panel(w/2-26,y-2,52,13,brass);
  for(let n=0;n<7;n++){
   const x=w/2-27+n*6,v=3+Math.abs(n-3)*6;
   box(x+6,v+6,4,y-v-5,pine);panel(x,v,17,14+n%3*3,[teal,0x799542,pine][n%3],0xbdd77e);
   if(i!==1&&n%2)box(x+4,v+5,9,8,i===2?red:brass);
  }
 });
 variants('queueBarrier',2,({box,panel},i)=>{
  for(let x=4;x<60;x++){
   const y=i===2?34:33+Math.floor(13*Math.sin((x-4)*Math.PI/56));
   box(x,y,1,9,ink);box(x,y+1,1,5,i===2?steel:red);
  }
  for(const x of i===1?[27]:[2,50]){
   panel(x,14,12,77,pine,brass);panel(x-2,10,16,18,brass);panel(x-2,80,16,16,steel);
  }
 });
 variants('clockPole',1,({box,panel},i)=>{
  panel(24,43,16,78,pine,brass);panel(14,111,36,17,pine,brass);
  panel(3,4,58,58,i?blue:pine,brass);panel(9,10,46,46,ivory);
  box(30,17,4,19,ink);box(30,32,13,4,ink);box(29,31,6,6,red);
 });
 for(const k of ['partitionH','glassH','partitionV','glassV'])for(const end of k.endsWith('H')?['','_left','_right']:['']){
  draw(k+end,({h,box,panel})=>{
   const glass=k.startsWith('glass'),v=k.endsWith('V');
   const x=v?20:0,b=v?24:64;
   box(x,0,b,h,ink);box(x+3,4,b-6,h-9,glass?steel:wood);
   box(x+5,7,b-10,h-19,glass?mint:pine);
   if(!v)for(let t=0;t<29;t++)box(12+t,52-t,6,2,glass?ivory:teal);
   for(const u of [x,x+b-11])if(!end||u===(end==='_left'?x:x+b-11))panel(u,0,11,h,brass);
  });
 }
 variants('doorway',2,({box,panel},i)=>{
  for(const x of [3,101]){panel(x,4,24,124,pine,brass);panel(x+5,27,14,72,i===1?mint:wood);}
  panel(0,1,128,25,i===2?steel:pine,brass);
  if(i===2)for(const y of [24,30,36])box(22,y,84,5,steel);
  if(i===1)for(const x of [25,84])panel(x,24,18,99,mint);
 });
 for(const kind of ['floor','floorA','floorB','wallH']){
  const colors={floor:[0xe3cfac,0xdbc4ae,0xf3dabe,0xca8755,0xab6b48,0x667582,0x85979c,0x536779],floorA:[0xcb8162,0xb86c4c],floorB:[0xdfc9bb,0x76818c],wallH:[pine,teal,steel]}[kind];
  colors.forEach((c,i)=>draw('variant_'+kind+'_'+(i+1),({h,box,panel})=>{
   box(0,0,64,h,c-0x192017);
   const b=h===128&&i===0?32:64,d=kind==='floor'&&[3,4].includes(i)?16:b===32?16:64;
   for(let x=0;x<64;x+=b)for(let y=0;y<h;y+=d){
    box(x+1,y+1,b-1,d-1,ivory);box(x+2,y+2,b-2,d-2,c);
   }
   if(h===64){
    const line=shade(c,.88);
    if(kind==='floorA'||d===16){
     for(let x=1;x<64;x+=16){
      box(x,1,1,62,line);
      const v=(x*7)%42+8;
      box(x+4,v,1,11,line);box(x+1,v,14,1,line);
     }
    }else{
     for(const u of [5,54])for(const v of [5,54])box(u,v,5,5,line);
     for(let x=12;x<50;x+=13)box(x,(x*7)%37+12,4,1,line);
    }
   }
   if(h===128){panel(0,1,64,18,brass);panel(0,96,64,32,pine);if(i===2)panel(18,8,28,111,ivory,brass);}
  }));
 }
 for(const kind of ['wallNotice','wallMap','wallSchedule','wallPoster','platformBoard','warehouse_sign']){
  draw(kind,({w,h,box,panel})=>{
   const board=kind==='platformBoard'||kind==='warehouse_sign';
   panel(1,4,w-2,h-6,pine,brass);panel(6,9,w-12,h-16,board?ink:ivory,brass);
   if(board)return;
   for(let y=19;y<h-15;y+=11){
    box(14,y,w-28,4,y%2?steel:teal);box(17+(y%3)*8,y-2,7,8,red);
   }
   if(kind==='wallPoster')panel(13,28,w-26,40,blue,brass);
  },'furniture');
 }
 for(const k of ['lockerSmall','lockerLarge','lockerDecor','recyclingDecor']){
  draw(k,({w,h,box,panel})=>{
   const n=w/32,d=h===128?54:34;
   panel(0,7,w,h-7,pine,brass);
   for(let j=0;j<n;j++)for(const v of [14,14+d]){
    panel(3+j*32,v,26,d-1,k==='recyclingDecor'?[blue,teal,wood,steel][j]:steel,mint);
    for(const y of [6,10,14])box(j*32+9,v+y,13,2,ink);
    box(j*32+8,v+20,9,5,ivory);box(j*32+19,v+21,5,5,brass);
   }
  });
 }
 for(const k of ['vendingDecor','variant_vendingDecor_1','ticketMachine','informationKiosk','toilet']){
  draw(k,({w,h,box,panel})=>{
   if(k==='toilet'){
    panel(2,1,60,45,ivory,brass);panel(6,31,52,62,ivory);panel(14,39,36,42,steel);panel(19,45,26,30,mint);return;
   }
   const vend=k.includes('ending');
   panel(3,5,w-6,h-5,vend?red:pine,brass);panel(9,13,46,74,ink);
   if(vend)for(let y=22;y<76;y+=18)for(let x=15;x<50;x+=12){
    box(x,y,9,14,[brass,mint,red][(x-15)/12]);box(x+2,y,5,3,ivory);
   }else{
    panel(12,20,40,37,steel,mint);box(19,29,24,5,ivory);
    for(let x=14;x<52;x+=10)box(x,66,7,7,brass);
   }
   if(!vend){
    box(18,38,26,3,mint);box(18,45,15,2,mint);
    box(15,78,34,2,teal);
   }else{
    for(const y of [24,42,60])box(16,y+5,32,2,ivory);
   }
   panel(10,93,44,23,ink,brass);box(17,100,27,5,ivory);
  });
 }
 for(const k of ['ticketGate','ticketGateOpen']){
  draw(k,({box,panel})=>{
   for(const x of [3,96]){
    panel(x,6,29,89,pine,brass);panel(x+3,10,23,25,steel);
    box(x+7,16,15,11,k==='ticketGate'?red:mint);
   }
   if(k==='ticketGate'){panel(21,39,86,22,red);box(33,47,62,6,ivory);}
  });
 }
 draw('infoDesk',({panel,box})=>{
  panel(4,21,120,97,pine,brass);panel(12,27,104,65,steel,mint);
  panel(40,2,48,55,blue);box(60,13,8,7,ivory);box(60,25,8,21,ivory);
  panel(14,58,36,28,ink,brass);box(20,65,23,12,mint);
  for(let x=74;x<105;x+=10){box(x,62,9,23,x%4?red:pine);box(x+1,65,7,4,ivory);}
  panel(0,85,128,43,wood,brass);panel(24,91,80,30,pine,brass);
  for(const x of [49,62,75]){box(x,101,6,11,brass);box(x-3,104,12,5,brass);}
 });
 draw('bridge',({box})=>{
  box(0,0,128,128,ink);
  for(let y=0;y<128;y+=16){box(6,y,116,14,wood);box(6,y,116,3,brass);}
  for(const x of [1,119])box(x,0,8,128,ivory);
 },'shared');
 variants('flowerBox',1,({box,panel},i)=>{
  panel(3,41,122,39,wood,brass);
  for(let x=8;x<106;x+=14){
   panel(x-4,14+x%11,27,26,pine,teal);
   panel(x,5+x%13,19,19,i?0xb13973:ivory);box(x+7,11+x%13,6,6,brass);
  }
 });
 variants('stationFountain',1,({box,panel},i)=>{
  const c=i?blue:0xa59382;
  for(const [x,y,w,h] of [[4,62,120,55],[25,39,78,36],[46,14,36,33]]){
   panel(x,y,w,h,c);panel(x+6,y+4,w-12,h-13,teal,mint);
  }
  for(let j=0;j<5;j++){box(40+j*11,35,5,53,mint);box(41+j*11,38,2,40,ivory);}
  box(60,2,8,41,mint);box(62,6,3,23,ivory);
 });
 variants('stationBunting',1,({box,panel},i)=>{
  for(const x of [1,115])panel(x,6,12,106,pine,brass);
  for(let x=8;x<121;x++){
   const y=16+Math.floor(Math.sin((x-8)/112*Math.PI)*15);
   box(x,y,1,4,ink);
   const n=Math.floor((x-8)/16);
   box(x,y+4,1,6+2*(8-Math.abs(x%16-8)),i?(n%2?red:ivory):[red,brass,teal][n%3]);
  }
 });
 function luggage(box,panel,x,y,c){
  panel(x+11,y,24,20,brass);panel(x,y+10,46,40,c);
  for(const u of [9,32]){
   box(x+u,y+13,5,33,brass);box(x+u,y+13,2,33,ivory);
   box(x+u-1,y+26,7,6,ink);box(x+u+1,y+27,3,3,brass);
  }
  box(x+18,y+18,10,6,ivory);
 }
 variants('suitcaseDisplay',2,({box,panel},i)=>luggage(box,panel,9,13,[blue,wood,red][i]));
 variants('luggageTrolley',1,({box,panel},i)=>{
  for(const x of [14,90])panel(x,75,20,21,steel);
  panel(2,67,123,16,pine);panel(99,12,12,62,brass);panel(98,8,30,14,pine);
  if(!i){luggage(box,panel,4,16,wood);luggage(box,panel,50,16,red);}
 });
 const model=cut('549x262+38+139',128,76,'engines');
 draw('heritageDisplay',({box,panel})=>{
  panel(0,76,128,24,pine,brass);box(38,84,52,8,brass);
  for(let j=0;j<128*76;j++)if(model.pixels[j*4+3])box(j%128,Math.floor(j/128),1,1,model.pixels.readUInt32BE(j*4)>>>8);
 });
}
