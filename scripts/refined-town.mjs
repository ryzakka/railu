// Source cells are ordered for painting. Preserve the runtime IDs used by
// the lot layouts, regardless of which sheet contains each sprite.
import {shed,shops} from './refined-depot.mjs';

import {sheet} from './refined-sheet.mjs';
const home=sheet('kampung'),city=sheet('kota'),leaf=sheet('kebun');
// The urban sheet devotes extra height to the third storey.
const urban=i=>[418*(i%3),i<3?0:537,418,i<3?537:390];
const homes=new Map([[1,3],[11,4],[15,5],[0,0],[9,1],[10,2],[2,6],[5,8],[6,7]]);
const towers=new Map([[3,0],[4,2],[7,1]]);
const plants=new Map([[12,5],[13,0],[14,2],['country_3',0],['country_5',3],
 ['tree0',0],['tree1',1],['tree2',2]]);

export function overheadSprite(id,w,h){
 if(homes.has(id))return home(homes.get(id),w,h,{tone:76});
 if(towers.has(id))return city(urban(towers.get(id)),w,h,{tone:80});
 if(shops.includes(id))return shed(shops.indexOf(id),w,h);
 if(plants.has(id))return leaf(plants.get(id),w,h,{tone:66});
 // Keep the original combined paddy for the country-only loading fallback.
 if(id!=='country_1')throw Error('Unknown sprite '+id);
 return sheet('grounds')(3,w,h,{tone:74});
}

export function buildTown(save){
 const props=sheet('perkakas');
 for(const [i,name] of ['containers','tank','sleepers','pickup','stop','cart','pier','canoe','gazebo'].entries()){
  // The tip of the bow reaches into the first cell of the last row.
  const cell=i===6?[0,836,385,418]:i===7?[385,836,451,418]:i;
  save('town','town_'+name,props(cell,288,288,{tone:79}),true);
 }
 save('town','town_coffee',home(5,288,288,{tone:81}),true);
 for(const [i,name] of ['bakery','flowers','news'].entries())
  save('town','town_'+name,city(urban(3+i),288,288,{tone:80}),true);
 for(const [i,name] of ['banana','shelter','hibiscus','rice','shoots','reeds'].entries())
  save('town','town_'+name,leaf(i+3,288,288,{tone:i===1?79:69}),true);
 for(let i=0;i<21;i++)save('town','town_'+i,overheadSprite(i,288,288),true);
}
