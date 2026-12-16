import test from 'node:test';
import assert from 'node:assert/strict';
import {carCapacity,type Car} from '../src/railway.ts';
import {transitDoors} from '../src/coach-layout.ts';
import {coachPanes,occupiedPanes,vergePlan} from '../src/station-life.ts';
import {activityPoses,gestureFrame,gestureFrames} from '../src/refined-poses.ts';

test('gardens stay below every built lane and inside the station bounds',()=>{
 const width=84*16,height=38*16;
 for(const row of [25,30,35]){
  const patches=vergePlan(row,width,height,16);
  assert.ok(patches.length>0);
  for(const p of patches){
   assert.ok(p.x-p.w/2>=0&&p.x+p.w/2<=width);
   assert.ok(p.y-p.h>=(row+2)*16&&p.y<=height);
   if(row===35)assert.ok(p.kind>=6&&p.h<=10);
  }
 }
 assert.deepEqual(vergePlan(36,width,height,16),[]);
});

test('coach lights stay on the glass, leaving transit doors and freight clear',()=>{
 for(const kind of Object.keys(carCapacity) as Car[]){
  const panes=coachPanes(kind);
  if(carCapacity[kind])assert.ok(panes.length>0,kind);
  else if(kind!=='dining'&&kind!=='dome_lounge')assert.equal(panes.length,0,kind);
  for(const p of panes){
   assert.ok(p.w>0&&p.h>0&&p.x>=0&&p.y>=0&&p.x+p.w<=192&&p.y+p.h<=44,kind);
   for(const x of transitDoors[kind]??[])assert.ok((p.x+p.w)*4<=x||p.x*4>=x+102,kind);
  }
 }
 assert.equal(coachPanes('economy').length,8);
 assert.equal(coachPanes('double_deck').length,16);
 assert.equal(new Set(coachPanes('double_deck').map(p=>p.y)).size,2);
});

test('silhouettes fill steadily as passengers board without exceeding occupancy',()=>{
 const cars:Car[]=['business','freight','dining','economy','double_deck'];
 assert.deepEqual(occupiedPanes([],5),[]);
 assert.deepEqual(occupiedPanes(['baggage','dining'],20),[0,0]);
 let previous=[0,0,0,0,0];
 for(let boarded=0;boarded<=250;boarded++){
  const occupied=occupiedPanes(cars,boarded);
  assert.ok(occupied.reduce((a,b)=>a+b,0)<=boarded);
  occupied.forEach((count,i)=>{
   assert.ok(count>=previous[i]&&count<=coachPanes(cars[i]).length);
   if(!carCapacity[cars[i]])assert.equal(count,0);
  });
  previous=occupied;
 }
 assert.deepEqual(previous,[7,0,0,8,16]);
});

test('resting gestures follow each actor clock without replacing movement or work',()=>{
 const base='p_casual_man_idle_south_0';
 assert.equal(gestureFrame(base,0,0),'p_casual_man_idle_south_1');
 assert.equal(gestureFrame(base,1,0),base);
 for(const group of ['p_casual_man','employee_porter']){
  const frames=gestureFrames(group,500);
  assert.equal(frames.length,group.startsWith('p_')?24+activityPoses.length*8:32);
  for(const frame of frames){
   if([...activityPoses,'duty','break'].some(pose=>frame.name.startsWith(group+'_'+pose+'_')))continue;
   const key=frame.name.slice(0,-1)+'0';
   const elapsed=frame.name.endsWith('_1')?50:2150;
   assert.equal(gestureFrame(key,0,elapsed),frame.name);
   assert.equal(gestureFrame(key,0,elapsed+3800),frame.name);
  }
 }
 for(const key of ['p_casual_man_walk_south_0','employee_porter_work_north_0','p_casual_man_sit_east_1']){
  assert.equal(gestureFrame(key,0,0),key);
 }
});
