import test from 'node:test';
import assert from 'node:assert/strict';
import {windowProjection,neighbourhood,platformDecor,boardingMarks} from '../src/diorama-layout.ts';
import {parcels} from '../src/progression.ts';
import {bridgeX} from '../src/passengers.ts';
import {initialRail,platformStart,platformLengthLimit,type Trip} from '../src/railway.ts';
import {doorTargets} from '../src/living-motion.ts';
import {gestureFrame,gestureFrames} from '../src/refined-poses.ts';
import {refinedRoof} from '../src/refined-architecture.ts';

test('district buildings leave the station and every purchased parcel free',()=>{
 const styles=new Set<number>();
 for(let level=1;level<=6;level++)for(let mask=0;mask<64;mask++){
  const land=parcels.map((_,i)=>i).filter(i=>mask&(1<<i));
  const houses=neighbourhood(level,land);
  for(const {x,y,size,model} of houses){
   const left=x-size/2,right=x+size/2;
   assert.ok(left>=0&&right<=84&&y-size>=8&&y+1<22);
   assert.ok(right<=18||left>=66);
   for(const id of land){
    const p=parcels[id];
    assert.ok(right<=p.x||left>=p.x+p.w);
   }
   assert.ok(houses.every(h=>h.x===x||Math.abs(h.x-x)>=(h.size+size)/2));
   styles.add(model);
  }
 }
 assert.equal(styles.size,6);
});

test('platform clocks and planters respect shifts, short platforms, crossings and furniture',()=>{
 for(const offset of [-4,-2,0,2,4])for(let platform=0;platform<=platformLengthLimit(offset);platform+=4){
  const lane={id:2,row:30,platform,offset};
  const start=platformStart(lane),end=start+platform;
  const fixtures=platformDecor(lane,[{x:49,y:28}]);
  for(const f of fixtures){
   assert.ok(f.x>=start+3&&f.x<=end-3);
   for(const x of [bridgeX+.5,49.5,start+3.5,end-2.5,42+offset,41])assert.ok(Math.abs(f.x-x)>=2.5);
  }
  assert.ok(fixtures.filter(f=>f.kind==='clock').length<=1);
  assert.ok(!platformDecor({...lane,usage:'cargo'},[]).some(f=>f.kind==='flowers'));
 }
});

test('boarding marks follow the actual doors and never guide passengers into freight',()=>{
 const rail=initialRail(360),lane=rail.lanes[0];
 for(const direction of ['east','west'] as const){
  const trip={phase:'stopped',lane:lane.id,service:{...rail.services[0],direction,pass:false,cars:['economy','commuter','freight']}} as Trip;
  const marks=boardingMarks(trip,lane);
  assert.ok(marks.length>=5);
  assert.deepEqual(marks,doorTargets(trip,lane).map(p=>p.x+.5));
  assert.deepEqual(boardingMarks({...trip,phase:'leaving'},lane),[]);
  assert.deepEqual(boardingMarks({...trip,lane:2},lane),[]);
  assert.deepEqual(boardingMarks(trip,{...lane,usage:'cargo'}),[]);
  assert.deepEqual(boardingMarks(trip,{...lane,platform:0}),[]);
  assert.deepEqual(boardingMarks({...trip,service:{...trip.service,pass:true}},lane),[]);
 }
});

test('passenger props track the current activity, direction and paused scene clock',()=>{
 const group='p_tourist_man';
 const base={appearance:'tourist_man',serviceProgress:0,phase:'wait'} as const;
 for(const dir of ['north','east','south','west']){
  for(const [pose,activity,person] of [
   ['sit','meal',{...base,phase:'dining'}],
   ['queue','purchase',{...base,phase:'shop',shopProgress:1}],
   ['idle','luggage',{...base,phase:'facility',visit:{id:7,kind:'lockerSmall',slot:0,progress:1}}],
   ['idle','photo',base],
   ['idle','watch',{...base,phase:'platform',appearance:'casual_man'}],
  ] as const){
   const actor='p_'+person.appearance;
   const names=new Set(gestureFrames(actor,0).map(f=>f.name));
   const key=actor+'_'+pose+'_'+dir+'_0';
   const a=gestureFrame(key,0,0,person);
   assert.ok(names.has(a)&&a.includes('_'+activity+'_'),a);
   assert.equal(gestureFrame(key,0,0,person),a);
   const walk=actor+'_walk_'+dir+'_0';
   assert.equal(gestureFrame(walk,0,0,person),walk);
  }
 }
 const queue=group+'_queue_east_0';
 assert.equal(gestureFrame(queue,0,800,{...base,phase:'shop',shopProgress:0}),queue);
 assert.equal(gestureFrame(queue,0,400,{...base,phase:'ticket',serviceProgress:1}),group+'_queue_east_2');
 assert.equal(gestureFrame(group+'_idle_south_0',0,800,{...base,phase:'dining'}),group+'_idle_south_0');
});

test('all six main roof profiles have distinct geometry and stay within the footprint',()=>{
 const shapes=new Set<string>();
 for(let level=1;level<=6;level++){
  const rects:number[][]=[];
  const graphics={
   fillStyle(){return this;},
   fillRect(x:number,y:number,w:number,h:number){
    if(x===4&&y===-15)return;
    assert.ok(w>0&&h>0&&x>=0&&y>=-22&&x+w<=774&&y+h<=204);
    rects.push([x,y,w,h]);
   },
  };
  refinedRoof(graphics as unknown as import('phaser').GameObjects.Graphics,0,0,774,204,true,level);
  shapes.add(JSON.stringify(rects));
 }
 assert.equal(shapes.size,6);
});

test('hall reflections reverse after noon, repeat each day and stay fixed with motion off',()=>{
 const noon=windowProjection(720,true);
 assert.equal(noon.dx,0);
 for(let minute=360;minute<=720;minute++){
  const am=windowProjection(minute,true);
  const pm=windowProjection(1440-minute,true);
  assert.ok(am.dx===-pm.dx&&am.dy===pm.dy);
  assert.ok(Number.isInteger(am.dx)&&Number.isInteger(am.dy));
  assert.ok(am.dy>=noon.dy&&3*am.dy<10*16);
  assert.deepEqual(am,windowProjection(minute+1440,true));
  assert.deepEqual(windowProjection(minute,false),noon);
 }
 assert.ok(windowProjection(360,true).dy>noon.dy);
});
