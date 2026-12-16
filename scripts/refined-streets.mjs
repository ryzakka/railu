export {brush,hipRoof,windowPane,ink,cream,gold,stone,pine,rust,slate};
// Scenery uses the depot's ink, enamel, glass and brass. Coordinates are
// world pixels, including half-pixel bevels on the same 4x grid as the trains.
const ink=0x222637,cream=0xffefcd,gold=0xe4a44e,stone=0xb6a190;
const pine=[0x143b3d,0x205752,0x39736a,0x76a092];
const rust=[0x63363a,0xa24938,0xc76a45,0xe89a66];
const slate=[0x283747,0x355174,0x517595,0x87a6bc];
const sage=[0x274b43,0x376853,0x578857,0x7ea65f,0xa2be72];
const olive=[0x304b43,0x4e7050,0x779551,0x99ae5e,0xbac975];

function brush(a){
 const w=a.w/4,h=a.h/4;
 function box(x,y,width,height,c){
  const l=Math.round(4*x),t=Math.round(4*y),r=Math.round(4*(x+width)),b=Math.round(4*(y+height));
  if(l<0||t<0||r>a.w||b>a.h)throw Error('Scenery outside sprite '+[w,h,x,y,width,height]);
  a.box(l,t,r-l,b-t,c);
 }
 const panel=(x,y,w,h,c,edge=ink)=>{
  box(x,y,w,h,edge);box(x+1,y+1,w-2,h-2,c);
 };
 function bar(x,y,w,c){
  box(x,y,w,3,ink);box(x+.5,y+.5,w-1,1.75,c);box(x+1,y+.5,w-2,.5,cream);
 }
 // Rounded crowns built from horizontal pixel runs, with a consistent
 // upper-left key light and a few stepped tips instead of leaf noise.
 function crown(x,y,r,p=sage,aspect=.85){
  const ry=Math.round(r*aspect);
  // Overlapping leaves have a single shaded underside. Vary the silhouette
  // by position, so repeating hedges retain a continuous outline.
  const seed=Math.floor(x*17+y*5);
  for(let v=1-ry;v<ry;v++){
   const dx=Math.round(r*Math.sqrt(1-(v/ry)**2));
   const l=x-dx+(v+seed)%3*.5,right=x+dx-(v+seed)%5*.25;
   const span=right-l;
   box(l,y+v,span,1,p[0]);
   if(span<3||v===ry-1)continue;
   box(l+.75,y+v,span-1.5,1,p[1]);
   const shade=(v+seed)%3;
   if(v<ry*.5)box(l+.75,y+v,(span-1.5)*(.72+shade*.1),1,p[2]);
   if(v<ry*.12)box(l+.75,y+v,(span-1.5)*(.52+shade*.12),1,p[3]);
   if(v<-ry*.45)box(l+1,y+v,(span-2)*.61,.75,p[4]);
  }
  for(let i=0;i<r;i++){
   const u=x+Math.round(Math.sin(i*7+seed)*r*.58);
   const v=y+Math.round(Math.cos(i*3+seed)*ry*.56);
   box(u-1,v,1.75,1,p[v<y?4:2]);box(u,v-.5,1,.5,p[v<y?4:3]);
  }
 }
 function tree(x,y,r,p=sage){
  const branch=y-Math.round(r*1.2);
  panel(x-2,branch,4,y-branch,0x966344);
  box(x-3,y-1,6,1,ink);
  for(let i=0;i<r*.6;i++)for(const d of [-1,1])box(x-1+d*i,branch+6-i,3,2,ink);
  for(const [dx,dy,size] of [[0,0,.61],[-.46,-.17,.54],[.43,-.25,.55],[-.14,-.64,.6],[.35,-.72,.35]]){
   crown(x+Math.round(dx*r),branch+Math.round(dy*r),Math.round(r*size),p);
  }
 }
 function hedge(x,y,count,r,p=sage,bloom){
  for(let i=0;i<count;i++){
   const u=x+i*(2*r-3),v=y-r-2-(i*5+x)%4;
   crown(u,v,r-(i%3===1?1:0),p,1+(i%3)*.12);
   if(bloom&&i%3!==1){
    box(u-1,v-2,3,2,bloom);box(u,v-3,1,4,bloom);box(u,v-2,1,1,cream);
   }
  }
 }
 return {w,h,box,panel,bar,crown,tree,hedge};
}

export function roadsidePlant(tile,w,h,model){
 const a=tile(w,h),b=brush(a),x=b.w/2,y=b.h;
 const p=model===1?olive:sage;
 if(model<2)b.tree(x,y,model===0?19:17,p);
 else if(model===2){
  b.panel(x-2,y-12,4,12,0x805344);
  for(let i=0;i<4;i++)b.crown(x,y-16-9*i,9-i,sage,1.55);
 }else{
  if(model===5)b.crown(x,y-19,6,sage,2);
  b.crown(x,y-(model===4?11:8),model===3?5:7,p,model===4?1.45:1);
  b.panel(x-5,y-6,10,6,0xb67347);
  b.bar(x-6,y-7,12,gold);
 }
 return a;
}

export function vergeBed(tile,i,height){
 const a=tile(512,height),{box,bar,hedge,crown}=brush(a),y=Math.floor(height/4)-1;
 // Low iron railings, stone edging and short groups of shrubs. The bottom
 // row and the narrow reserve for three tracks use only ground cover.
 const p=i%3===0?olive:sage;
 if(i===1||i===4){
  for(const v of [y-15,y-10])bar(22,v,84,pine[2]);
  for(let x=22;x<=106;x+=14){
   box(x-1,y-18,3,17,ink);box(x,y-17,1,14,pine[3]);box(x-1,y-18,3,2,gold);
  }
 }
 if(i<6){
  const center=[39,86,74,55,78,55][i];
  if(i%2===0){
   crown(center,y-12,10,p,1.25);
   crown(center+10,y-10,7,sage,1.4);
   crown(center-9,y-9,7,olive);
  }
  hedge(i%2?26:22,y-1,7,8,p,i===1?cream:undefined);
  if(i===2||i===5)bar(16,y-3,96,stone);
 }
 hedge(9+i%3*3,y,i===1?3:5,5,sage,i===3?cream:undefined);
 hedge(88,y,5,5,olive,i%3===1?0xcf7857:undefined);
 if(i>=6)hedge(42+i%2*11,y,4,4,p);
 return a;
}

// Raised ribs and cap flashings match the standing seams of the station.
function hipRoof(b,x,y,w,h,p,taper){
 const {box,bar}=b;
 for(let j=0;j<h;j++){
  const left=Math.round(taper*(1-j/h));
  const u=x+left,length=w-left*2;
  box(u,y+j,length,1,ink);
  box(u+1,y+j,length-2,1,p[1]);
  if(j===2||(j===3&&h>6))box(u+2,y+j,length-4,1,p[2]);
  if(j>=h-(h<7?1:3))box(u+2,y+j,length-4,1,p[0]);
  for(let dx=4;dx<w-left-2;dx+=6){
   if(dx<=left+2)continue;
   box(x+dx,y+j,1,1,p[0]);box(x+dx+1,y+j,.75,1,j<h/2?p[3]:p[2]);
  }
  box(u+1,y+j,2,1,p[3]);box(u+3,y+j,1,1,p[0]);
  box(u+length-4,y+j,2,1,p[0]);
 }
 bar(x+taper-1,y-1,w-2*taper+2,p[2]);
 bar(x,y+h-1,w,gold);
 box(x+2,y+h+2,w-4,1.5,p[0]);
}

function windowPane(b,x,y,w,h){
 const {box,panel,bar}=b;
 panel(x-1,y-1,w+2,h+3,cream,0x94684c);
 panel(x,y,w,h,0x395174);
 box(x+1,y+1,w-2,h-3,0x5487ac);
 box(x+1,y+1,w-2,h/2,0x6192b7);
 box(x+1,y+1,w-2,1,0xbbe1e7);
 for(let i=0;i<w-5;i++){
  box(x+2+i,y+h-4-i,1,2,0x78adca);
  box(x+3+i,y+h-3-i,1,.5,0x9bc4d6);
 }
 box(x+w/2-.5,y+1,1,h-2,ink);box(x+1,y+5.5,w-2,1,ink);
 bar(x-2,y+h,w+4,stone);box(x-1,y+h+2,w+2,.5,gold);
}
function entrance(b,x,y,p){
 const {panel,box,bar}=b;
 panel(x-8,y-1,16,25,p[1]);
 panel(x-6,y+1,12,9,0x5885a5);
 box(x-5,y+2,10,1,0xabdaeb);box(x-.5,y+1,1,8,ink);
 panel(x-6,y+12,12,9,p[2],p[0]);
 box(x-5,y+13,10,1,p[3]);box(x-5,y+14,1,6,p[3]);
 box(x+4,y+10,2,2,gold);box(x+4,y+10,1,1,cream);
 bar(x-10,y+23,20,stone);
}
function gable(b,x,y,r,p){
 for(let i=0;i<=r;i++){
  const h=Math.floor(i*.75);
  b.box(x-i,y+h,i*2+1,3,cream);
  for(const d of [-1,1]){
   b.box(x+i*d-1,y+h,3,3,ink);b.box(x+i*d,y+h+.75,1,1.25,p[2]);
  }
 }
 b.bar(x-r,y+Math.floor(r*.75)+2,2*r+1,gold);
 for(let j=0;j<3;j++)b.box(x-4,y+7+2*j,9,1,p[0]);
}
function facade(b,x,base,w,p,upper,brick){
 const {box,panel,bar}=b;
 const top=base-(upper?55:31);
 panel(x-w/2,top,w,base-top,brick?0xb96749:0xead3ae);
 if(brick)for(let v=top+3;v<base-5;v+=4){
  box(x-w/2+1,v,w-2,.5,0x994a3c);
  for(let u=x-w/2+5+v%8;u<x+w/2-1;u+=8)box(u,v-3,.5,3,0x994a3c);
 }
 bar(x-w/2,base-6,w,p[1]);
 box(x-w/2+1,base-3,w-2,2,0x736169);
 box(x-w/2+1,top+1,w-2,4,brick?0x924533:0xcfa779);
 for(const d of [-1,1]){
  const u=x+d*(w/2-3);
  panel(u-2,top+1,4,base-top-4,cream,p[0]);
  box(u,top+2,1,base-top-6,0xc89a68);
  for(const v of [top+3,base-8])bar(u-3,v,6,gold);
  windowPane(b,x+d*(w/2-15)-6,base-24,12,15);
 }
 entrance(b,x,base-26,p);
 if(upper){
  bar(x-w/2-1,base-31,w+2,p[1]);
  box(x-w/2+2,base-28,w-4,1,brick?0x843530:0xbe906c);
  for(const d of [-1,0,1])windowPane(b,x+d*(w/2-15)-7,base-49,14,13);
 }
 return top;
}
function townhouse(tile,i){
 const a=tile(384,360),b=brush(a);
 const p=[rust,pine,slate,pine,rust,slate][i];
 const w=[72,70,80,78,76,74][i],upper=i!==0&&i!==4;
 const top=facade(b,48,90,w,p,upper,i===2||i===4);
 if(i===4||i===0){
  b.panel(68,top-25,8,18,0xa05844);b.bar(67,top-25,10,stone);
 }
 hipRoof(b,48-w/2-4,top-17,w+8,18,p,[14,20,4,10,19,7][i]);
 if(i%2===0)gable(b,48,top-15,17,p);
 if(i===1||i===5){
  // Small upper balcony with a brass handrail.
  for(let x=32;x<66;x+=4)b.box(x,top+18,1,8,p[0]);
  b.bar(30,top+16,36,gold);b.bar(29,top+24,38,p[1]);
 }
 if(i===3){
  for(const x of [24,72])hipRoof(b,x-9,top+2,18,4,p,2);
 }
 if(i===3||i===4)hipRoof(b,37,56,22,6,p,4);
 return a;
}

function countryside(tile,i){
 const a=tile(448,332),b=brush(a);
 const {box,bar,panel,tree,hedge}=b;
 if(i===4){
  tree(94,80,17);
  const top=facade(b,43,83,68,rust,false,false);
  hipRoof(b,5,top-16,76,17,rust,13);
  gable(b,43,top-14,16,pine);
 }else if(i===0||i===2){
  const market=i===2,p=market?rust:pine;
  panel(13,76,86,7,stone);bar(11,75,90,cream);
  for(const x of [17,35,74,92]){
   panel(x,44,4,31,p[1]);bar(x-1,70,6,gold);
  }
  hipRoof(b,8,28,96,17,p,24);
  if(market){
   panel(20,61,72,14,pine[1]);
   for(let j=0;j<4;j++){
    const u=22+17*j;
    panel(u,64,16,9,pine[2],gold);
    for(let k=0;k<5;k++){
     const dx=u+2+k%3*5+(k>2?2:0),v=k<3?58:55;
     box(dx-1,v-1,5,5,ink);box(dx,v,3,3,[0xd95d42,0x94ad56,0xea9b39,0xeabb54][j]);
     box(dx,v,1,1,cream);
    }
   }
   bar(18,61,76,gold);
   for(const x of [28,80]){box(x,47,1,5,ink);panel(x-2,51,5,6,0xffc15c);}
  }else{
   hipRoof(b,30,19,52,10,p,15);
   for(const x of [21,63]){
    for(let dx=0;dx<26;dx+=4)box(x+dx,64,1,11,p[0]);
    bar(x,63,29,gold);
   }
   for(let j=0;j<3;j++)bar(46-j*2,74+j*3,20+j*4,stone);
  }
 }else if(i===1){
  tree(29,51,18);tree(10,57,9,olive);
  panel(62,31,25,15,0xc39362);panel(70,33,9,13,pine[1]);
  hipRoof(b,58,22,33,8,rust,7);
  // Rice paddies follow a stepped contour. Staggered stalks expose little
  // ribbons of irrigation water between the green and golden strips.
  for(let j=0;j<4;j++){
   const start=[19,9,4,14][j],end=[93,105,99,106][j];
   for(let x=start;x<=end;x++){
    const lip=Math.min(x-start,end-x,6);
    const y=47+j*8+Math.round(2*Math.sin(.11*x+j)+Math.cos(.23*x))-lip;
    box(x,y,1,6+lip,sage[1]);
    box(x,y,1,3+lip,j%2?0x8fa852:0xbcad57);
    box(x,y+lip+3,1,1,0x536e47);
    box(x,y+lip+4,1,1,x%8<5?0x72a68b:0x44766a);
    if(x%3===0){
     const stem=y-2+(x+j)%4;
     box(x,stem,1,5,olive[1]);box(x+1,stem+1,1,2,olive[2]);
     box(x-1,stem-1,1,3,j%2?0xb4ca66:0xe5c66a);
    }
   }
  }
  hedge(10,82,3,5,sage);
 }else if(i===3){
  tree(35,77,23);tree(74,80,16,olive);
  hedge(17,82,5,7,sage);hedge(71,81,4,5,olive);
 }else{
  // A second silhouette for the river bank, with a taller central crown.
  tree(60,72,28);tree(32,77,14);tree(86,79,12,olive);
  hedge(24,81,4,5,olive);hedge(55,83,5,7,sage);
 }
 return a;
}

export function buildStreets({tile,save}){
 for(let i=0;i<6;i++)save('country','country_'+i,countryside(tile,i),true);
 for(let i=0;i<6;i++)save('district','district_house'+i,townhouse(tile,i),true);
}

// Keep the painted goods from each source. The fascia, posts, counter and
// shutters share one set of heights, even on 16px expansion modules.
const shops={
 // enamel, product crop in source pixels, seven-row enamel sign
 cafe:[rust,22,55,150,40,['.....#.','..#.#..','.......','######.','.#..#.#','.####..','#######']],
 market:[pine,22,46,148,42,['.#...#.','..#.#..','#######','#.#.#.#','.#.#.#.','.#####.','.......']],
 restaurant:[rust,33,51,190,40,['#.#.#.#','#.#.#.#','###.#.#','.#..###','.#...#.','.#...#.','.#...#.']],
 bakery:[[0x63363a,0x975233,0xb67a3d,0xedbd64],22,61,148,32,['.......','..####.','.##.#.#','#.##..#','#...##.','.####..','.......']],
 flower:[[0x532b41,0x91455a,0xb3606b,0xeaa48e],15,50,98,45,['..###..','.#####.','..###..','...#...','.#.#.#.','..###..','...#...']],
 news:[slate,16,49,96,47,['#######','#.....#','#.###.#','#.....#','#.###.#','#.....#','#######']],
 souvenir:[[0x362c4b,0x654567,0x8f6386,0xc89bb6],25,51,142,41,['.##.##.','..###..','#######','#..#..#','#######','#..#..#','#######']],
};
export function buildShop(tile,kind,source,put){
 const [p,sx,sy,sw,sh,logo]=shops[kind];
 function kiosk(side,closed){
  const a=tile(side?64:source.w,128);
  const b=brush(a),{box,panel,bar,w}=b;
  const left=side&&side!=='left'?0:4,right=side&&side!=='right'?w:w-4;
  box(0,6,w,25,ink);box(0,7,w,23,p[1]);
  box(left,11,right-left,12,ink);
  if(closed){
   for(let y=11;y<23;y+=2){
    box(left,y,right-left,1.5,0x6b7483);box(left,y,right-left,.5,0xb0b6bc);
   }
   if(!side)panel(w/2-2,19,4,4,gold);
  }else{
   const width=(right-left)*4;
   const crop=side?Math.min(sw,width):sw;
   const x0=sx+Math.floor((sw-crop)/2);
   for(let y=0;y<44;y++)for(let x=0;x<width;x++){
    const start=((sy+Math.floor(y*sh/44))*source.w+x0+Math.floor(x*crop/width))*4;
    const target=((46+y)*a.w+left*4+x)*4;
    a.pixels.writeUInt32BE(source.pixels.readUInt32BE(start),target);
   }
  }
  for(const x of [0,w-4]){
   if(side&&side!==(x===0?'left':'right'))continue;
   panel(x,8,4,23,cream);box(x+2,9,1,20,0xc68c55);
   bar(x,10,4,gold);bar(x,27,4,gold);
  }
  bar(0,22.5,w,gold);
  for(let x=left;x<right;x+=8){
   const width=Math.min(8,right-x);
   panel(x,25,width,5,p[1],p[0]);
   box(x+.5,25.5,width-1,.5,p[3]);box(x+1,26,width-2,.5,p[2]);
   box(x+1,26,.5,3,p[2]);box(x+width-1.5,26,.5,3,p[0]);
  }
  box(0,30,w,1.5,ink);
  hipRoof(b,0,5,w,5,p,side?1:3);
  if(!side){
   const mid=w/2;
   for(const sign of [-1,1]){
    for(let i=0;i<3;i++)box(mid+(sign<0?-12+i*2:5),5+i*1.5,7-2*i,.75,gold);
   }
   for(let v=0;v<48;v++)for(let x=0;x<48;x++){
    const r=Math.hypot(x-23.5,v-23.5);
    if(r<=24)box(mid-6+x/4,v/4,.25,.25,r>21?ink:r>18?(v<21?cream:gold):p[0]);
   }
   logo.forEach((row,y)=>[...row].forEach((v,x)=>{
    if(v==='#')box(mid-3.5+x,2.5+y,1,1,cream);
   }));
  }
  return a;
 }
 for(const closed of [false,true]){
  const suffix=closed?'_closed':'';
  put(kind+suffix,kiosk(null,closed));
  for(const side of ['left','middle','right'])put('module_'+kind+'_'+side+suffix,kiosk(side,closed));
 }
}
