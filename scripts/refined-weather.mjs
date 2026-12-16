// Periodic noise and wrapped strokes keep the rain and fog tiles seamless.
export function buildWeather({save,tile}){
 function sequence(id,n,w,h,paint){
  for(let i=0;i<n;i++){
   const a=id==='puddle'?tile(64+i*32,i===0?32:48):tile(w,h);
   function pixel(x,y,color,alpha){
    const offset=((Math.round(y)+a.h)%a.h*a.w+(Math.round(x)+a.w)%a.w)*4;
    a.pixels.writeUInt32BE(color*256+Math.round(alpha),offset);
   }
   paint(pixel,i*2*Math.PI/n,i,a.w/2,a.h/2);
   const key=id==='puddle'?i+1:i.toString().padStart(2,'0');
   save(id.startsWith('leaf')?'weather_leaves':id==='fog_low'?'weather_fog':'weather_rain','fx_'+id+'_'+key,a);
  }
 }
 sequence('rain_light',16,256,256,(px,t,i)=>{
  for(let j=0;j<33;j++){
   const x=(j*157+j*j*13)%256+2*Math.sin(t+j),y=(j*31+j*j*11)%256+i*16;
   const length=12+j%5*6;
   for(let u=0;u<length;u++)for(let v=0;v<2;v++)px(x-u/4+v,y+u,0xd7f2ff,24+u/length*(88+32*Math.sin(t+j)));
  }
 });
 sequence('fog_low',8,512,256,(px,t)=>{
  for(let v=0;v<256;v++)for(let u=0;u<512;u++){
   const x=u*Math.PI/256,y=v*Math.PI/128;
   const a=Math.cos(x+Math.cos(y*2+t))*.5+Math.sin(y+x*2+Math.sin(t))*.3+Math.cos(y*4-x*3+t)*.2;
   px(u,v,0xd5e5f0,68+49*a);
  }
 });
 sequence('puddle',3,64,32,(px,t,i,cx,cy)=>{
  for(let y=3-cy;y<cy-2;y++)for(let x=3-cx;x<cx-2;x++){
   const d=(x/(cx-5))**2+(y/(cy-6))**2+Math.sin(x*.27+t)*.16;
   if(d<1)px(x+cx,y+cy,d>.83?0xc0eeee:0x5683a0,155);
  }
  for(let x=11;x<34;x++)px(x+cx-30,cy-3+i,0xffffff,190);
 });
 sequence('rain_splash',6,96,64,(px,t,i)=>{
  for(let k=0;k<80;k++){
   const angle=k*Math.PI/40;
   for(let v=0;v<2;v++)px(48+(6+6*i)*Math.cos(angle),45+v+(2+2*i)*Math.sin(angle),0xe0fcff,240-i*37);
  }
  for(const s of [-1,1])for(let j=0;j<5;j++)for(let v=0;v<3;v++)
   px(48+s*(8+i*4)+v,40+j-26*Math.sin(t/2),0xbcefff,247-i*40);
 });
 for(const color of ['green','amber'])sequence('leaf_'+color,8,128,128,(px,t)=>{
  for(let y=-14;y<=14;y++)for(let x=-22;x<=22;x++){
   if(x*x/460+y*y/165+Math.abs(x*y)/270>1)continue;
   const v=y*(.62+.38*Math.sin(t));
   px(64+x*Math.cos(t)-v*Math.sin(t),64+x*Math.sin(t)+v*Math.cos(t),Math.abs(y)<2?0xffdf80:color==='green'?y>0?0x638743:0x97b942:y>0?0xbf5739:0xf1a036,233);
  }
 });
}
