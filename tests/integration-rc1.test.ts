import {test} from 'node:test';import assert from 'node:assert/strict';
import {fresh,build,railCell} from '../src/state.ts';import {topology,findPath,entrance} from '../src/passengers.ts';import {buyLand} from '../src/progression.ts';import {addLane,setPlatform} from '../src/railway.ts';
test('side wall opens only on the purchased side, then routes connect',()=>{const s=fresh();assert.equal(topology(s).walkable({x:18,y:14}),false);assert.ok(buyLand(s,0));const nav=topology(s);assert.ok(nav.walkable({x:18,y:14}));assert.equal(nav.walkable({x:18,y:12}),false);assert.equal(nav.walkable({x:65,y:14}),false);assert.ok(findPath(nav,entrance,{x:15,y:14}));assert.equal(build(s,'bench',18,14),false);});
test('wall cells cannot be blocked, floors at entry allowed',()=>{const s=fresh();assert.equal(build(s,'bench',18,11),false);assert.equal(build(s,'lamp',30,20),false);assert.ok(build(s,'floor',40,9));});
test('each straight track reserves the same rows at the map ends and at the platform',()=>{
 const s=fresh();addLane(s);
 for(const x of [0,9,42,83]){
  assert.equal(railCell(s,x,30),true);
  assert.equal(railCell(s,x,31),true);
  assert.equal(railCell(s,x,29),false);
 }
});
test('short second platform connects to bridge without walking through empty left side',()=>{const s=fresh();addLane(s);setPlatform(s,2,32);const nav=topology(s);assert.equal(nav.walkable({x:20,y:28}),false);assert.ok(findPath(nav,entrance,{x:42,y:28}));});
