// Source cells are ordered for painting. Preserve the runtime IDs used by
// the lot layouts, regardless of which sheet contains each sprite.
import {shed,shops} from './refined-depot.mjs';
import {execFileSync} from 'node:child_process';

import {sheet} from './refined-sheet.mjs';
const home=sheet('kampung'),city=sheet('kota');
// The urban sheet devotes extra height to the third storey.
const urban=i=>[418*(i%3),i<3?0:537,418,i<3?537:390];
const homes=new Map([[1,3],[11,4],[15,5],[0,0],[9,1],[10,2],[2,6],[5,8],[6,7]]);
const towers=new Map([[3,0],[4,2],[7,1]]);
const sheets={
 village:[0,1,8,9,15,16,13,14,12],
 town:[2,3,4,5,6,7,10,11,17],
 grounds:[18,19,20,'country_1','country_3','country_5','tree0','tree1','tree2'],
};
const cells=new Map();
for(const [name,ids] of Object.entries(sheets)){
 ids.forEach((id,i)=>cells.set(id,{name,x:i%3*418,y:Math.floor(i/3)*418}));
}

export function overheadSprite(id,w,h){
 if(homes.has(id))return home(homes.get(id),w,h,{tone:76});
 if(towers.has(id))return city(urban(towers.get(id)),w,h,{tone:80});
 if(shops.includes(id))return shed(shops.indexOf(id),w,h);
 const {name,x,y}=cells.get(id);
 const source='art-source/refined/'+name+'.png';
 // Snap to a half-size grid before expanding to the release resolution.
 // Keep the real aspect ratio and the baseline even in a rectangular cell.
 const pixels=execFileSync('convert',[source,'-crop',`418x418+${x}+${y}`,'+repage',
  '-channel','A','-threshold','60%','+channel','-trim','+repage',
  '-filter','box','-resize',`${w/2}x${h/2}`,'-channel','A','-threshold','48%','+channel',
  '-background','none','-gravity','south','-extent',`${w/2}x${h/2}`,
  // Keep highlights readable beside the cream coaches, especially at dusk.
  '-modulate',name==='grounds'||[12,13,14].includes(id)?'98,76,100':'98,84,100',
  '-sample',`${w}x${h}`,'-depth','8','rgba:-']);
 return {w,h,pixels};
}

export function buildTown(save){
 save('town','town_coffee',home(5,288,288,{tone:81}),true);
 for(const [i,name] of ['bakery','flowers','news'].entries())
  save('town','town_'+name,city(urban(3+i),288,288,{tone:80}),true);
 for(const name of Object.keys(sheets)){
  if(execFileSync('identify',['-format','%wx%h','art-source/refined/'+name+'.png']).toString()!=='1254x1254')
   throw Error('Expected a 1254x1254 transparent sprite sheet for '+name);
 }
 for(let i=0;i<21;i++)save('town','town_'+i,overheadSprite(i,288,288),true);
}
