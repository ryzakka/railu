import type Phaser from 'phaser';
import manifest from './refined-assets.json' with {type:'json'};

export type GraphicsMode='classic'|'refined';
type Asset={path:string,w:number,h:number};
const groups:Record<string,Record<string,Asset>>=manifest;
const assets=new Map(Object.values(groups).flatMap(group=>Object.entries(group)));
const fleetGroups=new Map<string,string>();
for(const [id,group] of Object.entries(groups)){
 if(id.startsWith('fleet_'))for(const name in group)fleetGroups.set(name,id);
}
const textureKey=(key:string)=>'refined:'+key;
export const refinedPath=(key:string)=>assets.get(key)?.path;

async function decode(asset:Asset){
 const img=new Image();
 img.src=asset.path;
 await img.decode();
 if(img.naturalWidth!==asset.w||img.naturalHeight!==asset.h)throw Error(asset.path);
 return img;
}

// Keep the existing background layers until both replacement images are ready.
export async function titleTrain(mode:GraphicsMode){
 const train=document.querySelector<HTMLElement>('.menu-train');
 if(!train)return;
 train.dataset.titleMode=mode;
 train.style.removeProperty('background-image');
 if(mode==='classic')return;
 const {loco_green_gold_right:loco,economy_green_gold_closed:car}=manifest.green_gold;
 try{
  await Promise.all([decode(loco),decode(car)]);
  if(train.dataset.titleMode===mode)train.style.backgroundImage=
   'url("'+loco.path+'"),url("'+car.path+'"),url("'+car.path+'")';
 }catch{/* The original CSS train is available offline. */}
}

// Each scene owns its readiness flags. A group is published only once all of its
// alternate frames, directions or tile ends are decoded and registered.
export class GraphicsTheme {
 private mode:GraphicsMode='classic';
 private ready=new Set<string>();
 private loadedGroups=new Set<string>();
 private loading=new Set<string>();
 private disposed=false;
 private failed=new Set<string>();
 private scene:Phaser.Scene;
 private load:(asset:Asset)=>Promise<HTMLImageElement>;

 constructor(scene:Phaser.Scene,load=decode){
  this.scene=scene;
  this.load=load;
  scene.events.once('shutdown',()=>{this.disposed=true;});
  scene.events.once('destroy',()=>{this.disposed=true;});
 }

 sync(mode:GraphicsMode){
  if(mode===this.mode)return;
  this.mode=mode;
  this.failed.clear();
  if(mode==='refined')for(const [id,group] of Object.entries(groups)){
   if(!id.startsWith('fleet_')&&!this.loading.has(id)&&!this.loadedGroups.has(id))void this.prepare(id,group);
  }
 }
 private async prepare(id:string,group:Record<string,Asset>){
  this.loading.add(id);
  try{
   const entries=Object.entries(group);
   const images=await Promise.all(entries.map(([,asset])=>this.load(asset)));
   if(this.disposed)return;
   const textures=this.scene.textures;
   for(const [i,[key]] of entries.entries()){
    const name=textureKey(key);
    if(!textures.exists(name)){
     const texture=textures.addImage(name,images[i]);
     if(!texture)throw Error(name);
     texture.setFilter(0); // Phaser.Textures.FilterMode.LINEAR for 4x downsampling
    }
   }
   for(const [key] of entries)this.ready.add(key);
   this.loadedGroups.add(id);
  }catch{this.failed.add(id);}
  finally{this.loading.delete(id);}
 }
 // Preserve frame names and pivots by doubling the parsed Classic atlas rectangles.
 // A sprite keeps its Classic frame until its entire appearance is ready.
 actor(group:string){
  if(this.mode==='classic')return group;
  if(this.ready.has(group))return textureKey(group);
  if(!this.loading.has(group)&&!this.failed.has(group))void this.prepareActor(group);
  return group;
 }
 private async prepareActor(group:string){
  this.loading.add(group);
  const name=textureKey(group);
  try{
   const textures=this.scene.textures;
   if(!textures.exists(name)){
    const atlas=textures.get(group);
    const image=await this.load({path:'./assets/refined/actors/'+group+'.png',
     w:atlas.source[0].width*2,h:atlas.source[0].height*2});
    if(this.disposed)return;
    const texture=textures.addImage(name,image);
    if(!texture)throw Error(name);
    for(const frameName of atlas.getFrameNames()){
     const f=atlas.get(frameName);
     texture.add(frameName,0,f.cutX*2,f.cutY*2,f.cutWidth*2,f.cutHeight*2);
    }
    texture.setFilter(0);
   }
   this.ready.add(group);
  }catch{this.failed.add(group);}
  finally{this.loading.delete(group);}
 }
 // Only the render scale changes. All world positions and origins stay in logical pixels.
 scale(key:string){
  return key.startsWith('refined:') ? .25 : 1;
 }
 active(group:keyof typeof manifest){
  return this.mode==='refined'&&this.loadedGroups.has(group);
 }
 apply(image:Phaser.GameObjects.Image,classic:string){
  const key=this.key(classic);
  if(image.texture.key!==key)image.setTexture(key).setScale(this.scale(key));
 }
 key(classic:string){
  if(this.mode==='classic')return classic;
  if(this.ready.has(classic))return textureKey(classic);
  const id=fleetGroups.get(classic);
  if(id&&!this.loading.has(id)&&!this.failed.has(id))void this.prepare(id,groups[id]);
  return classic;
 }
}
