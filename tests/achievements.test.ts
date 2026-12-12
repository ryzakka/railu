import assert from 'node:assert/strict';
import test from 'node:test';
import {claim,missions} from '../src/progression.ts';
import {freshGame,migrate} from '../src/state.ts';

test('new achievements offer distinct milestones without repeating rewards from existing saves',()=>{
 assert.equal(missions.length,26);
 assert.equal(new Set(missions.map(m=>m.id)).size,missions.length);
 const original=freshGame('Embun');
 original.progress.claimed.push('first','retail100');
 original.passengers.boarded=100;
 original.commerce.sold.water=110;
 const s=migrate(structuredClone(original))!;
 const money=s.money;
 assert.equal(claim(s,'first'),false);
 assert.equal(claim(s,'retail100'),false);
 assert.equal(claim(s,'retail500'),false);
 assert.ok(claim(s,'passengers25'));
 assert.ok(claim(s,'retail25'));
 const loaded=migrate(structuredClone(s))!;
 assert.equal(loaded.money,money+450);
 assert.equal(claim(loaded,'passengers25'),false);
 assert.equal(claim(loaded,'retail25'),false);
});

test('facility achievements use recorded visits, including all sizes of lockers',()=>{
 const s=freshGame('Embun');
 assert.equal(claim(s,'locker20'),false);
 s.staff.facilityUses={lockerDecor:20,lounge:14};
 assert.ok(claim(s,'locker20'));
 assert.equal(claim(s,'lounge15'),false);
 s.staff.facilityUses.lounge++;
 assert.ok(claim(s,'lounge15'));
});
