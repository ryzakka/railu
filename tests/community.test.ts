import {test} from 'node:test';
import assert from 'node:assert/strict';
import {advance,build,freshGame,migrate} from '../src/state.ts';
import {beginTasks,acceptLetter,checkLetters,collectReward,collectAllRewards,availableRewards} from '../src/task-book.ts';
import {befriend,chat,choosePlan,community,keepsakes,orderHeritage,startOccasion,tickCommunity} from '../src/community.ts';
import {eventSpeed,timeGoalResult} from '../src/event-time.ts';
import {activateDepot} from '../src/depot.ts';
import {acceptOffer,refreshOffers} from '../src/regional.ts';

function station(){
 const s=freshGame();
 s.progress.campaign={completedStages:1};
 const book=beginTasks(s);
 checkLetters(s);
 return {s,book,c:community(book)};
}

test('the first train unlocks the invitation, which can be declined without a cost',()=>{
 const s=freshGame(),book=beginTasks(s);
 checkLetters(s);
 assert.equal(book.community?.event,undefined);
 s.progress.campaign={completedStages:1};
 checkLetters(s);
 const before=s.money;
 assert.equal(book.community?.event?.kind,'festival');
 assert.ok(!choosePlan(s,'help'));
 assert.ok(choosePlan(s,'pass'));
 assert.ok(!choosePlan(s,'rail'));
 assert.equal(book.pin,undefined);
 assert.equal(s.money,before);
});

test('the festival excludes the previous day, spans two dates, and banks the reward just once',()=>{
 const {s,book,c}=station();
 assert.ok(choosePlan(s,'rail'));
 assert.equal(book.pin,'event');
 s.rail.completed=10;
 tickCommunity(s);
 assert.equal(c.event?.value,0);
 s.minute=1440;
 startOccasion(s,s.minute);
 s.rail.completed++;
 tickCommunity(s);
 assert.equal(c.event?.value,1);
 const loaded=migrate(structuredClone(s))!;
 loaded.minute=3000;
 loaded.rail.completed+=2;
 loaded.rail.delayed++;
 tickCommunity(loaded);
 tickCommunity(loaded);
 const town=loaded.progress.book!.community!;
 assert.equal(town.event?.won,true);
 assert.equal(town.hearts.ratri,2);
 assert.deepEqual(town.stamps,['festival']);
 assert.equal(loaded.progress.book!.pin,undefined);
 loaded.minute=4320;
 tickCommunity(loaded);
 assert.equal(town.lastResult?.won,true);
 assert.equal(town.event?.kind,'trade');
 assert.equal(collectReward(loaded,'eventBonus'),260);
 assert.equal(collectReward(loaded,'eventBonus'),0);
});

test('skip to festival stops at midnight and preserves the same accounting as regular play',()=>{
 const {s}=station();
 choosePlan(s,'shop');
 const normal=structuredClone(s);
 const goal={kind:'occasion' as const,at:1440,deadline:1440};
 advance(s,25,eventSpeed,t=>{if(timeGoalResult(t,goal)==='occasion')return false;});
 advance(normal,540,1);
 assert.equal(s.minute,1440);
 assert.deepEqual(s,normal);
 assert.equal(s.progress.book?.community?.event?.value,0);
 advance(s,600,1);
 assert.equal(s.progress.book?.community?.event?.won,true);
 assert.equal(collectReward(s,'eventBonus'),190);
});

test('fog can prompt a recovery task, never paying for a late train or late completion',()=>{
 const {s,c}=station();
 s.minute=8*1440+380;
 s.progress.weather='fog';
 tickCommunity(s);
 assert.equal(c.event?.kind,'fog');
 assert.ok(choosePlan(s,'help'));
 s.rail.completed++;
 s.rail.delayed++;
 tickCommunity(s);
 assert.equal(c.event?.won,undefined);
 s.minute=9*1440;
 s.rail.completed++;
 tickCommunity(s);
 assert.equal(c.lastResult?.won,false);
 assert.equal(c.bonus,0);
});

test('letters and daily conversations leave distinct memories without repeated points',()=>{
 const {s,c}=station();
 assert.ok(chat(s,'ayu'));
 assert.ok(!chat(s,'ayu'));
 assert.ok(acceptLetter(s,'bench',true));
 assert.ok(build(s,'bench',44,17));
 checkLetters(s);
 assert.equal(collectReward(s,'bench'),100);
 assert.equal(collectReward(s,'bench'),0);
 assert.equal(c.hearts.ayu,3);
 for(let day=1;day<=3;day++){
  s.minute+=1440;
  assert.equal(chat(s,'ayu'),day<3);
 }
 assert.equal(c.hearts.ayu,5);
 assert.equal(c.chats.ayu?.chapter,3);
});

test('special steam engine needs stamps, friends, funds and depot space, with a single purchase',()=>{
 const {s,c,book}=station();
 activateDepot(s.rail);
 assert.ok(!orderHeritage(s));
 c.stamps=['trade','festival','holiday'];
 befriend(book,'ratri',3);
 assert.ok(!keepsakes(c).train);
 befriend(book,'intan',3);
 assert.ok(keepsakes(c).train);
 s.money=0;
 assert.ok(!orderHeritage(s));
 s.money=3000;
 s.rail.depot!.storage=0;
 assert.ok(!orderHeritage(s));
 s.rail.depot!.storage=2;
 assert.ok(orderHeritage(s));
 assert.equal(s.money,200);
 assert.equal(s.rail.units?.at(-1)?.id,c.specialUnit);
 assert.ok(!orderHeritage(s));
 assert.equal(s.rail.units?.length,1);
});

test('three distinct operating days cap the wage grant, even after a reload',()=>{
 const {s,book}=station();
 book.reopening={days:0,bonus:0,lastDay:-1,onTime:0};
 for(let day=0;day<6;day++){
  s.minute=day*1440+360;
  for(let trip=0;trip<3;trip++){
   s.rail.completed++;
   checkLetters(s);
  }
 }
 assert.equal(book.reopening.days,3);
 assert.equal(collectReward(s,'reopening'),450);
 assert.equal(collectReward(migrate(structuredClone(s))!,'reopening'),0);
});

test('an old festival contract no longer blocks the next festival',()=>{
 const {s}=station();
 s.minute=1440+360;
 refreshOffers(s,s.minute);
 const festival=()=>s.regional.offers.find(o=>o.specialEvent?.eventId==='festival');
 assert.ok(acceptOffer(s,festival()!.id));
 refreshOffers(s,s.minute);
 assert.ok(!festival());
 s.regional.contracts[0].status='completed';
 s.minute+=14*1440;
 refreshOffers(s,s.minute);
 assert.ok(festival());
});

test('successful events improve actual passenger outcomes without changing sales or counts',()=>{
 const {s,c}=station();
 const normal=structuredClone(s);
 c.event!.won=true;
 c.event!.from=s.minute;
 advance(s,370,1);
 advance(normal,370,1);
 assert.ok(s.passengers.completed>0);
 assert.equal(s.passengers.completed,normal.passengers.completed);
 assert.ok(s.passengers.satisfactionSum>normal.passengers.satisfactionSum);
 assert.equal(s.money,normal.money);
});

test('a cleanup request appears during a real litter spike on a quiet day',()=>{
 const {s,c}=station();
 s.minute=7*1440+630;
 s.staff.litter=Array.from({length:3},(_,id)=>({id,x:25+id,y:17}));
 tickCommunity(s);
 assert.equal(c.event?.kind,'litter');
 assert.ok(choosePlan(s,'help'));
 s.staff.cleaned+=3;
 tickCommunity(s);
 assert.equal(c.wins,1);
 assert.equal(c.hearts.bayu,2);
 assert.equal(collectReward(s,'eventBonus'),100);
});

test('claim all matches the displayed total and cannot double-pay a single or saved reward',()=>{
 const {s,book,c}=station();
 c.bonus=260;
 book.bank=35;
 s.passengers.boarded=100;
 book.letters.bench='ready';
 assert.equal(collectReward(s,'passengers25'),200);
 const before=s.money;
 const total=Array.from(availableRewards(s,book).values()).reduce((n,v)=>n+v,0);
 assert.ok(total>=260+35+500+100+1200);
 assert.equal(collectAllRewards(s),total);
 assert.equal(s.money,before+total);
 assert.equal(c.hearts.ayu,2);
 const loaded=migrate(structuredClone(s))!;
 assert.equal(collectAllRewards(loaded),0);
 assert.equal(collectReward(loaded,'eventBonus'),0);
 assert.equal(loaded.money,before+total);
});
