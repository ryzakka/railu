import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {EventEmitter} from 'node:events';
import {setImmediate} from 'node:timers/promises';
import {GraphicsTheme,refinedPath} from '../src/graphics-theme.ts';
import {normalizePreferences} from '../src/experience.ts';
import {rollingTexture} from '../src/rolling-visuals.ts';
import assets from '../src/assets.json' with {type:'json'};
import manifest from '../src/refined-assets.json' with {type:'json'};

test('old or invalid preferences select Classic without discarding other settings',()=>{
 for(const graphics of [null,undefined,'unknown',3,true,'classic']){
  const prefs=normalizePreferences({graphics,volume:21});
  assert.equal(prefs.graphics,'classic');
  assert.equal(prefs.volume,21);
 }
 assert.equal(normalizePreferences({graphics:'refined'}).graphics,'refined');
});

function dimensions(path:string){
 const png=readFileSync(new URL('../public/'+path,import.meta.url));
 assert.equal(png.toString('ascii',1,4),'PNG');
 return [png.readUInt32BE(16),png.readUInt32BE(20)];
}

test('all replacements exist, are unique and preserve Classic world dimensions',()=>{
 const seen=new Set<string>();
 for(const group of Object.values(manifest))for(const [key,{path,w,h}] of Object.entries(group)){
  assert.ok(!seen.has(key));
  seen.add(key);
  assert.equal(refinedPath(key),path);
  assert.deepEqual(dimensions(path),[w,h]);
  const original=assets[key as keyof typeof assets];
  assert.ok(original,key);
  // A 64px repeating rail strip covers the same field as the original panorama.
  const expected=key==='theme1_railfield1'?[64,32]:dimensions(original);
  assert.deepEqual([w/4,h/4],expected,key);
 }
});

test('the three existing liveries each cover both directions and five distinct door frames',()=>{
 for(const paint of ['green_gold','red_cream','blue_cream'] as const){
  for(const east of [false,true]){
   assert.ok(refinedPath(rollingTexture('loco',paint,'heritage_diesel',east,0,assets)));
  }
  const frames=new Set<string>();
  for(let n=0;n<5;n++){
   const key=rollingTexture('economy',paint,undefined,true,n,assets);
   const path=refinedPath(key);
   assert.ok(path,key);
   frames.add(readFileSync(new URL('../public/'+path,import.meta.url)).toString('base64'));
  }
  assert.equal(frames.size,5);
 }
});

function harness(){
 const events=new EventEmitter(),textures=new Set<string>(),requests:string[]=[];
 const scene={events,textures:{
  exists:(key:string)=>textures.has(key),
  addImage:(key:string)=>{textures.add(key);return {setFilter(){}};}
 }};
 const fail=new Set<string>();
 const theme=new GraphicsTheme(scene as unknown as import('phaser').Scene,async asset=>{
  requests.push(asset.path);
  if(fail.has(asset.path))throw Error('offline');
  return {} as HTMLImageElement;
 });
 return {events,textures,requests,fail,theme};
}
test('one missing door frame keeps its whole train Classic until a successful retry',async()=>{
 const {theme,fail,requests}=harness();
 const car='economy_green_gold_open',engine='loco_green_gold_right';
 fail.add(manifest.green_gold.economy_green_gold_door2.path);
 theme.sync('classic');
 assert.equal(requests.length,0);
 theme.sync('refined');
 await setImmediate();
 for(const key of [car,engine,'theme2_southM','freight_green_gold'])assert.equal(theme.key(key),key);
 assert.equal(theme.key('theme1_southM'),'refined:theme1_southM');
 assert.equal(theme.key('loco_red_cream_right'),'refined:loco_red_cream_right');
 fail.clear();
 theme.sync('classic');
 assert.equal(theme.key('theme1_southM'),'theme1_southM');
 theme.sync('refined');
 await setImmediate();
 assert.equal(theme.key(car),'refined:'+car);
 assert.equal(theme.scale(theme.key(engine)),.25);
 theme.sync('classic');
 assert.equal(theme.scale(theme.key(engine)),1);
 assert.equal(requests.filter(path=>path===manifest.platform.theme1_southM.path).length,1);
});

test('late image loads respect the latest selection and scene shutdown',async()=>{
 const {theme,requests}=harness();
 theme.sync('refined');
 theme.sync('classic');
 await setImmediate();
 const count=requests.length;
 assert.equal(theme.key('theme1_canopyM'),'theme1_canopyM');
 theme.sync('refined');
 assert.equal(theme.key('theme1_canopyM'),'refined:theme1_canopyM');
 assert.equal(requests.length,count);
 const other=harness();
 other.theme.sync('refined');
 other.events.emit('shutdown');
 await setImmediate();
 assert.equal(other.textures.size,0);
});
