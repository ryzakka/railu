import {execFileSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {buildFittings} from './refined-fittings.mjs';
import {buildWeather} from './refined-weather.mjs';

const assets=JSON.parse(readFileSync('src/assets.json','utf8'));
const ink=0x262439,cream=0xffedce,brass=0xe5a449;
const rgb=(c,i)=>c>>(16-8*i)&255;
const styles=[
 // Roof enamel, paving, hall tile, contrasting aisle, trim
 [0x355174,0xc8bac0,0xd8c7b6,0xf7e5c7,0xd69859],
 [0x9e4636,0xdfb693,0xe8c594,0xffe6b1,0xf3bd59],
 [0x265761,0xb3b4b8,0xdacfc3,0xffefce,0xe6b762],
 [0x256d90,0xb4c7d3,0xc7d6dc,0xf2f9ed,0x92d4e2],
 [0x434983,0xabbada,0xc4c8e1,0xe2f5ff,0x52e5df],
];

export function buildStations({manifest,cut,save,tile,rect}){
 const source=(key)=>assets['theme1_'+key]?'theme1_'+key:key;
 function size(name){
  const png=readFileSync('public/'+assets[source(name)]);
  return [4*png.readUInt32BE(16),4*png.readUInt32BE(20)];
 }
 function put(name,art,group='fittings'){
  const [w,h]=size(name);
  if(w!==art.w||h!==art.h)throw Error(name+' expected '+[w,h]+' got '+[art.w,art.h]);
  save(group,source(name),art,true);
 }
 // Derive each architectural period from the same snapping points and window apertures.
 // The rail strip, moving clock hands and freestanding furniture are shared.
 const originals={...manifest.hall,...manifest.platform};
 for(const [key,{w,h,path}] of Object.entries(originals)){
  const name=key.slice(7);
  if(/^(railfield1|wallClock|wallLantern|platform_number_blank|railMarker|threshold)/.test(name)){
   const group=manifest.hall[key]?'hall':'platform';
   (manifest.shared??={})[key]=manifest[group][key];
   delete manifest[group][key];
   continue;
  }
  const data=execFileSync('convert',['public/'+path,'-depth','8','rgba:-'],{maxBuffer:w*h*4+1024});
  for(const [i,[enamel,stone,floor,aisle,trim]] of styles.entries()){
   const level=i+2,art=tile(w,h),p=art.pixels;
   data.copy(p);
   const platform=/^(south|islandFit)/.test(name);
   for(let j=0;j<p.length;j+=4){
    if(!p[j+3])continue;
    const [r,g,b]=[p[j],p[j+1],p[j+2]];
    const green=g>r+4&&g>b-16,slab=platform&&r>b+12&&g>b+4&&g-b<46;
    const gold=r>g+28&&g>b+35;
    const target=green?enamel:slab?stone:gold&&level>=5&&!platform?trim:0;
    if(!target)continue;
    const shade=(r+g+b)/3-(green?77:slab?184:142);
    for(let c=0;c<3;c++)p[j+c]=Math.max(0,Math.min(255,rgb(target,c)+shade));
   }
   if(['floor','floorA','floorB','altFloor','paving','floorPaving'].includes(name)){
    const base=name==='floorB'?aisle:name==='floorA'?floor-0x060606:name==='floor'?floor:stone;
    const gap=base-0x231e19;
    art.band(0,64,gap);
    const tw=level===2?32:64,th=level===2?16:level===5?32:64;
    for(let y=0;y<64;y+=th)for(let x=0;x<64;x+=tw){
     art.box(x+1,y+1,tw-1,th-1,cream);
     art.box(x+2,y+2,tw-2,th-2,base);
    }
    if(level===3||level===4)for(let t=0;t<8;t++){
     art.box(0,t,8-t,1,gap);art.box(56+t,63-t,8-t,1,gap);
    }
    if(level===6)for(let d=0;d<2;d++)art.box(4+d*50,4,4,2,cream);
    if(name==='floorB'){
     for(const x of [0,63])for(const y of [0,63])for(let t=0;t<11;t++){
      art.box(x?53+t:0,y?63-t:t,11-t,1,enamel);
     }
     if(level===3||level===6)for(let t=-5;t<=5;t++)art.box(27+Math.abs(t),32+t,11-2*Math.abs(t),1,trim);
    }
   }
   if(platform){
    art.band(162,4,trim);art.band(177,4,enamel);
    if(level>=5)for(const u of [12,40])art.box(u,172,17,3,trim);
   }
   if(name.startsWith('canopy')){
    for(const u of [15,47]){
     if(level>=4){
      art.box(u,13,13,39,ink);art.box(u+2,15,9,35,level===6?0x80c9e7:0x5a96b5);
      art.box(u+2,15,9,5,0xc5f4fc);art.box(u+2,31,9,3,enamel);
     }else art.box(u+4,10,3,43,trim);
    }
   }
   save('level'+level,'theme'+level+'_'+name,art,name==='roofClock');
  }
 }
 const services=[
  ['restaurant',0,6,334,0xa82f30],['bakery',1,6,334,0xe79c32],['flower',2,6,334,0xd96782],
  ['news',0,350,672,0x186059],['souvenir',1,342,672,0x844a90],['clinic',2,350,672],
  ['securityPost',0,685,1019],['dispatchDesk',1,680,1019],['workshopDesk',2,681,1019],
 ];
 for(const [kind,col,y,end,accent] of services){
  const [w,h]=size(kind);
  const art=cut('496x'+(end-y)+'+'+(col*512+8)+'+'+y,w,h,'stalls');
  const group='service_'+kind;
  put(kind,art,group);
  if(!accent)continue;
  const x=Math.round(w*.115),top=kind==='bakery'?61:51;
  const shutter=(a,x,y,width,height)=>{
   rect(a,x,y,width,height,ink);
   for(let j=y+3;j<y+height-3;j+=6){
    rect(a,x+2,j,width-4,5,0x52506a);rect(a,x+2,j,width-4,2,0x918b90);
   }
   rect(a,x+3,y+height-3,width-6,3,brass);
   rect(a,x+Math.floor(width/2)-5,y+height-6,10,6,ink);
  };
  for(const closed of [false,true]){
   const suffix=closed?'_closed':'';
   if(closed){
    shutter(art,x,top,w-2*x,96-top);
    put(kind+suffix,art,group);
   }
   for(const side of ['left','middle','right']){
    const a=tile(64,128);
    a.band(20,105,ink);a.band(24,97,accent);a.band(39,57,ink);
    for(let row=0;row<53;row++){
     const start=((49+row)*w+Math.floor(w/2)-32)*4;
     art.pixels.copy(a.pixels,(row+43)*256,start,start+256);
    }
    if(closed)shutter(a,0,43,64,53);
    for(const p of [23,95,116]){a.band(p,5,brass);a.band(p,2,cream);}
    for(let u=0;u<64;u+=16)a.box(u,29,16,13,u%32?cream:accent);
    if(side!=='middle'){
     const u=side==='left'?0:56;
     a.box(u,20,8,106,ink);a.box(u+2,21,4,101,brass);
    }
    put('module_'+kind+'_'+side+suffix,a,group);
   }
  }
 }
 buildFittings({put,size,tile,cut});
 buildWeather({save,tile});
 for(const [i,key] of ['station','operations','services','passengers'].entries()){
  execFileSync('convert',['art-source/refined/scenes.png','-crop','756x500+'+(i%2*768+6)+'+'+(Math.floor(i/2)*512+6),'+repage','-strip','-quality','89','public/assets/refined/'+key+'.webp']);
 }
}
