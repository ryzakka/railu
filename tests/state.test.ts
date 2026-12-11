import {test} from 'node:test';import assert from 'node:assert/strict';import {fresh,build,move,remove,advance,clock} from '../src/state.ts';
test('12 minutes per day, pause',()=>{const s=fresh();const n=s.minute;advance(s,720,1);assert.equal(s.minute-n,1440);advance(s,30,0);assert.equal(s.minute-n,1440);assert.equal(clock(s).day,2)});
test('building charges once and blocks overlap',()=>{const s=fresh();assert.equal(build(s,'bench',30,13),true);assert.equal(s.money,11920);assert.equal(build(s,'bench',31,13),false);assert.equal(s.money,11920);assert.equal(build(s,'bench',0,0),false)});
test('move free and demolish no refund',()=>{const s=fresh();const n=s.money;assert.equal(move(s,1,50,12),true);assert.equal(s.money,n);remove(s,1);assert.equal(s.money,n);assert.equal(s.items.some(i=>i.id===1),false)});
test('insufficient funds',()=>{const s=fresh();s.money=0;assert.equal(build(s,'lamp',30,13),false)});
