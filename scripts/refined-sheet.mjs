// Fixed export grid. A cell is [left,top,width,height] in the original PNG.
// Never rescale an entire sheet (neighbouring eaves can bleed into a sprite).
import {execFileSync} from 'node:child_process';
export function sheet(name){
 const input='art-source/refined/'+name+'.png';
 let width,height;
 return (cell,w,h,{tone=86,grid=2,stretch=false}={})=>{
  // Only the offline export needs ImageMagick. Imports are also used in Node tests.
  if(width===undefined)[width,height]=execFileSync('identify',['-format','%w %h',input]).toString().split(' ').map(Number);
  const [x,y,a,b]=typeof cell==='number'
   ?[cell%3*width/3,Math.floor(cell/3)*height/3,width/3,height/3].map(Math.round)
   :cell;
  if(x<0||y<0||x+a>width||y+b>height)throw Error('Cell outside '+input);
  const size=Math.round(w/grid)+'x'+Math.round(h/grid);
  // Clean the silhouette before box sampling. Quantise without dithering
  // so roof edges stay stable even when zoomed out to half size.
  const pixels=execFileSync('convert',[input,'-crop',a+'x'+b+'+'+x+'+'+y,'+repage',
   '-channel','A','-threshold','66%','+channel','-trim','+repage',
   '-filter','Box','-resize',size+(stretch?'!':''),
   '-background','none','-gravity','south','-extent',size,
   '-channel','A','-threshold','48%','+channel','-modulate','99,'+tone+',100',
   '+dither','-colors','128','-sample',w+'x'+h+'!','-depth','8','rgba:-'],
   {maxBuffer:4*w*h+4096});
  if(pixels.length!==w*h*4)throw Error('Bad sprite '+input+' '+cell);
  return {pixels,w,h};
 };
}
