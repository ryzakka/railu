import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {setImmediate} from 'node:timers/promises';
import {EventEmitter} from 'node:events';
import {carPrice,locoPrice,liveries,type LocoModel,type Car} from '../src/railway.ts';
import {rollingTexture} from '../src/rolling-visuals.ts';
import {GraphicsTheme,refinedPath} from '../src/graphics-theme.ts';
import {gestureFrames} from '../src/refined-poses.ts';
import actors from '../src/actor-atlases.json' with {type:'json'};
import assets from '../src/assets.json' with {type:'json'};

const readAsset=(file:string)=>readFileSync(new URL('../public/'+file,import.meta.url));
function dimensions(file:string){
 const png=readAsset(file);
 assert.equal(png.toString('ascii',1,4),'PNG');
 return [png.readUInt32BE(16),png.readUInt32BE(20)];
}

test('all vehicle catalogue choices have Refined art for every runtime frame',()=>{
 const keys=new Set<string>();
 for(const paint of liveries)for(const east of [true,false])for(let frame=0;frame<=4;frame++){
  for(const kind of Object.keys(carPrice) as Car[])keys.add(rollingTexture(kind,paint,undefined,east,frame,assets));
  for(const model of Object.keys(locoPrice) as LocoModel[]){
   const key=rollingTexture('loco',paint,model,east,frame,assets);
   if(model!=='heritage_diesel')assert.ok(key.includes(model),model);
   keys.add(key);
  }
 }
 for(const key of keys){
  const path=refinedPath(key);
  assert.ok(path,key);
  if(!key.endsWith('_open'))continue;
  const closed=key.replace(/_open$/,'_closed');
  const classic=assets as Record<string,string>;
  // Some freight wagons have two keys for one static image.
  if(!readAsset(classic[key]).equals(readAsset(classic[closed]))){
   assert.ok(!readAsset(path).equals(readAsset(refinedPath(closed)!)),key);
  }
 }
 assert.equal(keys.size,261);
});

function sceneFixture(){
 const events=new EventEmitter(),installed=new Map<string,Map<string,number[]>>();
 const seen:string[]=[],blocked=new Set<string>();
 const textures={
  exists:(name:string)=>installed.has(name),
  get(group:string){
   const {frames,meta}=JSON.parse(readFileSync(new URL('../public/assets/Rail_U_RC9_3/actors/'+group+'.json',import.meta.url),'utf8'));
   return {source:[{width:meta.size.w,height:meta.size.h}],getFrameNames:()=>Object.keys(frames),
    get(name:string){
     const {x,y,w,h}=frames[name].frame;
     return {cutX:x,cutY:y,cutWidth:w,cutHeight:h};
    }};
  },
  addImage(key:string){
   const frames=new Map<string,number[]>();
   installed.set(key,frames);
   return {setFilter(){},add(name:string,_source:number,...rect:number[]){frames.set(name,rect);}};
  },
 };
 const theme=new GraphicsTheme({events,textures} as unknown as import('phaser').Scene,async asset=>{
  seen.push(asset.path);
  if(blocked.has(asset.path))throw Error('offline');
  assert.deepEqual(dimensions(asset.path),[asset.w,asset.h],asset.path);
  return {} as HTMLImageElement;
 });
 return {theme,events,installed,seen,blocked,textures};
}

test('all 56 character atlases preserve the complete frame map including wide trolleys',async()=>{
 const {theme,installed,seen,textures}=sceneFixture();
 theme.sync('refined');
 assert.ok(!seen.some(path=>path.includes('/actors/')));
 const groups=new Set(Object.values(actors));
 for(const group of groups){
  assert.equal(theme.actor(group),group);
  assert.deepEqual(dimensions('assets/refined/actors/'+group+'_avatar.png'),[32,48]);
 }
 await setImmediate();
 let count=0;
 for(const group of groups){
  const atlas=textures.get(group),key=theme.actor(group);
  const actual=installed.get(key);
  assert.ok(actual,group);
  const [width,height]=dimensions('assets/refined/actors/'+group+'.png');
  const extras=gestureFrames(group,atlas.source[0].height*2);
  assert.equal(actual.size,atlas.getFrameNames().length+extras.length,group);
  for(const {x,y,w,h,name} of extras){
   assert.ok(x+w<=width&&y+h<=height,name);
   assert.deepEqual(actual.get(name),[x,y,w,h],name);
  }
  for(const name of atlas.getFrameNames()){
   const f=atlas.get(name);
   assert.equal(actors[name as keyof typeof actors],group);
   assert.deepEqual(actual.get(name),[2*f.cutX,2*f.cutY,2*f.cutWidth,2*f.cutHeight],name);
   count++;
  }
 }
 assert.equal(count,Object.keys(actors).length);
 assert.equal(groups.size,56);
 theme.sync('classic');
 for(const group of groups)assert.equal(theme.actor(group),group);
});

test('late actor loads respect scene shutdown and a failed atlas retries only on reselection',async()=>{
 const {theme,seen,blocked}=sceneFixture();
 const group='employee_porter',path='./assets/refined/actors/'+group+'.png';
 blocked.add(path);
 theme.sync('refined');
 theme.actor(group);
 await setImmediate();
 for(let i=0;i<20;i++)assert.equal(theme.actor(group),group);
 assert.equal(seen.filter(p=>p===path).length,1);
 blocked.clear();
 theme.sync('classic');theme.sync('refined');theme.actor(group);
 await setImmediate();
 assert.equal(theme.actor(group),'refined:'+group);
 const other=sceneFixture();
 other.theme.sync('refined');other.theme.actor(group);other.events.emit('shutdown');
 await setImmediate();
 assert.equal(other.installed.size,0);
});

test('only requested additional train families load and a broken direction keeps its partner Classic',async()=>{
 const {theme,seen,blocked}=sceneFixture();
 const first='loco_electric_green_gold_left',other='loco_electric_green_gold_right';
 blocked.add(refinedPath(other)!);
 theme.sync('refined');
 assert.ok(!seen.some(path=>path.includes('electric')||path.includes('sleeper')));
 for(let i=0;i<20;i++)assert.equal(theme.key(first),first);
 theme.key('sleeper_blue_cream_closed');
 await setImmediate();
 assert.equal(seen.filter(p=>p===refinedPath(first)).length,1);
 assert.equal(theme.key(first),first);
 assert.equal(theme.key(other),other);
 assert.equal(theme.key('sleeper_blue_cream_open'),'refined:sleeper_blue_cream_open');
 assert.ok(!seen.some(path=>path.includes('loco_metro')));
 blocked.clear();
 theme.sync('classic');theme.sync('refined');theme.key(first);
 await setImmediate();
 assert.equal(theme.key(first),'refined:'+first);
 assert.equal(theme.key(other),'refined:'+other);
});

test('roadside plant sizes and lamp states are available at every station level',()=>{
 for(let level=1;level<=6;level++)for(const slot of ['garden_small','garden_medium','garden_large','streetLampOff','streetLampOn']){
  assert.ok(refinedPath('theme'+level+'_'+slot));
 }
 for(let i=0;i<3;i++)for(const slot of ['tree','road_car_'])assert.ok(refinedPath(slot+i));
 for(let i=0;i<4;i++)for(const dir of ['left','right'])assert.ok(refinedPath('fx_pigeon_'+dir+'_0'+i));
});
