import {test} from 'node:test';
import assert from 'node:assert/strict';
import {freshGame,build,migrate,advance} from '../src/state.ts';
import {acceptLetter,agenda,availableRewards,beginTasks,challenges,checkLetters,collectReward} from '../src/task-book.ts';
import {claim} from '../src/progression.ts';

test('a deferred request stays available, survives save and can be paid only once',()=>{
 const s=freshGame();
 const book=beginTasks(s);
 checkLetters(s);
 assert.deepEqual(book.letters,{bench:'new'});
 assert.equal(acceptLetter(s,'queue',true),false);
 assert.equal(acceptLetter(s,'bench',false),true);
 assert.equal(book.pin,undefined);
 assert.equal(book.letters.bench,'later');
 assert.ok(acceptLetter(s,'bench',true));
 assert.equal(collectReward(s,'bench'),0);
 assert.ok(build(s,'bench',44,17));
 checkLetters(s);
 assert.equal(book.letters.bench,'ready');
 const loaded=migrate(structuredClone(s))!;
 assert.equal(loaded.progress.book?.pin,'bench');
 const before=loaded.money;
 assert.equal(collectReward(loaded,'bench'),100);
 assert.equal(loaded.progress.book?.pin,undefined);
 assert.equal(collectReward(loaded,'bench'),0);
 assert.equal(loaded.money,before+100);
 assert.equal(acceptLetter(loaded,'bench',true),false);
 assert.equal(book.letters.bench,'ready');
});

test('new mail is staggered while completion can be detected during a paused build',()=>{
 const s=freshGame();
 const book=beginTasks(s);
 s.commerce.shops[2].stock.beans=0;
 checkLetters(s);
 assert.equal(book.letters.coffee,undefined);
 s.minute+=90;
 checkLetters(s);
 assert.equal(book.letters.coffee,'new');
 assert.ok(acceptLetter(s,'coffee',true));
 s.commerce.shops[2].stock.beans=2;
 checkLetters(s);
 s.commerce.shops[2].stock.beans=0;
 assert.equal(collectReward(s,'coffee'),140);
});

test('daily and weekly totals snapshot existing counters and bank unclaimed rewards across midnight',()=>{
 const s=freshGame();
 s.staff.cleaned=70;
 const book=beginTasks(s);
 const rows=challenges(s,book);
 assert.ok(rows.filter(row=>row.kind==='daily').length<=3);
 assert.ok(rows.every(row=>row.value===0));
 const daily=rows.find(r=>r.kind==='daily'&&r.task.metric==='clean')!;
 const weekly=rows.find(r=>r.kind==='weekly'&&r.task.metric==='clean')!;
 book.pin=daily.id;
 s.staff.cleaned+=weekly.task.target;
 assert.equal(availableRewards(s,book).get(weekly.id),120);
 s.minute=1440;
 beginTasks(s);
 assert.equal(book.pin,undefined);
 assert.equal(book.bank,35);
 assert.equal(collectReward(s,daily.id),0);
 assert.equal(availableRewards(s,book).get(weekly.id),120);
 s.minute=7*1440;
 beginTasks(s);
 assert.equal(collectReward(s,'bank'),155);
 assert.equal(collectReward(s,'bank'),0);
 assert.equal(collectReward(s,weekly.id),0);
});

test('a long simulation crosses midnight once and excludes already collected daily rewards',()=>{
 const s=freshGame();
 const book=beginTasks(s);
 const daily=challenges(s,book).find(r=>r.kind==='daily'&&r.task.metric==='clean')!;
 s.staff.cleaned+=daily.task.target;
 assert.equal(collectReward(s,daily.id),35);
 advance(s,109,5);
 assert.equal(book.daily.index,1);
 assert.equal(book.weekly.index,0);
 assert.ok(book.bank<=35);
 assert.equal(agenda(s)[0].day,2);
 assert.equal(agenda(s)[0].event?.id,'festival');
});

test('a legacy save with no scheduling or shops does not get unreachable passenger or shop tasks',()=>{
 const s=freshGame();
 s.commerce.shops={};
 s.staff.employees=[];
 const book=beginTasks(s);
 assert.deepEqual(challenges(s,book),[]);
 assert.equal(collectReward(s,'firstDeparture'),0);
 s.progress.campaign={completedStages:1};
 assert.equal(collectReward(s,'firstDeparture'),500);
 assert.equal(collectReward(s,'firstDeparture'),0);
});

test('the medal album and existing mission panel share claims',()=>{
 const s=freshGame();
 beginTasks(s);
 s.passengers.boarded=100;
 assert.equal(collectReward(s,'passengers25'),200);
 assert.equal(claim(s,'passengers25'),false);
 assert.ok(claim(s,'first'));
 assert.equal(collectReward(s,'first'),0);
});
