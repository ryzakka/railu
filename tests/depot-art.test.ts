import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {themes} from '../src/progression.ts';

const folder=new URL('../public/assets/Rail_U_Depot_Kit_V1/',import.meta.url);
const {frames,meta}=JSON.parse(readFileSync(new URL('frames.json',folder),'utf8'));

test('the depot atlas includes all map artwork in every station theme',()=>{
 for(const name of [
  'switch','switch_end','lead_turn','buffer','fence','service_ground','service_walk',
  'inspection_track','parking_marker','workshop','workshop_roof','rack','crates','cart','cabin',
 ]){
  const entry=frames[name];
  assert.ok(entry,name);
  const {x,y,w,h}=entry.frame;
  assert.ok(x>=0&&y>=0&&w>0&&h>0&&x+w<=meta.size.w&&y+h<=meta.size.h,name);
 }
 for(let level=1;level<=themes.length;level++){
  const png=readFileSync(new URL(`theme-${level}.png`,folder));
  assert.equal(png.toString('ascii',12,16),'IHDR');
  assert.equal(png.readUInt32BE(16),meta.size.w);
  assert.equal(png.readUInt32BE(20),meta.size.h);
 }
});
