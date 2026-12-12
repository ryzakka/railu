import test from 'node:test';
import assert from 'node:assert/strict';
import {hubs,workspaceSections,constructionGroup,localized} from '../src/navigation.ts';
import {roofSections,roofPalette} from '../src/architecture-view.ts';
import {catalog,fresh} from '../src/state.ts';
import {parcels} from '../src/progression.ts';
test('RC9.7 each destination reachable by task hub exactly once',()=>{const routes=Object.values(hubs).flatMap(h=>h.tasks.map(t=>t.id));assert.equal(new Set(routes).size,routes.length);for(const id of ['rail:control','rail:schedule','rail:fleet','rail:depot','rail:assemble','rail:inventory','rail:infra','passenger:0','staff:0','staff:1','staff:2','commerce:shops','commerce:order','commerce:stock','commerce:finance','commerce:finance:bank','commerce:cargo','progress:0','progress:1','progress:2','progress:3','progress:5','progress:6','region:0','region:1','save','settings','tutorial','exit'])assert.ok(routes.includes(id),id);});
test('workspace groups keep contracts, cities, supplies and finance under their player tasks',()=>{
 assert.deepEqual(workspaceSections.office?.map(section=>section.route),['progress:0','region:1','region:0']);
 assert.deepEqual(workspaceSections.business?.map(section=>section.route),['commerce:shops','commerce:order','commerce:finance']);
 for(const route of ['commerce:order','commerce:stock','commerce:cargo','commerce:finance:bank']){
  assert.ok(hubs.business.tasks.some(task=>task.id===route));
 }
});
test('RC9.7 task labels localized and distinct within each hub',()=>{for(const hub of Object.values(hubs)){assert.equal(new Set(hub.tasks.map(t=>t.idName)).size,hub.tasks.length);assert.equal(new Set(hub.tasks.map(t=>t.enName)).size,hub.tasks.length);for(const t of hub.tasks)assert.ok(t.idHint&&t.enHint&&t.icon);}});
test('RC9.7 every construction kind assigned one user-facing category',()=>{for(const k of Object.keys(catalog))assert.ok(['architecture','furniture','service','shops','decorations'].includes(constructionGroup(k)),k);assert.equal(constructionGroup('ticket'),'service');assert.equal(constructionGroup('cafe'),'shops');assert.equal(constructionGroup('wallH'),'architecture');assert.equal(constructionGroup('bench'),'furniture');});
test('RC9.7 bilingual slash titles resolve in active language',()=>{assert.equal(localized('Loket efisien / Efficient tickets','id'),'Loket efisien');assert.equal(localized('Loket efisien / Efficient tickets','en'),'Efficient tickets');assert.equal(localized('A / B / C','id'),'A / B / C');});
test('RC9.7 roof covers main hall and only acquired side annexes',()=>{assert.deepEqual(roofSections([]),[{x:18,y:9,w:48,h:12,main:true}]);assert.deepEqual(roofSections([0,4,2,5,0]),[{x:18,y:9,w:48,h:12,main:true},parcels[0],parcels[2]]);});
test('RC9.7 roof plan presentation does not mutate save or parcel data',()=>{const s=fresh('Roof test');s.progress.land=[3,2,5];const before=JSON.stringify(s);const roofs=roofSections(s.progress.land);roofs[1].w=999;assert.equal(JSON.stringify(s),before);assert.equal(parcels[2].w,6);});
test('RC9.7 six distinct theme roof palettes',()=>{const colors=[1,2,3,4,5,6].map(n=>roofPalette(n).top);assert.equal(new Set(colors).size,6);assert.equal(roofPalette(0),roofPalette(1));assert.equal(roofPalette(9),roofPalette(6));});
