import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync,readFileSync} from 'node:fs';
import {standingLampShowsGlow,standingLampTexture} from '../src/facility-lighting.ts';
import {lightingAt} from '../src/atmosphere.ts';

const manifest=JSON.parse(readFileSync(new URL('../src/assets.json',import.meta.url),'utf8'));

test('all six station themes have on and off art for each standing lamp look',()=>{
 for(let level=1;level<=6;level++)for(const variant of [undefined,1,2,3]){
  const day=standingLampTexture(level,variant,standingLampShowsGlow(lightingAt(12*60).night,true));
  const night=standingLampTexture(level,variant,standingLampShowsGlow(lightingAt(23*60).night,true));
  assert.equal(day,night+'_off');
  for(const key of [day,night]){
   assert.ok(manifest[key],key);
   assert.ok(existsSync(new URL('../public/'+manifest[key],import.meta.url)),key);
  }
  assert.equal(standingLampTexture(level,variant,standingLampShowsGlow(lightingAt(23*60).night,false)),day);
 }
});
