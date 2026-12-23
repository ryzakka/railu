import {buildTown} from './refined-town.mjs';
import {buildGround} from './refined-ground.mjs';
import {buildStreets} from './refined-streets.mjs';
import {buildSigns,buildActivitySigns} from "./refined-signs.mjs";
import {buildDepot,buildTurnouts} from "./refined-depot.mjs";
import {buildVerge} from './refined-verge.mjs';
import {buildStations} from './refined-stations.mjs';
import {buildActors} from './refined-actors.mjs';
import {buildLandscape} from './refined-landscape.mjs';
import {buildFleet} from './refined-fleet.mjs';
import {buildConcourse} from './refined-concourse.mjs';
// Offline art build. ImageMagick handles PNG I/O and resampling. All geometry is in
// source pixels at 4x world resolution, including the sliding door components.
import {execFileSync} from 'node:child_process';
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs';

const out='public/assets/refined';
mkdirSync(out,{recursive:true});
const manifest={};
function save(group,key,{w,h,pixels},palette=false){
 const path='./assets/refined/'+key+'.png';
 execFileSync('convert',['-size',w+'x'+h,'-depth','8','rgba:-','-strip',
  ...(palette?['+dither','-colors','256','PNG8:public/'+path]:['public/'+path])],{input:pixels});
 (manifest[group]??={})[key]={path,w,h};
}
function cut(box,w,h,source='heritage'){
 const pixels=execFileSync('convert',['art-source/refined/'+source+'.png','-crop',box,'+repage',
  '-channel','A','-threshold','50%','+channel','-filter','Lanczos','-resize',w+'x'+h+'!',
  '-depth','8','rgba:-'],{maxBuffer:2**21});
 return {w,h,pixels};
}
function rect({w,pixels},x,y,width,height,color){
 const rgba=(color*256+255)>>>0;
 for(let j=y;j<y+height;j++)for(let i=x;i<x+width;i++)pixels.writeUInt32BE(rgba,(j*w+i)*4);
}
function recolor({w,h,pixels},paint){
 const copy=Buffer.from(pixels);
 for(let i=0;i<copy.length;i+=4){
  const [r,g,b]=[pixels[i],pixels[i+1],pixels[i+2]];
  if(g-r<22||g<=b||g<40)continue;
  const rgb=paint==='red_cream'?[g*1.9,r+4,g*.42]:[r+3,g*.68,g*1.65];
  rgb.forEach((v,c)=>copy[i+c]=Math.min(255,Math.round(v)));
 }
 return {w,h,pixels:copy};
}
function flip({w,h,pixels}){
 const copy=Buffer.alloc(pixels.length);
 for(let y=0;y<h;y++)for(let x=0;x<w;x++)copy.writeUInt32BE(pixels.readUInt32BE((y*w+x)*4),(y*w+w-1-x)*4);
 return {w,h,pixels:copy};
}
function doors(source,frame){
 const {w,h,pixels}=source;
 const car={w,h,pixels:Buffer.from(pixels)};
 // Recess, brass handrails and illuminated stair treads behind two rigid panels.
 for(const [x,sign] of [[36,1],[694,-1]]){
  rect(car,x,80,38,76,0x17182b);
  rect(car,x+5,84,28,62,0x37354a);
  rect(car,x+9,87,20,49,0x25253a);
  rect(car,x+8,83,22,3,0xffd790);
  for(const u of [4,31])rect(car,x+u,94,3,47,0xe1b570);
  for(const y of [139,145,151])rect(car,x+3,y,32,3,y===151?0xe5ad53:0x887977);
  const shift=Math.round(38*frame/4);
  for(let y=80;y<156;y++){
   const start=((y*w)+x+(sign===1?0:shift))*4;
   pixels.copy(car.pixels,start+sign*shift*4,start,start+(38-shift)*4);
  }
 }
 return car;
}
const green=cut('1312x296+112+30',768,176);
const blue=cut('1312x296+112+365',768,176);
const diesel=cut('998x280+256+704',512,176);
for(const paint of ['green_gold','blue_cream','red_cream']){
 const coach=paint==='green_gold'?green:paint==='blue_cream'?blue:recolor(green,paint);
 const loco=paint==='green_gold'?diesel:recolor(diesel,paint);
 save(paint,'loco_'+paint+'_right',loco,true);
 save(paint,'loco_'+paint+'_left',flip(loco),true);
 ['closed','door1','door2','door3','open'].forEach((frame,i)=>{
  save(paint,'economy_'+paint+'_'+frame,i?doors(coach,i):coach,true);
 });
}

// Seamless station modules. Each row spans a multiple of one tile.
function tile(w,h){
 const art={w,h,pixels:Buffer.alloc(w*h*4)};
 art.box=(...args)=>rect(art,...args);
 art.band=(y,height,color)=>rect(art,0,y,w,height,color);
 return art;
}
const ink=0x292639, cream=0xffebce, brass=0xe3a544, pine=0x13554c;
function platform(island,end){
 const a=tile(64,192);
 a.band(0,192,0x89786e);
 for(let y=0;y<156;y+=32){
  for(let x=0;x<64;x+=32){
   a.box(x,y,31,31,0xe9cfad);
   a.box(x+1,y+2,30,29,((y+x)/32)%2?0xd1b798:0xd7c1a4);
   a.box(x+2,y+29,29,2,0xb79e89);
  }
 }
 for(const y of island?[0,121]:[121]){
  a.band(y,18,0xa77446);a.band(y,15,0xeeb450);a.band(y,3,0xffdf87);
  for(let x=2;x<64;x+=8){
   a.box(x,y+6,4,7,0xc37e37);a.box(x,y+5,4,5,0xffdc77);
  }
 }
 a.band(140,17,0x968172);
 a.band(141,14,0xc7ad93);
 a.box(0,141,3,14,0xa99076);
 a.band(157,35,ink);a.band(157,10,0x977965);a.band(157,6,cream);
 a.band(170,18,0x645258);a.band(173,3,0x806861);
 a.box(0,167,4,24,0x413a48);a.box(4,171,4,17,0x91746a);
 if(end!=='M'){
  const x=end==='L'?0:56;
  a.box(x,0,8,192,ink);a.box(x+2,0,4,162,cream);
 }
 return a;
}
function canopy(end){
 const a=tile(64,96);
 a.band(0,87,ink);a.band(4,61,pine);a.band(8,50,0x27776b);
 for(let x=0;x<64;x+=32){
  a.box(x,6,5,58,0x113a3a);a.box(x+5,6,5,55,0x6ba391);
  a.box(x+10,9,3,50,0x488c80);
 }
 a.band(5,4,0x92baa1);a.band(57,5,0x174944);
 a.band(65,17,0xa7794e);a.band(65,5,cream);a.band(70,6,brass);
 a.box(26,80,12,16,ink);a.box(29,80,6,12,0x977565);
 if(end!=='M'){
  const x=end==='L'?0:54;
  a.box(x,0,10,87,ink);a.box(x+3,4,4,76,brass);
 }
 return a;
}
for(const end of ['L','M','R']){
 for(const island of [false,true])save('platform','theme1_'+(island?'islandFit':'south')+end,platform(island,end));
 save('platform','theme1_canopy'+end,canopy(end));
}
// Leave space in the sign faces for the existing live destination and number.
function sign(width,height,top,bottom,posts){
 const a=tile(width,height);
 for(const x of posts){
  a.box(x-6,bottom,12,height-bottom,ink);
  a.box(x-3,bottom,6,height-bottom,0x9b7053);
  a.box(x-10,height-6,20,6,ink);
  a.box(x-9,height-9,18,4,brass);
 }
 for(const [d,color] of [[0,ink],[3,brass],[7,cream],[9,pine]]){
  a.box(d+4,top+d,width-2*d-8,bottom-top-2*d,color);
  a.box(d,top+d+4,width-2*d,bottom-top-2*d-8,color);
 }
 return a;
}
const marker=sign(64,96,6,55,[32]);
marker.box(20,19,24,6,cream);marker.box(29,25,6,16,cream);
save('platform','theme1_railMarker',marker);
save('platform','theme1_railSign',sign(192,128,2,69,[18,174]));
save('platform','theme1_platform_number_blank',sign(64,96,16,76,[32]));

const track=tile(256,128);
track.band(0,128,0x655a5a);
let seed=7;
const random=n=>Math.floor(((seed=seed*16807%2147483647)/2147483647)*n);
for(let i=0;i<1500;i++){
 const x=random(249),y=random(123),w=random(5)+3;
 track.box(x,y+2,w,4,0x433c46);
 track.box(x,y,w,4,[0x81726b,0x594f50,0x938274,0x776864][random(4)]);
}
for(let x=6;x<256;x+=32){
 track.box(x,7,22,116,0x3b3240);track.box(x+2,8,16,110,0x906852);
 track.box(x+3,8,3,110,0xba8b64);track.box(x+12,8,3,110,0x785041);
 for(const y of [32,96]){
  track.box(x-1,y-14,23,29,ink);track.box(x+2,y-12,17,24,0x866c60);
  for(const d of [-11,7])track.box(x+7,y+d,6,5,0xd1b695);
 }
}
for(const y of [32,96]){
 track.band(y-7,16,ink);track.band(y-5,10,0x807e87);
 track.band(y-5,4,0xffead3);track.band(y-1,4,0xc4bcb4);
}
save('platform','theme1_railfield1',track);
buildConcourse({cut,save,tile,flip,rect});
buildActors();
buildLandscape({save,flip,tile});
buildGround({tile,save});
buildVerge({tile,save});
buildDepot({tile,save});
buildTurnouts({tile,save,track});
buildSigns({tile,save});
buildActivitySigns({tile,save});
buildStreets({tile,save});
buildFleet({cut,save,rect,flip,doors,green});
buildStations({manifest,cut,save,tile});
buildTown(save);
// Two hand-drawn fittings have no procedural generator. Keep their source
// PNGs and lazy loading groups when rebuilding the entire Refined manifest.
for(const key of ['atm','prayerRoom']){
 const png=readFileSync('art-source/refined/'+key+'.png');
 const w=png.readUInt32BE(16),h=png.readUInt32BE(20);
 const path='./assets/refined/'+key+'.png';
 writeFileSync('public/'+path,png);
 manifest['fitting_'+key]={[key]:{path,w,h}};
}
writeFileSync('src/refined-assets.json',JSON.stringify(manifest,null,2)+'\n');
