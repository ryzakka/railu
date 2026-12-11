import test from 'node:test';
import assert from 'node:assert/strict';
import {campaignChapters} from '../src/progression.ts';
import {campaignActionRoute,campaignTasks} from '../src/game-flow.ts';
import {hubs} from '../src/navigation.ts';
import {freshGame} from '../src/state.ts';

test('RC11.2 every campaign objective opens an existing game destination',()=>{
 const routes=new Set(Object.values(hubs).flatMap(h=>h.tasks.map(task=>task.id)));
 for(const chapter of campaignChapters)for(const objective of chapter.objectives){
  const route=campaignActionRoute(objective.id);
  assert.ok(routes.has(route),`${objective.id} routes to missing destination ${route}`);
 }
});

test('RC11.2 campaign guide exposes only current chapter objectives with direct routes',()=>{
 const tasks=campaignTasks(freshGame());
 assert.deepEqual(tasks.map(task=>task.id),['contract','first-trip']);
 assert.deepEqual(tasks.map(task=>task.route),['region:1','rail:schedule']);
 assert.ok(tasks.every(task=>!task.done&&task.labelId&&task.labelEn));
});
