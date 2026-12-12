import {vehiclePreview} from './asset-ui';
import {action,el} from './presentation-ui';
import {capacity,liveries,type Car,type Fleet,type Livery,type LocoModel} from './railway';

export type VehiclePicture={
 model:LocoModel|Car;
 livery:Livery;
 locomotive:boolean;
};

export type VehicleChoice<T>={
 value:T;
 title:string;
 detail?:string;
 picture:VehiclePicture;
};

type SlotValue=number|string;

function imageOf(picture:VehiclePicture,frontLeft=false){
 const img=vehiclePreview(picture.model,picture.livery,picture.locomotive,!frontLeft);
 img.alt='';
 return img;
}

export function trainStrip(pictures:readonly VehiclePicture[],label?:string){
 const strip=el('span',undefined,'train-strip');
 if(label){
  strip.setAttribute('role','img');
  strip.setAttribute('aria-label',label);
 }else strip.setAttribute('aria-hidden','true');
 const line=el('span',undefined,'train-strip-line');
 for(const picture of pictures)line.append(imageOf(picture,true));
 strip.append(line);
 return strip;
}

export function fleetPictures(fleet:Pick<Fleet,'livery'|'cars'|'carLiveries'|'locoModel'>):VehiclePicture[]{
 return [
  {model:fleet.locoModel??'heritage_diesel',livery:fleet.livery,locomotive:true},
  ...fleet.cars.map((model,i)=>({model,livery:fleet.carLiveries?.[i]??fleet.livery,locomotive:false})),
 ];
}

export function trainCard(title:string,detail:string,pictures:readonly VehiclePicture[],choose:()=>void,pressed?:boolean){
 const card=action('',choose,'train-card');
 if(pressed!==undefined)card.setAttribute('aria-pressed',String(pressed));
 card.append(el('strong',title),el('small',detail));
 if(pictures.length)card.append(trainStrip(pictures));
 return card;
}

export function fleetPicker(
 lang:string,label:string,fleet:readonly Fleet[],selected:number|undefined,choose:(id:number)=>void,
 emptyChoice?:{label:string;choose:()=>void},locked=false,
){
 const group=el('div',undefined,'train-picker');
 group.setAttribute('role','group');
 group.setAttribute('aria-label',label);
 if(emptyChoice)group.append(trainCard(emptyChoice.label,'',[],emptyChoice.choose,selected===undefined));
 for(const f of fleet){
  if(locked&&f.id!==selected)continue;
  const detail=lang==='id'?`${f.cars.length} gerbong · ${capacity(f.cars)} kursi`:`${f.cars.length} cars · ${capacity(f.cars)} seats`;
  const card=trainCard(f.name,detail,fleetPictures(f),()=>choose(f.id),f.id===selected);
  card.dataset.fleetChoice=String(f.id);
  card.disabled=locked;
  group.append(card);
 }
 return group;
}

export function paintPicker(lang:string,picture:VehiclePicture,selected:Livery,choose:(livery:Livery)=>void){
 const names=lang==='id'?['Hijau','Biru','Merah']:['Green','Blue','Red'];
 const group=el('div',undefined,'train-picker paint-picker');
 group.setAttribute('role','group');
 group.setAttribute('aria-label',lang==='id'?'Warna kendaraan':'Vehicle colors');
 for(const [index,livery] of liveries.entries()){
  const card=trainCard(names[index],'',[{...picture,livery}],()=>{
   group.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b===card)));
   choose(livery);
  },livery===selected);
  card.dataset.livery=livery;
  group.append(card);
 }
 return group;
}

export function formationEditor<T extends SlotValue>(options:{
 lang:string;
 locomotive?:VehicleChoice<T>;
 cars:VehicleChoice<T>[];
 locomotives:readonly VehicleChoice<T>[];
 availableCars:readonly VehicleChoice<T>[];
 unique:boolean;
 onChange:(locomotive:VehicleChoice<T>|undefined,cars:readonly VehicleChoice<T>[])=>void;
}){
 const tr=(id:string,en:string)=>options.lang==='id'?id:en;
 const root=el('section',undefined,'formation-editor');
 const track=el('div',undefined,'formation-editor-track');
 const slots=el('div',undefined,'formation-editor-slots');
 const optionsArea=el('div',undefined,'formation-editor-choices');
 const changes=el('div',undefined,'formation-editor-actions');
 const status=el('p',undefined,'formation-editor-status');
 status.setAttribute('role','status');
 root.append(track,slots,changes,optionsArea,status);
 let locomotive=options.locomotive;
 const cars=[...options.cars];
 let selected:number|undefined=!locomotive?-1:cars.length?undefined:0;

 function draw(){
  const pictures=[...(locomotive?[locomotive.picture]:[]),...cars.map(car=>car.picture)];
  const labels=[...(locomotive?[locomotive.title]:[]),...cars.map(car=>car.title)];
  track.replaceChildren(pictures.length?trainStrip(pictures,labels.join(' → ')):
   el('span',tr('Rangkaian kosong','Empty consist'),'formation-empty'));
  slots.replaceChildren();
  const slotButton=(index:number,label:string)=>{
   const b=action(label,()=>{selected=selected===index?undefined:index;draw();bFocus(index);},'formation-editor-slot');
   b.dataset.formationSlot=String(index);
   b.setAttribute('aria-pressed',String(selected===index));
   return b;
  };
  if(options.locomotives.length||!locomotive){
   slots.append(slotButton(-1,tr('Lokomotif','Locomotive')));
  }else slots.append(el('span',tr('Lokomotif','Locomotive'),'formation-fixed-engine'));
  for(let i=0;i<cars.length;i++){
   const b=slotButton(i,tr(`Gerbong ${i+1}`,`Car ${i+1}`));
   b.title=cars[i].title;
   slots.append(b);
  }
  if(cars.length<3)slots.append(slotButton(cars.length,tr('+ Gerbong','+ Car')));

  optionsArea.replaceChildren();
  changes.replaceChildren();
  const index=selected;
  if(index===undefined){options.onChange(locomotive,cars);return;}
  const pickingEngine=index===-1;
  const choices=pickingEngine?options.locomotives:options.availableCars;
  const current=pickingEngine?locomotive:cars[index];
  if(pickingEngine&&!choices.length&&locomotive){options.onChange(locomotive,cars);return;}
  const title=el('h4',pickingEngine?tr('Pilih lokomotif','Choose locomotive'):
   index>=cars.length?tr('Tambah gerbong','Add a car'):tr(`Ganti gerbong ${index+1}`,`Replace car ${index+1}`));
  optionsArea.append(title);
  const gallery=el('div',undefined,'train-picker');
  gallery.setAttribute('role','group');
  gallery.setAttribute('aria-label',title.textContent??'');
  for(const item of choices){
   const used=options.unique&&!pickingEngine&&cars.some((car,i)=>i!==index&&car.value===item.value);
   const b=trainCard(item.title,used?tr('Terpasang di rangkaian ini','In use on this consist'):item.detail??'',[item.picture],()=>{
    if(pickingEngine){
     locomotive=item;
     if(!cars.length)selected=0;
    }else cars[index]=item;
    status.textContent=pickingEngine?tr(`Lokomotif dipilih: ${item.title}`,`Locomotive selected: ${item.title}`):
     tr(`Gerbong ${index+1}: ${item.title}`,`Car ${index+1}: ${item.title}`);
    draw();
    bFocus(selected??index);
   },current?.value===item.value);
   b.dataset.vehicleChoice=String(item.value);
   b.disabled=used;
   gallery.append(b);
  }
  if(!choices.length)optionsArea.append(el('p',pickingEngine?
   tr('Belum ada lokomotif siap digunakan di depo.','No locomotive is ready in the depot.'):
   tr('Belum ada gerbong siap digunakan di depo.','No car is ready in the depot.')));
  else optionsArea.append(gallery);

  if(!pickingEngine&&current){
   const move=(target:number)=>{
    [cars[index],cars[target]]=[cars[target],cars[index]];
    selected=target;
    status.textContent=tr(`Gerbong dipindah ke posisi ${target+1}.`,`Car moved to position ${target+1}.`);
    draw();
    bFocus(selected??index);
   };
   const forward=action(tr('Geser ke depan','Move forward'),()=>move(index-1));
   forward.disabled=index===0;
   const backward=action(tr('Geser ke belakang','Move back'),()=>move(index+1));
   backward.disabled=index===cars.length-1;
   changes.append(forward,backward,action(tr('Lepas gerbong','Remove car'),()=>{
    cars.splice(index,1);
    status.textContent=tr('Gerbong dilepas dari susunan.','Car removed from the formation.');
    draw();
    bFocus(selected??index);
   }));
  }
  options.onChange(locomotive,cars);
 }
 function bFocus(index:number){
  slots.querySelector<HTMLButtonElement>(`[data-formation-slot="${index}"]`)?.focus({preventScroll:true});
 }
 draw();
 return root;
}
