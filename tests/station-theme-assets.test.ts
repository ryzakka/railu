import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync,readFileSync} from 'node:fs';
import {wallFixtures} from '../src/scene-detail.ts';

const manifest=JSON.parse(readFileSync(new URL('../src/assets.json',import.meta.url),'utf8'));
test('each renovation level has a distinct hall rug and notice board',()=>{
 assert.ok(wallFixtures.some(f=>f.key==='wallNotice'));
 for(const fixture of ['hallRug','wallNotice']){
  const paths=new Set<string>();
  for(let level=1;level<=6;level++){
   const key='theme'+level+'_'+fixture;
   const path=manifest[key];
   assert.ok(path,key);
   assert.ok(existsSync(new URL('../public/'+path,import.meta.url)),key);
   paths.add(path);
  }
  assert.equal(paths.size,6);
 }
});
