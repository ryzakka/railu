import {catalog} from '../src/catalog.ts';
import {variants,variantKey} from '../src/asset-variants.ts';
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {EventEmitter} from 'node:events';
import {setImmediate} from 'node:timers/promises';
import {clockHands,refinedRoof} from '../src/refined-architecture.ts';
import {GraphicsTheme,refinedPath} from '../src/graphics-theme.ts';
import {normalizePreferences} from '../src/experience.ts';
import {rollingTexture} from '../src/rolling-visuals.ts';
import depot from '../public/assets/Rail_U_Depot_Kit_V1/frames.json' with {type:'json'};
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
  if(key==='meadow'||key==='ballastEdge'){
   assert.deepEqual([w,h],[512,key==='meadow'?512:52]);
   continue;
  }
  if(key.startsWith('town_')){
   assert.deepEqual([w,h],[288,288]);
   continue;
  }
  if(key.startsWith('yard_')){
   if(key.startsWith('yard_building'))assert.deepEqual([w,h],[384,375]);
   else{
    const {frame}=depot.frames[key.slice(5) as keyof typeof depot.frames];
    assert.deepEqual([w/4,h/4],[frame.w,frame.h]);
   }
   continue;
  }
  if(key.startsWith('country_')){
   assert.deepEqual([w,h],[448,332]);
   continue;
  }
  if(key.startsWith('district_house')){
   assert.deepEqual([w,h],[384,360]);
   continue;
  }
  if(key.startsWith('life_')){
   if(key.startsWith('life_cat'))assert.deepEqual([w,h],[112,80]);
   else if(key==='life_glow')assert.deepEqual([w,h],[128,128]);
   else assert.ok(key.startsWith('life_garden')&&w===512&&h>0,key);
   continue;
  }
  // The clock gable is an overlay on a procedural roof, with no Classic sprite.
  if(key.endsWith('_roofClock')){
   assert.deepEqual([w/4,h/4],[228,120]);
   continue;
  }
  const classicKey=key.replace(/^road_roof_/,'road_car_');
  const original=assets[classicKey as keyof typeof assets];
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
test('scenery loads atomically, retries on reselection and stays hidden in Classic',async()=>{
 const {theme,fail,requests}=harness();
 theme.sync('classic');
 assert.deepEqual(requests,[]);
 fail.add(manifest.verge.life_cat3.path);
 theme.sync('refined');
 await setImmediate();
 assert.equal(theme.active('verge'),false);
 assert.equal(theme.active('hall'),true);
 assert.equal(theme.key('life_garden1'),'life_garden1');
 fail.clear();
 theme.sync('classic');
 theme.sync('refined');
 await setImmediate();
 assert.equal(theme.active('verge'),true);
 assert.equal(theme.key('life_garden1'),'refined:life_garden1');
 theme.sync('classic');
 assert.equal(theme.active('verge'),false);
});

test('a missing district facade leaves the hall and gardens intact and retries separately',async()=>{
 const {theme,fail,requests}=harness();
 const path=manifest.district.district_house3.path;
 fail.add(path);
 theme.sync('refined');
 await setImmediate();
 assert.equal(theme.active('district'),false);
 assert.equal(theme.active('hall'),true);
 assert.equal(theme.active('verge'),true);
 fail.clear();
 theme.sync('classic');
 theme.sync('refined');
 await setImmediate();
 assert.equal(theme.active('district'),true);
 assert.equal(theme.key('district_house3'),'refined:district_house3');
 theme.sync('classic');
 assert.equal(theme.active('district'),false);
 theme.sync('refined');
 assert.equal(theme.active('district'),true);
 assert.equal(requests.filter(p=>p===path).length,2);
 assert.equal(requests.filter(p=>p===manifest.verge.life_cat3.path).length,1);
});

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

test('a missing shutter keeps both shop states and extensions Classic independently of the hall',async()=>{
 const {fail,theme}=harness();
 fail.add(manifest.market.theme1_market_closed.path);
 theme.sync('refined');
 await setImmediate();
 assert.equal(theme.active('market'),false);
 for(const k of Object.keys(manifest.market))assert.equal(theme.key(k),k);
 for(const k of ['theme1_floor','theme1_roofClock','theme1_lamp_off','theme1_cafe_closed','theme1_module_cafe_left']){
  assert.equal(theme.key(k),'refined:'+k);
 }
 assert.equal(theme.active('hall'),true);
 theme.sync('classic');
 assert.equal(theme.active('hall'),false);
 assert.equal(theme.key('theme1_floor'),'theme1_floor');
});

test('day/night lamps and opening shops keep logical scale on texture swaps',async()=>{
 const {theme}=harness();
 theme.sync('refined');
 await setImmediate();
 const image={
  texture:{key:'theme1_lamp_off'},scale:1,
  setTexture(key:string){this.texture.key=key;return this;},
  setScale(value:number){this.scale=value;return this;},
 };
 const apply=(key:string)=>theme.apply(image as unknown as import('phaser').GameObjects.Image,key);
 for(const key of ['theme1_lamp_off','theme1_lamp','theme1_market','theme1_market_closed']){
  apply(key);
  assert.equal(image.texture.key,'refined:'+key);
  assert.equal(image.scale,.25);
 }
 apply('theme2_market');
 assert.equal(image.texture.key,'refined:theme1_market');
 assert.equal(image.scale,.25);
 theme.sync('classic');
 apply('theme1_market');
 assert.equal(image.texture.key,'theme1_market');
 assert.equal(image.scale,1);
});

test('wall and gable clocks follow displayed game minutes across midnight',()=>{
 assert.deepEqual(clockHands(1440),{hour:0,minute:0});
 assert.deepEqual(clockHands(390.9),clockHands(390));
 assert.equal(clockHands(360).hour,Math.PI);
 assert.ok(Math.abs(clockHands(390).minute-Math.PI)<1e-10);
 assert.ok(Math.abs(clockHands(390).hour-Math.PI*6.5/6)<1e-10);
});

test('edited one-tile roofs and annexes keep their panel details within the roof edges',()=>{
 for(const [width,height,main] of [[22,28,false],[54,92,false],[774,204,true]] as const){
  const graphics={
   fillStyle(){return this;},
   fillRect(x:number,y:number,w:number,h:number){
    assert.ok(w>0&&h>0);
    if(x===4&&y===(main?-15:7))return; // cast shadow
    assert.ok(x>=0&&y>=(main?-22:0)&&x+w<=width&&y+h<=height);
   },
  };
  refinedRoof(graphics as unknown as import('phaser').GameObjects.Graphics,0,0,width,height,main);
 }
});

test('every construction choice, extension and livery fits the same footprint at all six levels',()=>{
 const classic=assets as Record<string,string>;
 for(let level=1;level<=6;level++){
  const prefix='theme'+level+'_';
  const check=(name:string)=>{
   const key=classic[prefix+name]?prefix+name:name;
   const path=refinedPath(key);
   assert.ok(path,key);
   assert.deepEqual(dimensions(path).map(n=>n/4),dimensions(classic[key]),key);
  };
  for(const kind of Object.keys(catalog)){
   for(let i=0;i<=(variants[kind]?.length??0);i++)check(variantKey(kind,i));
  }
  for(const kind of ['cafe','market','bakery','restaurant','news','flower','souvenir']){
   for(const suffix of ['','_closed']){
    check(kind+suffix);
    for(const side of ['left','middle','right'])check('module_'+kind+'_'+side+suffix);
   }
  }
  for(const name of ['ticketGateOpen','bridge','wallClock','wallMap','wallSchedule','wallPoster','wallNotice','railSign','railMarker'])check(name);
 }
 for(const part of ['floor','roofClock','canopyM','southM','islandFitM']){
  const frames=Array.from({length:6},(_,i)=>readFileSync(new URL('../public/'+refinedPath('theme'+(i+1)+'_'+part),import.meta.url)).toString('base64'));
  assert.equal(new Set(frames).size,6,part);
 }
});

test('renovations load only the selected architecture and retain shared fixtures',async()=>{
 const {theme,requests}=harness();
 theme.sync('refined',3);
 await setImmediate();
 assert.equal(theme.key('theme3_floor'),'refined:theme3_floor');
 assert.equal(theme.key('theme3_bridge'),'refined:theme1_bridge');
 assert.equal(theme.key('theme3_lamp_off'),'refined:theme1_lamp_off');
 assert.ok(!requests.some(p=>/theme[12456]_floor\.png|bakery|fog_low|rain_light/.test(p)));
 theme.sync('refined',6);
 assert.equal(theme.key('theme6_roofClock'),'theme6_roofClock');
 await setImmediate();
 assert.equal(theme.key('theme6_roofClock'),'refined:theme6_roofClock');
 assert.equal(theme.key('theme6_canopyM'),'refined:theme6_canopyM');
 assert.equal(requests.filter(p=>p.includes('/theme1_bridge.')).length,1);
 theme.sync('classic',6);
 assert.equal(theme.key('theme6_bridge'),'theme6_bridge');
});

test('a missing shutter or rain frame fails locally and retries on theme reselection',async()=>{
 const {theme,fail,requests}=harness();
 const shutter=refinedPath('theme4_module_bakery_left_closed')!;
 const rain=refinedPath('fx_rain_light_04')!;
 fail.add(shutter);fail.add(rain);
 theme.sync('refined',4);
 const keys=['theme4_bakery','theme4_module_bakery_middle','fx_rain_light_00','fx_puddle_3'];
 for(const key of [...keys,'theme4_news','fx_fog_low_02','ticketGate'])theme.key(key);
 await setImmediate();
 for(const key of keys)assert.equal(theme.key(key),key);
 assert.equal(theme.key('fx_fog_low_02'),'refined:fx_fog_low_02');
 assert.equal(theme.key('theme4_news_closed'),'refined:theme1_news_closed');
 assert.equal(theme.key('ticketGateOpen'),'refined:ticketGateOpen');
 assert.equal(requests.filter(p=>p===rain).length,1);
 fail.clear();
 theme.sync('classic',4);theme.sync('refined',4);
 for(const key of keys)theme.key(key);
 await setImmediate();
 for(const key of keys)assert.ok(theme.key(key).startsWith('refined:'),key);
});

test('yard art loads together on demand and retries with a Classic workshop as fallback',async()=>{
 const {theme,fail,requests}=harness();
 const bad=manifest.yard.yard_rack.path;
 theme.sync('refined');
 await setImmediate();
 assert.ok(!requests.includes(bad));
 fail.add(bad);
 assert.equal(theme.key('yard_workshop'),'yard_workshop');
 await setImmediate();
 assert.equal(theme.active('yard'),false);
 assert.equal(theme.key('yard_workshop_roof'),'yard_workshop_roof');
 fail.clear();
 theme.sync('classic');
 theme.sync('refined');
 theme.key('yard_workshop');
 await setImmediate();
 assert.equal(theme.active('yard'),true);
 for(const key of Object.keys(manifest.yard))assert.equal(theme.key(key),'refined:'+key);
 theme.sync('classic');
 assert.equal(theme.active('yard'),false);
 assert.equal(theme.key('yard_workshop'),'yard_workshop');
});

test('every depot atlas frame, passenger bubble and activity icon has Refined artwork',()=>{
 for(const name of Object.keys(depot.frames))assert.ok(refinedPath('yard_'+name),name);
 const signs=Object.keys(assets).filter(k=>/^(activity_|bubble_)/.test(k));
 assert.deepEqual(Object.keys(manifest.signs).sort(),signs.sort());
});

test('countryside failures do not hide the depot or stop passenger feedback',async()=>{
 const {theme,fail,requests}=harness();
 const path=manifest.country.country_4.path;
 fail.add(path);
 theme.sync('refined');
 assert.ok(!requests.includes(path));
 theme.key('yard_workshop');
 theme.key('country_0');
 await setImmediate();
 assert.equal(theme.active('country'),false);
 assert.equal(theme.active('yard'),true);
 assert.equal(theme.key('bubble_delighted'),'refined:bubble_delighted');
 theme.sync('classic');
 assert.equal(theme.key('activity_bag'),'activity_bag');
 fail.clear();
 theme.sync('refined');
 theme.key('country_0');
 await setImmediate();
 assert.equal(theme.active('country'),true);
 assert.equal(theme.key('country_4'),'refined:country_4');
});

test('a missing ground texture preserves the underlying map until the next theme selection',async()=>{
 const {theme,fail}=harness();
 fail.add(manifest.landscape.meadow.path);
 theme.sync('refined');
 await setImmediate();
 assert.equal(theme.active('landscape'),false);
 assert.equal(theme.key('ballastEdge'),'ballastEdge');
 assert.equal(theme.active('hall'),true);
 fail.clear();
 theme.sync('classic');
 theme.sync('refined');
 await setImmediate();
 assert.equal(theme.active('landscape'),true);
 assert.equal(theme.key('meadow'),'refined:meadow');
 assert.equal(theme.key('ballastEdge'),'refined:ballastEdge');
});

test('miniature facades load together and fail independently from the original district and yard',async()=>{
 const {theme,fail,requests}=harness();
 const paths=Object.values(manifest.town).map(asset=>asset.path);
 assert.equal(paths.length,40);
 for(let i=0;i<=20;i++)assert.ok(paths.includes('./assets/refined/town_'+i+'.png'));
 assert.ok(paths.includes('./assets/refined/town_coffee.png'));
 theme.sync('classic');
 assert.equal(theme.key('town_1'),'town_1');
 assert.equal(requests.length,0);
 theme.sync('refined');
 assert.ok(!requests.some(path=>paths.includes(path)));
 fail.add(manifest.town.town_13.path);
 theme.key('town_0');
 theme.key('yard_workshop');
 await setImmediate();
 assert.ok(theme.active('district')&&theme.active('yard'));
 assert.equal(theme.active('town'),false);
 assert.equal(theme.key('town_1'),'town_1');
 fail.clear();
 theme.sync('classic');
 theme.sync('refined');
 theme.key('town_0');
 await setImmediate();
 for(const key of Object.keys(manifest.town))assert.equal(theme.key(key),'refined:'+key);
 theme.sync('classic');
 assert.equal(theme.active('town'),false);
});
