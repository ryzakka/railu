// Split transparent 3x3 source sheets into bottom-aligned miniature sprites.
import {execFileSync} from 'node:child_process';

export function buildTown(manifest){
 manifest.town={};
 for(const [page,name] of ['town','village'].entries()){
  const source='art-source/refined/'+name+'.png';
  if(execFileSync('identify',['-format','%wx%h',source]).toString()!=='1254x1254')
   throw Error('Expected a 1254x1254 transparent sprite sheet');
  for(let i=0;i<9;i++){
   const x=i%3*418,y=Math.floor(i/3)*418;
   const key='town_'+(page*9+i),path='./assets/refined/'+key+'.png';
   // A hard alpha edge and a common pixel grid keep semitransparent
   // fringes out of neighbouring cells at small zooms.
   execFileSync('convert',[source,'-crop',`418x418+${x}+${y}`,'+repage',
    '-channel','A','-threshold','60%','+channel','-trim','+repage',
    '-filter','box','-resize','144x144','-channel','A','-threshold','48%','+channel',
    '+dither','-colors','192','-background','none','-gravity','south','-extent','144x144',
    '-sample','288x288','-strip','PNG8:public/'+path]);
   manifest.town[key]={path,w:288,h:288};
  }
 }
}
