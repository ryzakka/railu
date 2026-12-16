// Preserve the original transparent bounds and bottom anchor for each plant.
export function buildLandscape({cut,save,flip,tile}){
 function crop(box,w,h,width=w,height=h){
  const src=cut(box,width,height,'gardens'),art=tile(w,h);
  for(let y=0;y<height;y++)src.pixels.copy(art.pixels,((h-height+y)*w+Math.floor((w-width)/2))*4,y*width*4,(y+1)*width*4);
  return art;
 }
 const put=(key,art)=>save('landscape',key,art,true);
 put('tree0',crop('401x319+17+71',160,216,160,160));
 put('tree1',crop('430x313+441+72',160,216,160,155));
 put('tree2',crop('138x381+990+24',160,216,92,216));
 for(const [i,box] of ['359x198+20+967','359x210+433+955','400x223+836+943'].entries()){
  put('road_car_'+i,crop(box,136,68));
 }
 const plants={
  small:crop('321x204+49+577',64,64,64,44),
  medium:crop('349x311+461+492',64,96,64,69),
  large:crop('169x363+960+456',96,128,68,128),
 };
 const trim=[0xe4a44e,0x91b8a1,0xd78346,0xc9cfd5,0x93c5ff,0x7adeda];
 for(let level=1;level<=6;level++){
  const prefix='theme'+level+'_',accent=trim[level-1];
  for(const [size,plant] of Object.entries(plants)){
   const a=tile(plant.w,plant.h);
   plant.pixels.copy(a.pixels);
   if(level>1){
    for(let i=0;i<a.pixels.length;i+=4){
     const p=a.pixels;
     if(p[i]>145&&p[i]>p[i+1]*1.3&&p[i+2]<120){
      p[i]=(p[i]+(accent>>16))/2;p[i+1]=(p[i+1]+((accent>>8)&255))/2;p[i+2]=(p[i+2]+(accent&255))/2;
     }
    }
   }
   put(prefix+'garden_'+size,a);
  }
  for(const lit of [false,true]){
   const a=tile(48,128),ink=0x202539,metal=level<4?0x275149:0x526578;
   a.box(18,19,12,104,ink);a.box(21,24,6,98,metal);a.box(21,44,2,64,accent);
   for(const [x,y,w,h] of [[7,116,34,12],[12,106,24,12],[12,44,24,9],[19,0,10,12]]){
    a.box(x,y,w,h,ink);a.box(x+2,y+2,w-4,h-4,metal);a.box(x+2,y+2,w-4,2,accent);
   }
   const top=level<=3?16:8;
   a.box(6,top,36,46-top,ink);a.box(10,top+3,28,40-top,lit?0xffc051:0xa6bdc0);
   a.box(13,top+5,22,36-top,lit?0xfff7cd:0xdce3d4);
   if(level<=3){
    a.box(22,top,4,29,metal);
    for(let i=0;i<6;i++)a.box(19-3*i,6+i*2,10+6*i,2,metal);
   }
   a.box(2,top,44,5,ink);a.box(4,top,40,2,accent);
   put(prefix+'streetLamp'+(lit?'On':'Off'),a);
  }
 }
 for(const [frame,lift] of [-1,0,1,0].entries()){
  const a=tile(64,48);
  a.box(4,19,23,9,0x394058);a.box(14,16,30,15,0x454765);
  a.box(19,16,26,11,0xc5c7d3);a.box(38,10,14,15,0x3e465e);
  a.box(40,11,11,10,0x76849c);a.box(46,13,3,3,0x212331);a.box(52,17,8,4,0xd3883d);
  for(let i=0;i<8;i++){
   const y=19+lift*(i*2)-(frame===3?3:0);
   a.box(26-2*i,y,14,8,0x3a415a);a.box(28-2*i,y+1,10,5,i<5?0xf0e9df:0x7e8395);
  }
  put('fx_pigeon_right_0'+frame,a);put('fx_pigeon_left_0'+frame,flip(a));
 }
}
