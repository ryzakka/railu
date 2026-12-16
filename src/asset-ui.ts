import {preferences} from './experience';
import {refinedPath} from './graphics-theme';
import portraits from './portraits.json';
import assets from './assets.json';
import {rollingTexture} from './rolling-visuals';
import type {Car,Livery,LocoModel} from './railway';
export const portraitList=portraits;
export function portraitUrl(key:string){return portraits.find(p=>p.key===key)?.url??portraits[0].url;}
export function assetIcon(button:HTMLElement,pack:3|4,key:string){const img=document.createElement('img');img.src=pack===3?`./assets/Game_UI_Kit_V3/03_icons/${key}.png`:`./assets/Game_UI_Kit_V4/Game_UI_Kit_V4/06_icons/${key}.png`;img.alt='';img.className='panel-asset-icon';button.prepend(img);}
export function portraitCard(key:string,caption:string){const box=document.createElement('div');box.className='asset-portrait';const img=document.createElement('img');img.src=portraitUrl(key);img.alt='';img.loading='lazy';const text=document.createElement('span');text.textContent=caption;box.append(img,text);return box;}
export function vehiclePreview(kind:string,paint:Livery,isLoco:boolean,east=true){const img=document.createElement('img');img.className='vehicle-preview';img.alt=kind.replaceAll('_',' ');const key=rollingTexture(isLoco?'loco':kind as Car,paint,isLoco?kind as LocoModel:undefined,east,0,assets);assetPreview(img,key);
 return img;
}
export function actorPreview(img:HTMLImageElement,key:string){
 const classic=(assets as Record<string,string>)[key];
 if(preferences.graphics==='refined'){
  img.onerror=()=>{img.onerror=null;img.src=classic;};
  img.src='./assets/refined/actors/'+key.replace(/_idle_south_0$/,'')+'_avatar.png';
 }else img.src=classic;
}
export function assetPreview(img:HTMLImageElement,key:string){
 const classic=(assets as Record<string,string>)[key];
 const refined=preferences.graphics==='refined'?refinedPath(key):undefined;
 img.onerror=refined?()=>{img.onerror=null;img.src=classic;}:null;
 img.src=refined??classic;
}
