import {createHash} from 'node:crypto';
import {readdirSync,readFileSync} from 'node:fs';
import {dirname,join} from 'node:path';

const root=new URL('../',import.meta.url);
const read=path=>readFileSync(new URL(path,root));
const json=path=>JSON.parse(read(path));
const entries=(path)=>readdirSync(new URL(path+'/',root),{withFileTypes:true}).flatMap(entry=>{
 const child=join(path,entry.name);
 return entry.isDirectory()?entries(child):[child];
});
const assetPath=path=>path.replace(/^\.\//,'');
const manifest=new Set(Object.values(json('src/assets.json')).map(assetPath));
const direct=new Set([...manifest,...json('src/portraits.json').map(p=>assetPath(p.url))]);
for(const group of Object.values(json('src/refined-assets.json')))for(const asset of Object.values(group))direct.add(assetPath(asset.path));
for(const group of new Set(Object.values(json('src/actor-atlases.json')))){
 direct.add('assets/Rail_U_RC9_3/actors/'+group+'.png');
 direct.add('assets/refined/actors/'+group+'.png');
 direct.add('assets/refined/actors/'+group+'_avatar.png');
}
// Dialogue URLs are generated from character and pose declarations in the cast.
const {dialogueCast}=await import('../src/dialogue-cast.ts');
for(const character of Object.values(dialogueCast))for(const pose of character.poses)direct.add(assetPath(pose.url));
const source=[...entries('src').filter(path=>/\.(?:ts|css)$/.test(path)),'index.html','public/manifest.webmanifest','public/sw.js'];
for(const path of source){
 for(const match of read(path).toString().matchAll(/(?<![\w-])(assets\/[\w./-]+\.(?:png|gif))\b/g))direct.add(match[1]);
}
const families=['assets/Game_UI_Kit_V1/03_icons/','assets/Game_UI_Kit_V3/03_icons/',
 'assets/Game_UI_Kit_V4/Game_UI_Kit_V4/06_icons/','assets/rc10-logistics/'];
const dynamic=path=>families.some(folder=>path.startsWith(folder));
const images=entries('public/assets').filter(path=>/\.(png|gif)$/i.test(path)).map(path=>path.slice(7)).sort();
const hash=path=>createHash('sha256').update(read('public/'+path)).digest('hex');
const referenced=new Map();
const candidates=new Map();
for(const path of images){
 const target=direct.has(path)?referenced:dynamic(path)?candidates:undefined;
 if(!target)continue;
 const digest=hash(path);
 if(!target.has(digest))target.set(digest,path);
}

function category(path){
 if(path.includes('/preview/')||/_(?:atlas|preview|sheet)\.(?:png|gif)$/.test(path))return 'pratinjau-dan-sheet';
 const pack=path.split('/')[1];
 if(pack.startsWith('Character_Animation'))return 'animasi';
 if(pack.startsWith('Character_Popup'))return 'potret';
 if(pack.startsWith('Station_Theme'))return 'tema';
 if(pack.startsWith('Game_UI'))return 'antarmuka';
 if(pack.startsWith('Lighting_Atmosphere'))return 'pencahayaan';
 if(pack.startsWith('Train_Rolling'))return 'armada';
 if(pack.startsWith('Station_Architecture'))return 'arsitektur';
 if(pack==='Passenger_Furniture_Kit_V1'&&/\/05_luggage_decor\/|\/(poster|notice_board)\.png$/.test(path))return 'dekorasi';
 if(/Furniture|Infrastructure|Commercial/.test(pack))return 'fasilitas';
 return 'aset-lain';
}

const counts={images:images.length,manifest:0,otherDirect:0,dynamic:0,unidentified:0,copiesOfReferenced:0,copiesOfDynamicCandidates:0};
const groups=new Map();
for(const path of images){
 if(manifest.has(path)){counts.manifest++;continue;}
 if(direct.has(path)){counts.otherDirect++;continue;}
 if(dynamic(path)){counts.dynamic++;continue;}
 counts.unidentified++;
 const set=dirname(path);
 const area=category(path);
 const key=area+'/'+set;
 const group=groups.get(key)??{set,category:area,files:[]};
 const digest=hash(path);
 const copyOf=referenced.get(digest);
 const candidateCopy=copyOf?undefined:candidates.get(digest);
 if(copyOf)counts.copiesOfReferenced++;
 if(candidateCopy)counts.copiesOfDynamicCandidates++;
 group.files.push({path,...(copyOf?{copyOf}:{}),...(candidateCopy?{candidateCopy}:{})});
 groups.set(key,group);
}
console.log(JSON.stringify({counts,groups:[...groups.values()]},null,2));
