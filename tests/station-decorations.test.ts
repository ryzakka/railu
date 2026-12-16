import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync,readFileSync} from 'node:fs';
import {catalog,decorations,type Kind} from '../src/catalog.ts';
import {build,freshGame,migrate,move,remove,valid} from '../src/state.ts';
import {topology} from '../src/passengers.ts';
import {constructionGroup} from '../src/navigation.ts';
import {variantKey} from '../src/asset-variants.ts';

const manifest=JSON.parse(readFileSync(new URL('../src/assets.json',import.meta.url),'utf8')) as Record<string,string>;
const placements=[
 ['flowerBox',34,13],['stationFountain',43,14],['stationBunting',36,18],
 ['heritageDisplay',46,18],['luggageTrolley',49,15],['suitcaseDisplay',51,15],
] as const satisfies readonly (readonly [Kind,number,number])[];

test('all decoration choices point to actual sprites in the construction catalog',()=>{
 for(const [kind] of placements){
  assert.equal(constructionGroup(kind),'decorations');
  const looks=decorations[kind].looks;
  for(let variant=0;variant<Math.max(1,looks.length);variant++){
   const key=variantKey(kind,variant);
   if(variant)assert.notEqual(key,kind);
   const url=manifest[key];
   assert.ok(url,'Missing texture key '+key);
   assert.ok(existsSync(new URL('../public/'+url,import.meta.url)),'Missing sprite '+url);
  }
 }
});

test('decorations can be built, moved and removed while preserving the chosen look on reload',()=>{
 const s=freshGame();
 const balance=s.money;
 for(const [kind,x,y] of placements)assert.ok(build(s,kind,x,y));
 assert.equal(s.money,balance-placements.reduce((sum,[kind])=>sum+catalog[kind].cost,0));
 const fountain=s.items.find(i=>i.kind==='stationFountain')!;
 assert.equal(topology(s).walkable({x:fountain.x+1,y:fountain.y+1}),false);
 fountain.variant=1;
 const restored=migrate(structuredClone(s))!;
 assert.deepEqual(restored.items.find(i=>i.id===fountain.id),fountain);
 assert.ok(move(restored,fountain.id,52,14));
 assert.equal(topology(restored).walkable({x:52,y:14}),false);
 assert.ok(remove(restored,fountain.id));
 assert.equal(topology(restored).walkable({x:52,y:14}),true);
});

test('decoration placement rejects occupied walkway cells, rail and existing fixtures',()=>{
 const s=freshGame();
 const worker=s.staff.employees[0];
 worker.pos={x:43,y:14};
 assert.equal(valid(s,'stationFountain',43,14),false);
 assert.equal(valid(s,'flowerBox',42,25),false);
 const counter=s.items.find(item=>item.kind==='ticket')!;
 assert.equal(valid(s,'luggageTrolley',counter.x,counter.y),false);
 assert.equal(valid(s,'stationBunting',40,21),false);
});
