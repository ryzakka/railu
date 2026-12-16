// Each cell in interface.svg is 40 × 40. The original img stays in place as
// the fallback during decoding and whenever the player switches to Classic.
const rows=[
 ['train','build','staff','shop','journal','star'],
 ['bell','menu','map','eye','layers','money'],
 ['zoom_in','zoom_out','close','wrench','demolish','ticket'],
 ['schedule','clock','platform','depot','mail','gift'],
 ['save','settings','help','exit','upgrade','passengers'],
 ['route','bag','seat','check','plus','play'],
 ['health','chart','sun','rain','moon','warning'],
];
const positions=new Map(rows.flatMap((row,y)=>row.map((name,x)=>
 [name,(x*100/(row.length-1))+'% '+(y*100/(rows.length-1))+'%'] as const)));

export function markIcon(image:HTMLImageElement){
 const file=image.getAttribute('src')?.split('/').pop();
 const name=file==='icon_rail.png'?'staff':file==='book.png'?'journal':file?.match(/^(?:icon_|station-)([a-z_]+)\.(?:png|svg)$/)?.[1];
 const position=name&&positions.get(name);
 if(position){
  image.classList.add('interface-icon');
  image.style.setProperty('--cell',position);
 }
}

let pending=false;
export async function prepareIcons(){
 const root=document.documentElement;
 if(pending||root.classList.contains('interface-ready'))return;
 pending=true;
 try{
  const sheet=new Image();
  sheet.src='./assets/refined/interface.svg';
  await sheet.decode();
  if(sheet.naturalWidth===240&&sheet.naturalHeight===280)root.classList.add('interface-ready');
 }catch{/* A later selection can retry. */}
 finally{pending=false;}
}
