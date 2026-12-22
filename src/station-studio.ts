import {action,el} from './presentation-ui';
import type {State} from './state';
import {trainStrip,fleetPictures} from './fleet-ui';
import {clock} from './state';
export const colors=['#176b62','#923548','#284671','#70462c'];
const crests=['◆','★','☀','✿'];
export type Studio={color:number;crest:number;uniform:number;theme:number;lanes:Record<number,string>;album?:string};
export type Translate=(id:string,en:string)=>string;
export function windowPanel(title:string,tr:Translate){
 const panel=el('section',undefined,'rail-panel station-studio');
 const head=el('div',undefined,'rail-head');
 const close=action('×',()=>panel.remove());
 close.title=tr('Tutup','Close');
 head.append(el('h2',title),close);
 panel.append(head);
 return panel;
}

type Photo={stamp:string;url:string};
function photos(key?:string):Photo[]{
 if(!key)return [];
 try{return (JSON.parse(localStorage.getItem('rail-u-gallery-'+key)??'[]') as Photo[]).filter(p=>p.url.startsWith('data:image/jpeg;')).slice(0,6);}
 catch{return [];}
}
export function studioPanel(s:State,tr:Translate,save:()=>void,snap:(onImage:(image:HTMLImageElement)=>void)=>void){
 const draft=structuredClone(s.studio??{color:0,uniform:0,crest:0,theme:0,lanes:{}} as Studio);
 const panel=windowPanel(tr('Identitas & album','Identity & album'),tr);
 const banner=el('div',undefined,'company-banner');
 const name=el('input');name.value=s.name;name.maxLength=26;
 const label=el('label',tr('Nama stasiun','Station name'));label.append(name);
 const refresh=()=>{
  banner.textContent=crests[draft.crest]+'  '+(name.value.trim()||s.name);
  banner.style.backgroundColor=colors[draft.color];
 };
 name.oninput=refresh;
 panel.append(banner,label);
 const palette=[tr('Giok','Jade'),tr('Delima','Ruby'),tr('Laut','Ocean'),tr('Kayu','Walnut')];
 function options(key:'color'|'uniform'|'crest'|'theme',title:string,items:string[]){
  const row=el('div',undefined,'studio-options');
  const list=items.map((word,i)=>action(word,()=>{
   draft[key]=i;
   list.forEach((b,j)=>b.setAttribute('aria-pressed',String(j===i)));
   refresh();
  }));
  list.forEach((b,i)=>{
   b.setAttribute('aria-pressed',String(i===draft[key]));
   if(key==='uniform'||key==='color')b.style.borderBottom='5px solid '+colors[i];
  });
  row.append(...list);
  panel.append(el('strong',title),row);
 }
 options('crest',tr('Lambang','Emblem'),crests);
 options('color',tr('Papan nama','Sign colour'),palette);
 options('uniform',tr('Seragam · selempang','Uniform sash'),palette);
 options('theme',tr('Dekorasi peron','Platform decor'),[tr('Standar','Standard'),tr('Bunga','Flowers'),tr('Pesta','Festival')]);
 const lines=el('details',undefined,'task-detail');
 lines.append(el('summary',tr('Nama jalur dan peron','Track and platform names')));
 for(const l of s.rail.lanes){
  const field=el('label',tr('Jalur ','Track ')+l.id);
  const input=el('input');
  input.maxLength=12;input.value=draft.lanes[l.id]??'';
  input.placeholder=tr('Nama opsional','Optional name');
  input.oninput=()=>{draft.lanes[l.id]=input.value.trim();};
  field.append(input);lines.append(field);
 }
 const message=el('p');message.setAttribute('role','status');
 function apply(){
  s.name=name.value.trim().slice(0,26)||s.name;
  s.studio=structuredClone(draft);
  save();message.textContent=tr('Identitas diterapkan','Identity applied');
 }
 panel.append(lines,action(tr('Terapkan','Apply'),apply,'game-primary'),message);
 const album=el('section',undefined,'station-album');
 const draw=()=>{
  album.replaceChildren();
  for(const photo of photos(draft.album)){
   const image=el('img');image.src=photo.url;image.alt=photo.stamp;
   const link=el('a');link.href=photo.url;link.download=photo.stamp+'.jpg';
   link.append(image,el('small',photo.stamp+' ↓'));
   album.append(link);
  }
 };
 const shoot=action(tr('Simpan foto','Take photo'),()=>{
  shoot.disabled=true;
  snap(image=>{
   try{
    draft.album??=crypto.randomUUID();
    const canvas=document.createElement('canvas');
    canvas.width=Math.min(800,image.width);canvas.height=canvas.width*image.height/image.width;
    canvas.getContext('2d')!.drawImage(image,0,0,canvas.width,canvas.height);
    const stamp=s.name+' · '+tr('Hari ','Day ')+clock(s).day+' · '+clock(s).time;
    const entries=[{stamp,url:canvas.toDataURL('image/jpeg',.79)},...photos(draft.album)].slice(0,6);
    localStorage.setItem('rail-u-gallery-'+draft.album,JSON.stringify(entries));
    if(s.studio)s.studio.album=draft.album;
    else s.studio={color:0,uniform:0,crest:0,theme:0,lanes:{},album:draft.album};
    save();draw();message.textContent=tr('Foto disimpan','Photo saved');
   }catch{message.textContent=tr('Gagal menyimpan foto di perangkat','Could not store this photo locally');}
   shoot.disabled=false;
  });
 });
 panel.append(el('h3',tr('Album stasiun','Station album')),el('p',tr('Enam foto terbaru di perangkat ini. Ketuk foto untuk mengunduh.','Six latest photos on this device. Tap to download.')),shoot,album);
 const classic=s.rail.fleet.filter(f=>f.locoModel==='steam_heritage'||f.locoModel==='heritage_diesel'||f.cars.includes('heritage_wood'));
 panel.append(el('h3',tr('Koleksi bersejarah · ','Heritage collection · ')+classic.length));
 for(const f of classic)panel.append(el('strong',f.name),trainStrip(fleetPictures(f),f.name));
 draw();refresh();
 return panel;
}
export function signText(s:State){
 return (s.studio?crests[s.studio.crest]+' ':'')+(s.name.length>15?s.name.slice(0,14)+'…':s.name);
}
