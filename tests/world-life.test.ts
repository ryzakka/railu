import test from 'node:test';
import assert from 'node:assert/strict';
import {initialRail,buyFleet,tickRail,type Wallet} from '../src/railway.ts';
import {activateDepot,cancelAssembly,queueCare} from '../src/depot.ts';
import {wear,condition,careOffer} from '../src/unit-care.ts';

function garage(){
 const w:Wallet={money:100000,rail:initialRail(360)};
 w.rail.services=[];
 buyFleet(w,'Kenanga',['economy'],'green_gold');
 const d=activateDepot(w.rail),f=w.rail.fleet[0],u=w.rail.units![0];
 return {w,d,f,u};
}
test('maintenance follows the actual unit, cancels without charge and completes once after reload',()=>{
 const {w,f,d,u}=garage();
 const cash=w.money;
 assert.equal(queueCare(w,f.id,u.id),false);
 for(let i=0;i<16;i++)wear(w.rail,f.id,120);
 assert.equal(careOffer(u)?.kind,'service');
 assert.ok(queueCare(w,f.id,u.id));
 assert.ok(cancelAssembly(w.rail));
 assert.equal(w.money,cash);
 assert.ok(queueCare(w,f.id,u.id));
 tickRail(w,372);
 assert.ok(d.job?.care);
 const save=JSON.parse(JSON.stringify(w));
 tickRail(save,420);
 assert.equal(save.money,cash-85);
 assert.equal(condition(save.rail.units[0]).engine,100);
 assert.equal(condition(save.rail.units[1]).clean,36);
 assert.equal(condition(save.rail.units[0]).runs,16);
});
test('auto care preserves cash and never schedules an unattended job',()=>{
 const {w,d,f,u}=garage();
 for(let i=0;i<36;i++)wear(w.rail,f.id,120);
 assert.equal(careOffer(u)?.kind,'overhaul');
 d.automatic={[f.id]:true};
 w.money=1100;tickRail(w,420);assert.equal(d.job,undefined);
 w.money=2000;tickRail(w,480);assert.ok(d.job?.care);
 w.staff={employees:[]} as unknown as Wallet['staff'];
 tickRail(w,540);assert.equal(d.job,undefined);assert.equal(w.money,2000);
});
