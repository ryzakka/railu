// Draw articulated 2x sprites into the same frame rectangles as the Classic
// atlases. The simulation owns the poses and timing, including reduced motion.
import {activityPoses,gestureFrames,gestureRows} from '../src/refined-poses.ts';
import {execFileSync} from 'node:child_process';
import {mkdirSync,readFileSync} from 'node:fs';

const staff={
 ticket:[0x276862,'visor'],cashier:[0xc45249,'apron'],cook:[0xffffff,'chef'],
 porter:[0xbb683c,'cap'],cleaner:[0x2793a3,'apron'],security:[0x3c5275,'visor'],
 dispatcher:[0xb6433e,'visor'],platform:[0x24538a,'vest'],information:[0x9166aa,'tie'],
 driver:[0x314265,'cap'],workshop:[0x51637a,'helmet'],firstAid:[0xf1f1de,'medic'],
 gardener:[0x5c883f,'straw'],station_master:[0x20504b,'visor'],cafe_worker:[0x7e483b,'apron'],
 conductor:[0x27366a,'visor'],luggage_officer:[0x7a436a,'cap'],electrician:[0x336da0,'helmet'],
 train_inspector:[0xd77726,'vest'],customer_service:[0x398591,'tie'],
};
const jackets=[0xde6755,0x388e87,0x4b70a7,0xe6a746,0xba637b,0x4a9974,0x885d9f,0x387895];
const skins=[0xf7bb86,0xc47d51,0xffce9d,0xe39a65,0xb9704c];
const hairs=[0x382838,0x704133,0x283044,0x432c27,0x8e5138];
const ink=0x251f33,white=0xfff0d4,brass=0xf6bc46;
const shade=(c,t)=>[16,8,0].reduce((v,s)=>v|(Math.max(0,Math.min(255,((c>>s)&255)+t))<<s),0);
function sprite(group,index,key,width){
 const [,pose,dir,f]=key.match(/_([a-z]+)_(north|east|west|south)_(\d+)$/);
 const side=dir==='west'||dir==='east',back=dir==='north',front=dir==='south';
 const walking=['walk','carry','trolley'].includes(pose),sitting=pose==='sit'||pose==='meal'||pose==='break';
 const duty=pose==='duty',activity=activityPoses.includes(pose)||pose==='break',raised=(activity||duty)&&f==='2';
 const stride=walking?[0,1,0,-1][+f]:0,cart=pose==='trolley',carry=pose==='carry';
 const name=group.replace(/^(p|employee|stafflook)_/,'');
 const worker=!group.startsWith('p_'),child=/child/.test(name),elder=/elder/.test(name);
 const long=/woman|girl|curly|cashier|information|customer_service|firstAid/.test(name);
 const skin=skins[index%skins.length],hair=elder?0xc9c4be:hairs[(index*3)%5];
 const [jacket,hat]=worker?staff[name]:[jackets[(index*3+Math.floor(index/8))%8],
  /student/.test(name)?'tie':/tourist|runner|_cap/.test(name)?'cap':
  /office|executive/.test(name)?'tie':/artist|winter/.test(name)?'beret':''];
 const pixels=Buffer.alloc(width*48*4);
 const cx=width/2+(cart?(side?-10:-5):0);
 const still=['idle','sit','queue'].includes(pose);
 const blink=still&&f==='1',gesture=still&&f==='2';
 const y0=(child?7:0)+(sitting?3:0)+(stride!==0||gesture||raised?1:0);
 function box(x,y,w,h,c,r=0){
  for(let v=0;v<h;v++)for(let u=0;u<w;u++){
   if(Math.min(u,w-1-u)+Math.min(v,h-1-v)<r)continue;
   const px=cx+x+u,py=y+v;
   if(px<0||px>=width||py<0||py>=48)continue;
   pixels.writeUInt32BE((c*256+255)>>>0,(py*width+(dir==='west'?width-1-px:px))*4);
  }
 }
 function panel(x,y,w,h,c,r=1){
  box(x,y,w,h,ink,r);box(x+1,y+1,w-2,h-2,shade(c,-28),Math.max(0,r-1));
  box(x+1,y+1,w-3,h-4,c,Math.max(0,r-1));
  if(w>6)box(x+2,y+1,w-5,1,shade(c,33));
 }
 function bag(x,y,c){
  box(x+3,y-3,6,4,ink,1);panel(x,y,12,12,c,2);
  box(x+3,y+2,2,8,brass);box(x+8,y+2,1,8,ink);
 }
 function trolley(){
  const x=side?12:9;
  box(x,30,2,13,ink);box(x-2,29,5,2,brass);
  panel(x-1,40,20,4,0x729797);box(x+2,43,4,4,ink,1);box(x+13,43,4,4,ink,1);
  bag(x+4,28,worker?0xb97037:0x368f88);
  if(worker)panel(x+6,21,10,8,0xe7ac62);
 }
 if(cart&&back)trolley();
 // Feet are anchored at the frame bottom. The far foot passes behind the near leg.
 for(const sign of [-1,1]){
  const x=side?sign*stride*4-3:sign*3-3;
  const y=sitting?38:41+(side?(stride*sign<0?-2:0):Math.min(0,sign*stride*3));
  const leg=child?34:29;
  box(x,leg,7,y-leg+3,ink,1);box(x+1,leg,5,y-leg+2,sign===1?0x455175:0x353853);
  panel(x-1+(sitting&&side?4:0),y,side?9:7,6,0x473441,1);
  box(x+1+(sitting&&side?4:0),y+4,5,1,0xc59c71);
 }
 const shoulder=15+y0,coatH=child?12:17;
 if(long)panel(-7,y0+6,14,15,hair,3);
 panel(side?-6:-7,shoulder,side?12:14,coatH,jacket,2);
 box(-3,shoulder-3,6,5,shade(skin,-24),1);
 box(-5,shoulder+coatH-3,10,2,shade(jacket,-37));
 if(front){
  box(-2,shoulder+2,4,coatH-4,shade(jacket,-34));
  box(-5,shoulder+1,10,3,white,1);
  if(hat==='tie')box(-1,shoulder+3,3,8,0xa22e3d);
  if(worker)box(3,shoulder+5,4,3,brass);
 }
 if(hat==='apron'&&!back)panel(-6,shoulder+5,13,11,0x63403c);
 if(hat==='vest')for(const v of [5,10])box(-7,shoulder+v,14,2,0xfde961);
 if(/winter/.test(name))box(-9,shoulder,18,4,0xcf3839);
 if(/photographer/.test(name)&&front){panel(-5,shoulder+5,11,8,0x323343);box(-2,shoulder+7,5,4,0x819ba3,1);}
 if(/backpacker|student|university|traveler/.test(name)&&!front)panel(side?-12:-7,shoulder+1,side?8:14,13,0xbc623a,2);
 const reach=activity||duty?4:gesture?5:pose==='work'?4+Number(f)*3:pose==='queue'?3:cart||carry?6:0;
 for(const sign of side?[1]:[-1,1]){
  const x=side?-3+reach-stride*3:sign*(reach?6:7)-3;
  const y=shoulder+2-(raised?7:gesture?4:pose==='work'?Number(f)*3:0);
  const len=child?9:12;
  panel(x,y,6,len,shade(jacket,sign===1?0:-16),2);
  panel(x+1,y+len-2,5,5,skin,1);
 }
 if(gesture&&!back){
  const x=side?4:-6,y=shoulder+5;
  if(sitting&&!worker){
   // Open pocket guide, two pages and a binding.
   panel(x-2,y,16,10,0x397f82);box(x,y+1,12,6,white);box(x+5,y+1,2,7,0x997754);
  }else if(worker){
   panel(x,y-2,11,13,0x754230);box(x+2,y,7,7,white);box(x+3,y+1,5,1,ink);
  }else{
   panel(x,y,11,8,white);box(x+3,y+2,6,2,0x337472);
  }
 }
 if(pose==='work'&&!back){
  const u=side?6:-5,v=shoulder+8-Number(f)*3;
  if(name==='cleaner'||name==='gardener'){
   box(u+1,v-8,2,25,0x704030);
   panel(u-4,40,13,7,name==='cleaner'?brass:0x688595);
  }else if(name==='ticket'||name==='cashier'||name==='information'){
   panel(u,v,10,7,white);box(u+2,v+1,6,2,0x337472);
  }else if(name==='cook'||name==='cafe_worker'){
   panel(u-3,v,12,10,white);box(u-2,v+2,10,2,0x90492a);
  }
 }
 if(carry)bag(side?3:4,32,worker?0xba703b:0x9e4d3a);
 if(cart&&!back)trolley();
 // Hair silhouette, face, collar, and role-specific uniform pieces.
 // Compact anatomical silhouette at 2x. Preserve the anchor at the shoe.
 // More crown and less visible face from above. Keep the eyes and hands
 // at their original heights so gestures still meet the face.
 const head=y0+3;
 panel(-7,head-2,14,14,hair,4);
 box(-5,head,9,4,shade(hair,14),1);
 box(-3,head-1,6,1,shade(hair,36));
 if(back)box(-4,head+9,8,2,shade(hair,-14),1);
 if(!back){
  const x=side?-1:-5,w=side?8:10;
  box(x,head+5,w,8,shade(skin,-34),2);
  box(x,head+5,w-1,7,skin,2);
  box(x+1,head+6,w-3,1,shade(skin,17));
  for(const eye of side?[4]:[-3,2]){
   box(eye,head+7,2,blink?1:2,ink);
   if(elder||/executive/.test(name)){
    box(eye-1,head+6,4,1,ink);box(eye-1,head+9,4,1,ink);
    box(eye-1,head+7,1,2,ink);
   }
  }
  box(side?4:-1,head+11,2,1,0x914930);
  if(side)box(-3,head+7,3,3,skin,1);
  for(let i=0;i<3;i++)box(-5+i*3,head+3,4,2+(index+i)%3,hair,1);
 }
 box(-4,head+1,6,2,shade(hair,32),1);
 if(long)box(-6,head+4,2,10,hair);
 if(/headphone/.test(name)){box(-5,head,10,2,brass);panel(-7,head+5,5,6,0xcb514d);}
 if(/hoodie/.test(name)){box(-6,head,12,3,jacket,1);box(-6,head+2,2,9,jacket);}
 if(hat==='chef'){
  for(const x of [-7,-3,1])panel(x,y0,6,7,white,2);
  box(-5,y0+4,10,4,white);box(-5,y0+7,10,1,0xbc4538);
 }else if(['visor','cap','helmet','straw','medic','beret'].includes(hat)){
  const c=hat==='helmet'||hat==='straw'?brass:hat==='medic'?white:hat==='beret'?0xb63d49:jacket;
  panel(-8,y0,16,9,c,3);
  box(-5,y0+2,10,3,shade(c,19),1);
  box(-4,y0+1,6,1,shade(c,46));
  if(hat!=='beret'&&!back)box(side?-4:-7,y0+7,15,2,ink,1);
  if(hat==='visor'){box(-6,y0+5,12,1,brass);if(front)box(-1,y0+2,3,3,brass);}
  if(hat==='medic'){box(-2,y0+4,5,1,0xca3436);box(0,y0+2,1,5,0xca3436);}
 }
 // Props and the near hand are in front of the torso. The far hand
 // stays behind the back when the passenger faces the counter.
 if(activity){
  const u=back?6:side?5:-5,v=shoulder+(raised?1:7);
  if(pose==='wave'){
   const dx=raised?9:11;
   panel(6,shoulder,7,6,jacket);box(dx,shoulder-7,3,10,skin);
   panel(dx-1,shoulder-10,5,6,skin);
  }else if(pose==='paper'){
   panel(-10,v,21,13,white);
   box(0,v+1,1,11,0x997a53);box(-8,v+2,7,2,0x963833);
   for(let j=0;j<3;j++)for(const x of [-8,2])box(x,v+5+j*2,7,1,0x6c6564);
  }else if(pose==='clock'){
   panel(u-1,v+1,11,5,jacket);panel(u+4,v,5,6,brass);box(u+5,v+1,3,3,white);
  }else if(pose==='meal'||pose==='break'){
   panel(u,v,10,9,0xad5735);box(u,v,10,3,white);box(u+2,v+4,6,2,brass);
   box(u+6,v-4,2,5,0xdc5d41);
  }else if(pose==='purchase'){
   box(u+2,v+2,7,7,ink,1);box(u+3,v+4,5,5,brass);
   panel(u-1,v+7,11,11,0xefaa41);box(u+2,v+10,5,4,0xba5537);
  }else if(pose==='luggage'){
   bag(back?4:side?3:-6,raised?27:34,index%2?0x3d8f93:0xb95843);
  }else if(pose==='photo'){
   const y=v-4;
   panel(u-2,y,12,9,0x485374);panel(u+1,y+1,7,7,0x84c7ea);
   box(u+3,y+3,3,3,ink);box(u-1,y-1,4,2,white);
  }else{
   panel(u+1,v,8,12,0x273145);box(u+2,v+2,6,7,raised?0xb6f5fa:0x5093b7);
   box(u+3,v+4,4,1,0x337973);
  }
  const h=pose==='purchase'?4:pose==='photo'?1:pose==='luggage'?6:5;
  if(pose!=='wave'){box(u-2,v+h,5,5,ink,1);box(u-1,v+h+1,3,3,skin);}
 }
 if(duty){
  const x=back?5:side?4:-6,y=shoulder+(raised?-1:6);
  switch(name){
   case 'cleaner':{
    const dx=raised?3:-3;
    for(let i=0;i<24;i++)box(x+4+Math.round(i*dx/17),19+i,3,1,0x79432b);
    panel(x-2+dx,39,12,5,0x559c9c);
    for(let i=0;i<5;i++)box(x+dx-1+2*i,43,1,4,white);
    break;
   }
   case 'gardener':
    panel(x-2,y,11,10,0x3d9896);box(x+4,y-3,5,4,ink);
    box(x+8,y+2,3,3,brass);box(x+9,y+6,2,3,0x7bdfff);
    if(raised)box(x+9,y+13,2,3,0xd4ffff);
    break;
   case 'security':case 'platform':case 'conductor':case 'dispatcher':case 'station_master':case 'driver':
    // Handset with antenna, speaker and a small amber light.
    box(x+6,y-6,2,7,ink);panel(x,y,9,13,0x414463);
    box(x+2,y+2,5,3,0x8adddd);box(x+2,y+7,5,1,ink);
    box(x+2,y+9,5,1,ink);box(x+6,y-1,2,2,brass);
    break;
   case 'workshop':case 'train_inspector':case 'electrician':
    panel(x+2,y-3,5,16,0x9aaeb8);panel(x,y-7,10,9,0xccdde0);
    box(x+3,y-7,4,5,ink);box(x+3,y+6,3,5,0xe25937);
    break;
   case 'firstAid':
    panel(x+1,y,8,5,0x856146);panel(x-2,y+3,13,10,white);
    box(x+1,y+7,7,2,0xdc4640);box(x+3,y+5,3,6,0xdc4640);
    break;
   case 'cook':case 'cafe_worker':
    panel(x-2,y+7,13,4,0x875642);panel(x,y,9,8,white);
    box(x+2,y+1,5,2,0x75301c);box(x+8,y+2,3,4,brass);
    box(x+3,y-4,2,3,white);box(x+5,y-6,2,2,white);
    break;
   case 'cashier':case 'porter':case 'luggage_officer':
    panel(x-2,y,13,12,0xb06a3d);box(x-1,y+1,11,3,0xf5bb66);
    box(x+3,y+1,3,10,brass);box(x+6,y+6,3,3,white);
    break;
   default:
    panel(x-1,y,12,10,white);box(x+1,y+2,8,2,0x367576);
    box(x+1,y+6,4,1,ink);box(x+7,y+5,2,3,0xd04b2f);
  }
  box(x-2,y+5,5,5,ink,1);box(x-1,y+6,3,3,skin);
 }
 return pixels;
}

export function buildActors(){
 const root='public/assets/refined/actors';
 mkdirSync(root,{recursive:true});
 const groups=new Set(Object.values(JSON.parse(readFileSync('src/actor-atlases.json'))));
 const png=(key,w,h,pixels)=>execFileSync('convert',['-size',w+'x'+h,'-depth','8','rgba:-','-strip',root+'/'+key+'.png'],{input:pixels});
 for(const [index,group] of [...groups].entries()){
  const {frames,meta}=JSON.parse(readFileSync('public/assets/Rail_U_RC9_3/actors/'+group+'.json'));
  const width=meta.size.w*2,top=meta.size.h*2,height=top+gestureRows(group).length*52;
  for(const {name,x,y,w,h} of gestureFrames(group,top)){
   if(x+w>width||y+h>height)throw Error('Gesture outside atlas '+name);
   frames[name]={frame:{x:x/2,y:y/2,w:w/2,h:h/2}};
  }
  const pixels=Buffer.alloc(width*height*4);
  for(const [key,{frame}] of Object.entries(frames)){
   const w=frame.w*2,h=frame.h*2;
   const art=sprite(group,index,key,w);
   if(key.endsWith('_idle_south_0'))png(group+'_avatar',w,h,art);
   for(let y=0;y<h;y++)art.copy(pixels,((frame.y*2+y)*width+frame.x*2)*4,y*w*4,(y+1)*w*4);
  }
  png(group,width,height,pixels);
 }
}
