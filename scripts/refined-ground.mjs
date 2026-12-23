// Repeat at native density. All sampling, including the strokes on opposite
// edges, wraps at the same period. No per-frame noise or camera-dependent seeds.
export function buildGround({tile,save}){
 let seed=4087;
 const random=n=>Math.floor((seed=seed*16807%2147483647)/2147483647*n);
 const size=512,lawn=tile(size,size);
 const turf=[0x668c5c,0x759865,0x82a468,0x8fad6d,0x98b675,0xa5be7b,0xb0c47f];
 function field(step){
  const n=size/step,values=Array.from({length:n*n},()=>random(256)/255);
  const sample=(x,y)=>values[x%n+y%n*n];
  const mix=(a,b,t)=>a+(b-a)*t*t*(3-2*t);
  return (x,y)=>{
   const u=Math.floor(x/step),v=Math.floor(y/step),f=x/step-u;
   return mix(mix(sample(u,v),sample(u+1,v),f),mix(sample(u,v+1),sample(u+1,v+1),f),y/step-v);
  };
 }
 const wide=field(128),clumps=field(32),moss=field(8);
 for(let y=0;y<size;y+=2)for(let x=0;x<size;x+=2){
  const tone=wide(x,y)*.58+clumps(x,y)*.33+moss(x,y)*.09;
  lawn.box(x,y,2,2,turf[Math.min(6,Math.floor(tone*7))]);
 }
 function stroke(x,y,w,h,c){
  for(let j=0;j<h;j++)for(let i=0;i<w;i++)lawn.box((x+i+size)%size,(y+j+size)%size,1,1,c);
 }
 for(let i=0;i<700;i++){
  const x=random(size),y=random(size);
  stroke(x,y,2+random(5),1+random(2),turf[1+random(5)]);
 }
 // Broken clusters leave quiet spaces between tufts, flowers and worn soil.
 for(let i=0;i<148;i++){
  const x=random(size),y=random(size);
  for(let j=0;j<2+random(4);j++){
   const u=x+random(21),v=y+random(10);
   if(i%8===0){
    stroke(u,v,8,2,0x97a86d);stroke(u+1,v,5,1,0xbab07b);
    stroke(u+2,v+1,2,1,0x85895b);
   }else{
    stroke(u,v,5,1,0x648857);stroke(u+1,v-2,1,2,0x5f8555);
    stroke(u+3,v-3,1,3,0x699052);stroke(u+4,v-3,1,2,0xacc879);
    stroke(u,v-2,1,1,0xb2ca7c);
    if(i%11===0){
     stroke(u+1,v-4,3,2,i%2?0xf5d490:0xf2e6b1);
     stroke(u+2,v-3,1,1,0xce8441);
    }
   }
  }
 }
 // Short, broken strips of grazing grass follow the soil instead of tile edges.
 for(let i=0;i<44;i++){
  const x=random(size),y=random(size);
  for(let n=0;n<13;n++){
   const u=x+random(50),v=y+random(16);
   stroke(u,v,6,2,0x739552);
   stroke(u+1,v-2,2,3,0x819e4d);
   stroke(u+3,v-1,2,2,0xb7c675);
   if(n===3)stroke(u+1,v-3,2,2,0xf6dc95);
  }
 }
 save('landscape','meadow',lawn,true);
 // The centre is transparent under the actual track. Gravel tapers into
 // grass beyond the sleepers and stays below platforms and rolling stock.
 const bed=tile(512,52);
 for(const bottom of [false,true]){
  const run=(x,y,w,h,c)=>bed.box(x,bottom?52-y-h:y,w,h,c);
  for(let x=0;x<512;x+=4){
   const edge=3+random(4);
   run(x,edge,4,10-edge,0x8c906b);
   run(x,edge+2,4,9-edge,0x877967);
   run(x,8,4,3,0x544c4a);
  }
  const rocks=[0x74655c,0xb49d81,0x696653,0xa18c72,0x6e604f,0xbdad8c];
  for(let i=0;i<334;i++){
   const x=random(508),y=2+random(8);
   run(x,y,1+random(4),1+random(2),rocks[random(rocks.length)]);
  }
  for(let i=0;i<24;i++){
   const x=random(504);
   run(x,3,6,2,0x749451);run(x+2,1,1,4,0x557443);run(x+4,0,1,3,0x98b25f);
  }
 }
 save('landscape','ballastEdge',bed,true);
}
