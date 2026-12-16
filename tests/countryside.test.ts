import test from 'node:test';
import assert from 'node:assert/strict';
import {countryPlots,riverLine,boatPose} from '../src/country-layout.ts';
import {yardBuildings} from '../src/yard-layout.ts';
import {depotWidth,depotStart} from '../src/depot.ts';
import {WIDTH} from '../src/state.ts';

test('country art leaves the main lines, road, station and yard clear at all stages',()=>{
 for(const lanes of [1,2,3]){
  const plots=countryPlots(lanes);
  assert.equal(new Set(plots.map(a=>a.model)).size,6);
  for(const {x,y,w} of plots){
   const left=x-w/2,right=x+w/2,top=y-w*332/448;
   assert.ok(left>=0&&right<=depotWidth&&y<=73);
   assert.ok(top>=7.25);
   if(left<WIDTH)assert.ok(top>=27);
   if(right>depotStart-5)assert.ok(y<=24);
   for(let lane=0;lane<lanes;lane++){
    const row=25+lane*5;
    assert.ok(y<row||top>=row+2);
   }
   for(const b of yardBuildings(lanes)){
    assert.ok(right<=b.x-b.size/2||left>=b.x+b.size/2||y<=b.y-b.size||top>b.y);
   }
  }
 }
});

test('the boat stays in the channel, passes under the footbridge and follows the scene clock',()=>{
 const crossings=new Set<boolean>();
 for(let t=0;t<60000;t+=100){
  const pose=boatPose(t);
  assert.deepEqual(boatPose(t),pose);
  assert.ok(pose.x>=5&&pose.x<=75);
  assert.ok(Math.abs(pose.y-riverLine(pose.x))<1);
  if(Math.abs(pose.x-41)<1)crossings.add(pose.east);
 }
 assert.equal(crossings.size,2);
 assert.deepEqual(boatPose(0),boatPose(60000));
});
