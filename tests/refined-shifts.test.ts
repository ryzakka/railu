import test from 'node:test';
import assert from 'node:assert/strict';
import {staffGesture,gestureFrames} from '../src/refined-poses.ts';
import {staffAppearanceChoices,staffTexture} from '../src/staff-appearance.ts';
import {roles} from '../src/employees.ts';
import {counterProgress} from '../src/counter-life.ts';
import {yardBuildings,workshopLights} from '../src/yard-layout.ts';
import {depotLeadRow,depotSpine,depotStart} from '../src/depot.ts';

test('each uniform has a job gesture and a seated break in all directions',()=>{
 let count=0;
 for(const role of roles)for(const look of [undefined,...staffAppearanceChoices(role)]){
  const e={role,id:0,activity:'service',active:true,resting:false} as const;
  const group=staffTexture(role,look,'work','east',0).split('_work_')[0];
  const names=new Set(gestureFrames(group,0).map(f=>f.name));
  for(const dir of ['north','east','west','south']){
   const work=staffTexture(role,look,'work',dir,1);
   const sit=staffTexture(role,look,'sit',dir,0);
   for(const ms of [0,1550]){
    const duty=staffGesture(work,e,ms);
    const sip=staffGesture(sit,{...e,activity:'rest',resting:true},ms);
    assert.ok(names.has(duty)&&duty.includes('_duty_'+dir));
    assert.ok(names.has(sip)&&sip.includes('_break_'+dir));
    assert.equal(staffGesture(work,e,ms),duty);
   }
   assert.notEqual(staffGesture(work,e,0),staffGesture(work,e,1550));
   for(const pose of ['walk','carry','trolley']){
    const key=staffTexture(role,look,pose,dir,0);
    assert.equal(staffGesture(key,e,0),key);
   }
  }
  count++;
 }
 assert.equal(count,20);
});

test('patrol pauses to use the radio only on an active shift',()=>{
 const e={id:0,activity:'patrol',active:true,resting:false,role:'platform'} as const;
 const key='employee_platform_idle_north_0';
 assert.match(staffGesture(key,e,0),/_duty_/);
 assert.doesNotMatch(staffGesture(key,e,4000),/_duty_/);
 assert.doesNotMatch(staffGesture(key,{...e,active:false},0),/_duty_/);
 assert.doesNotMatch(staffGesture(key,{...e,resting:true},0),/_duty_/);
});

test('counter props require service and show the furthest sale at an open shop',()=>{
 const p={phase:'shop',shopId:2,serviceProgress:0,shopProgress:1} as const;
 const rows=[p,{...p,shopProgress:3},{...p,shopId:5},{...p,shopId:3,shopProgress:0},
  {...p,phase:'ticket' as const,counter:1,serviceProgress:2},
  {...p,phase:'wait' as const,shopId:4}];
 assert.deepEqual(counterProgress(rows,new Set([2,3,4])),new Map([[2,.75],[1,2/3]]));
 assert.equal(counterProgress([],new Set([2])).size,0);
});

test('the industrial strip clears all main lines, the yard lead and adjacent buildings',()=>{
 for(const lanes of [1,2,3]){
  const buildings=yardBuildings(lanes);
  assert.equal(new Set(buildings.map(b=>b.model)).size,6);
  let end=depotStart-5;
  for(const {x,y,size} of buildings){
   assert.ok(x-size/2>=end&&x+size/2<depotSpine-5);
   end=x+size/2;
   assert.ok(y+.5<depotLeadRow-1);
   for(let i=0;i<lanes;i++){
    const row=25+5*i;
    assert.ok(y+.5<row-1||y-size>=row+2);
   }
  }
 }
});

test('the workshop only runs hoists after the transfer and stops them on reduced motion',()=>{
 const job={ids:[1,2],name:'Pagi',remaining:8,total:16};
 assert.equal(workshopLights(undefined,0,true),undefined);
 assert.equal(workshopLights({...job,remaining:0},0,true),undefined);
 assert.equal(workshopLights({...job,remaining:12},750,true)?.assembling,false);
 const now=workshopLights(job,700,true);
 assert.deepEqual(now,{segments:5,assembling:true,phase:.25});
 assert.deepEqual(now,workshopLights(job,700,true));
 assert.equal(workshopLights(job,700,false)?.phase,0);
});
