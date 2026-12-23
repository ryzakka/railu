import {roadVehicle,junctionVehicle} from './refined-services.mjs';
import {roadsidePlant} from './refined-streets.mjs';
// Preserve the original transparent bounds and bottom anchor for each plant.
export function buildLandscape({save,flip,tile}){
 const put=(key,art)=>save('landscape',key,art,true);
 for(let i=0;i<3;i++)put('tree'+i,roadsidePlant(tile,160,216,i));
 for(let i=0;i<3;i++)put('road_car_'+i,roadVehicle(i));
 for(let i=0;i<3;i++)put('road_roof_'+i,junctionVehicle(tile,i));
 const plants={
  small:roadsidePlant(tile,64,64,3),
  medium:roadsidePlant(tile,64,96,4),
  large:roadsidePlant(tile,96,128,5),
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
