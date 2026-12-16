import {readFileSync} from 'node:fs';
// A family shares its roof, couplers and exact door anchors. The window spacing,
// service fittings and silhouette distinguish vehicles even at normal zoom.
export function buildFleet({cut,save,rect,flip,doors,green}){
 const ink=0x201e31,cream=0xffe9ce,gold=0xf5b448,forest=0x064431;
 const copy=a=>({...a,pixels:Buffer.from(a.pixels)});
 const paints=['green_gold','blue_cream','red_cream'];
 const classic=JSON.parse(readFileSync('src/assets.json','utf8'));
 function repaint(art,paint){
  if(paint==='green_gold')return art;
  const out=copy(art),p=out.pixels;
  for(let i=0;i<p.length;i+=4){
   const r=p[i],g=p[i+1],b=p[i+2];
   if(g-r<13||g<=b||g<24)continue;
   const rgb=paint==='blue_cream'?[r*.8,g*.79,g*1.68]:[g*1.96,r*.75,g*.5];
   rgb.forEach((v,j)=>p[i+j]=Math.min(255,Math.round(v)));
  }
  return out;
 }
 const store=(kind,key,art)=>{
  if(!classic[key])throw Error(key);
  save('fleet_'+kind,key,art,true);
 };
 function step(a,x,y,w,h,c,r=4){
  rect(a,x+r,y,w-2*r,h,c);rect(a,x,y+r,w,h-2*r,c);
  rect(a,x+2,y+2,w-4,h-4,c);
 }
 function glass(a,x,y,w,h,lit=false){
  step(a,x,y,w,h,ink);
  rect(a,x+4,y+4,w-8,h-8,lit?0xd78847:0x334475);
  rect(a,x+5,y+5,w-10,h-13,lit?0xffcd78:0x455fa4);
  rect(a,x+6,y+5,w-12,4,lit?cream:0x748ed7);
  rect(a,x+7,y+5,Math.floor(w*.4),3,lit?0xfff7d5:0xa9cafa);
  rect(a,x+5,y+h-7,w-10,2,lit?0xffddb0:0x8aa4df);
 }
 function entry(a,x,y,w,h,open){
  step(a,x,y,w,h,ink);
  rect(a,x+3,y+3,w-6,h-6,open?0x373447:cream);
  if(open){
   rect(a,x+7,y+7,w-14,h-15,ink);
   for(const u of [x+4,x+w-7])rect(a,u,y+7,3,h-16,gold);
   rect(a,x+7,y+4,w-14,3,cream);
   for(const v of [y+h-12,y+h-6])rect(a,x+3,v,w-6,3,0xa39789);
  }else{
   glass(a,x+7,y+8,w-14,Math.floor(h*.48));
   rect(a,x+4,y+h-7,w-8,4,0xab937e);
  }
 }
 const engines={
  steam_heritage:['549x262+38+139'],diesel_shunter:['545x259+650+142'],
  electric:['575x293+16+483'],diesel_hood:['604x226+634+547'],
  highspeed_cab:['583x206+14+928',76,52,66,80],
  commuter_cab:['584x230+644+907',375,50,95,78],
  airport_cab:['583x206+14+928',76,52,66,80],
  intercity_cab:['584x230+644+907',375,50,95,78],
  metro_cab:['584x230+644+907',375,50,95,78],
 };
 for(const [kind,[box,x,y,w,h]] of Object.entries(engines)){
  const width=x?768:512;
  const a=cut(box,width,176,'engines');
  if(kind==='airport_cab'){
   rect(a,154,56,313,53,forest);
   for(let i=0;i<4;i++)glass(a,159+73*i,59,66,44);
   rect(a,150,116,367,5,gold);
   for(let i=0;i<3;i++)rect(a,225+i*74,9,55,11,0x747582);
  }else if(kind==='intercity_cab'){
   rect(a,55,50,318,78,forest);
   step(a,65,55,301,51,cream);
   for(let i=0;i<4;i++)glass(a,69+i*74,59,68,42);
   rect(a,60,112,307,4,gold);
   for(let i=0;i<4;i++)rect(a,490,112+i*4,98,2,cream);
  }else if(kind==='metro_cab'){
   rect(a,50,51,321,76,forest);
   for(let i=0;i<3;i++)glass(a,57+i*67,62,60,38);
   rect(a,50,105,212,5,gold);
   step(a,482,58,112,56,ink);glass(a,488,63,100,46);
  }
  const states=classic['loco_'+kind+'_green_gold_right']?['']:['_closed','_open'];
  for(const suffix of states){
   const body=copy(a);
   if(x){
    const open=suffix==='_open';
    if(w>70){
     for(const offset of kind==='metro_cab'?[265,x]:[x]){
      for(let j=0;j<2;j++)entry(body,offset+j*47,y,47,h,open);
     }
    }else entry(body,x,y,w,h,open);
   }
   for(const paint of paints){
    const right=repaint(body,paint),prefix='loco_'+kind+'_'+paint+'_';
    store(kind,prefix+'right'+suffix,right);store(kind,prefix+'left'+suffix,flip(right));
   }
  }
 }

 const windows={
  business:7,executive:6,dining:5,commuter:9,highspeed_middle:10,sleeper:6,
  baggage:2,airport_express:7,double_deck:8,heritage_wood:9,metro_middle:8,
  tram_middle:7,panorama_observation:4,dome_lounge:5,postal_express:3,
 };
 for(const [kind,n] of Object.entries(windows)){
  const body=copy(green);
  const wood=kind==='heritage_wood',double=kind==='double_deck';
  const postal=kind==='postal_express',cargo=kind==='baggage'||postal;
  const transit=['commuter','metro_middle','tram_middle'].includes(kind);
  const express=kind==='highspeed_middle',panorama=kind==='panorama_observation';
  const top=double?46:panorama?62:79;
  rect(body,81,top,606,153-top,forest);
  rect(body,81,top+1,606,3,gold);
  rect(body,81,146,606,3,cream);
  if(wood){
   for(let x=82;x<680;x+=12){
    rect(body,x,84,12,62,0x965132);rect(body,x,84,2,62,0x532c28);
    rect(body,x+3,86,2,59,0xd58042);
   }
  }
  if(kind==='dome_lounge'){
   step(body,213,0,342,66,ink,12);step(body,217,4,334,56,cream,10);
   for(let x=225;x<540;x+=53)glass(body,x,9,52,44);
  }
  if(kind==='airport_express'){
   for(let x=83;x<680;x+=50)rect(body,x,135,34,6,gold);
   rect(body,81,59,606,16,cream);rect(body,81,63,606,7,forest);
  }
  const start=96,end=cargo?317:672,y=express?89:top+6;
  const pitch=Math.floor((end-start)/n),height=double?41:panorama?71:express?36:47;
  if(!wood)step(body,start-6,y-2,end-start+10,height+4,express||transit?ink:cream);
  for(let i=0;i<n;i++){
   const x=start+pitch*i;
   glass(body,x,y,pitch-4,height,kind==='dining'||kind==='sleeper'&&i%2===0);
   if(double)glass(body,x,99,pitch-4,40);
   if(kind==='sleeper'){
    rect(body,x+5,y+5,12,37,0xad5346);rect(body,x+pitch-20,y+5,11,37,0xad5346);
    rect(body,x+7,y+24,pitch-18,3,ink);
   }
   if(kind==='dining'){
    rect(body,x+10,121,pitch-25,7,cream);
    rect(body,x+43,108,18,13,0xa84232);rect(body,x+40,107,24,4,cream);
   }
   if(kind==='executive'||wood)rect(body,x+7,93,pitch-19,2,gold);
  }
  if(kind==='executive'){
   step(body,280,136,208,8,gold);
   for(let x=340;x<444;x+=24)rect(body,x,138,10,4,ink);
  }
  if(kind==='business')rect(body,83,141,602,3,gold);
  if(express)rect(body,88,130,592,7,cream);
  if(kind==='tram_middle'){
   rect(body,85,37,598,28,0x8e5139);rect(body,85,41,598,6,gold);
   for(let u=90;u<670;u+=30)rect(body,u,50,22,9,ink);
  }
  for(const frame of [0,1,2,3,4]){
   const suffix=['closed','door1','door2','door3','open'][frame];
   if(!classic[kind+'_green_gold_'+suffix])continue;
   const a=frame?doors(body,frame):copy(body);
   if(transit){
    const positions=kind==='commuter'?[332]:kind==='metro_middle'?[158,504]:[254,433];
    for(const x of positions)for(let j=0;j<2;j++)entry(a,x+j*51,74,51,83,frame>0);
   }
   if(cargo){
    step(a,348,75,294,81,ink);
    if(frame){
     for(let x=362;x<610;x+=64){
      rect(a,x,110,58,42,0xb77242);rect(a,x+23,110,10,42,cream);
      rect(a,x,110,58,5,gold);
     }
    }else for(let v=80;v<146;v+=9){
     rect(a,354,v,282,8,postal?0xc44938:0x8d858c);rect(a,354,v,282,2,cream);
    }
    if(postal){
     rect(a,182,55,77,46,ink);rect(a,185,58,71,40,cream);
     for(let j=0;j<33;j++){
      rect(a,187+j,60+Math.floor(j*.7),3,3,0x9f342c);
      rect(a,251-j,60+Math.floor(j*.7),3,3,0x9f342c);
     }
    }
   }
   for(const paint of paints)store(kind,kind+'_'+paint+'_'+suffix,repaint(a,paint));
  }
 }
 for(const [kind,y,height] of [['freight',14,266],['box_van',284,274],['container_flat',562,240],['open_hopper',802,238],['tank_wagon',1041,265]]){
  const a=cut('1142x'+height+'+28+'+y,768,176,'freight');
  for(const paint of paints){
   const painted=repaint(a,paint);
   for(const suffix of kind==='freight'?['']:['_open','_closed'])store(kind,kind+'_'+paint+suffix,painted);
  }
 }
}
