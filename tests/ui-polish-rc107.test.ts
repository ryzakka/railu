import {test} from 'node:test';
import assert from 'node:assert/strict';
import {freshGame} from '../src/state.ts';
import {tutorialTasks} from '../src/game-flow.ts';
import {tutorialSteps} from '../src/experience.ts';

test('manager guide follows the main campaign and keeps freight optional',()=>{
 assert.equal(tutorialSteps.length,10);
 assert.match(tutorialSteps[3].id[0],/kontrak/i);
 assert.match(tutorialSteps[7].id[0],/operator mandiri/i);
 assert.match(tutorialSteps[8].id[1],/tidak wajib/i);
 assert.match(tutorialSteps[9].id[1],/pendapatan dan biaya/i);
});

test('the guide shows only the current campaign chapter, not unrelated parallel chores',()=>{
 const tasks=tutorialTasks(freshGame());
 assert.deepEqual(tasks.map(task=>task.id),['contract','first-trip']);
 assert.equal(tasks[0].route,'region:1');
 assert.equal(tasks[1].route,'rail:schedule');
 assert.ok(tasks.every(task=>!task.done));
});
