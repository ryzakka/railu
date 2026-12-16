import {test} from 'node:test';
import assert from 'node:assert/strict';
import {residentPose,solarAngle,townFacade} from '../src/miniature-layout.ts';
import {neighbourhood} from '../src/diorama-layout.ts';
import {gestureFrame,gestureFrames} from '../src/refined-poses.ts';
import {refinedPath} from '../src/graphics-theme.ts';
import actors from '../src/actor-atlases.json' with {type:'json'};

test('districts evolve across six levels, retaining road and purchased plots',()=>{
 const layouts=new Set<string>();
 for(let level=1;level<=6;level++){
  layouts.add(Array.from({length:8},(_,i)=>townFacade(level,i,144,160).model).join(','));
  for(const land of [[],[0],[0,1],[2],[2,3],[0,1,2,3]]){
   for(const house of neighbourhood(level,land)){
    const plot=(house.x>42?2:0)+(house.y===18?1:0);
    const facade=townFacade(level,plot,house.size*16,(house.y-8)*16);
    assert.ok(refinedPath('town_'+facade.model));
    assert.ok(facade.size<=house.size*16);
    assert.ok(house.y*16-facade.height>=8*16);
   }
  }
 }
 assert.equal(layouts.size,6);
 assert.equal(townFacade(1,0,144,90).model,0);
 assert.equal(townFacade(6,3,144,90).model,7);
});

test('shadows follow the sun and repeat on the next day',()=>{
 assert.ok(solarAngle(390).dx>0);
 assert.ok(solarAngle(1035).dx<0);
 assert.ok(solarAngle(390).dy>solarAngle(720).dy);
 assert.equal(solarAngle(20).strength,0);
 assert.deepEqual(solarAngle(390),solarAngle(390+1440));
});

test('residents walk both directions, stop at shops, and use existing atlas frames',()=>{
 const keys=new Set(Object.keys(actors));
 const directions=new Set<string>();
 for(let i=0;i<10;i++)for(let t=0;t<38000;t+=123){
  const pose=residentPose(i,t);
  assert.ok(pose.position>=0&&pose.position<=1);
  directions.add(pose.dir);
  const group=i%2?'p_casual_woman':'p_casual_man';
  assert.ok(keys.has([group,pose.action,pose.dir,pose.frame].join('_')));
 }
 assert.deepEqual(directions,new Set(['east','west','north']));
 assert.deepEqual(residentPose(0,38000),residentPose(0,0));
});

test('paper, departure wave and watch use different gestures without replacing a walking pose',()=>{
 const group='p_casual_man',frames=new Set(gestureFrames(group,0).map(f=>f.name));
 const person={appearance:'casual_man',phase:'wait',serviceProgress:0} as const;
 for(const dir of ['north','south','east','west']){
  const idle=group+'_idle_'+dir+'_0',walk=group+'_walk_'+dir+'_0';
  const seated=group+'_sit_'+dir+'_0';
  const late={...person,phase:'platform',late:true} as const;
  for(const [key,action] of [
   [gestureFrame(seated,0,0,person),'paper'],
   [gestureFrame(idle,0,0,{...person,phase:'exit',farewell:true}),'wave'],
   [gestureFrame(idle,0,0,late),'clock'],
  ]){
   assert.ok(frames.has(key)&&key.includes('_'+action+'_'+dir));
  }
  assert.equal(gestureFrame(walk,0,0,late),walk);
  assert.equal(gestureFrame(seated,0,0,{...person,phase:'dining'}),group+'_meal_'+dir+'_2');
 }
});
