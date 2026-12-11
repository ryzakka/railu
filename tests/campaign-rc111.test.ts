import test from 'node:test';
import assert from 'node:assert/strict';
import {freshGame,migrate} from '../src/state.ts';
import {campaignStatus,campaignContractTier,renovate,syncCampaignProgress} from '../src/progression.ts';
import {refreshOffers} from '../src/regional.ts';
import {qualifyLevel2,qualifyTier2,qualifyTier3,qualifyTier4,qualifyTier5,qualifyTier6} from '../scripts/campaign-fixtures.mjs';

test('RC11.2 new game begins at Pioneer Station with no timetable or owned fleet',()=>{
 const s=freshGame(),campaign=campaignStatus(s);
 assert.equal(campaign.completedStages,0);
 assert.equal(campaign.current?.id,'perintis');
 assert.equal(campaignContractTier(s),1);
 assert.equal(s.rail.services.length,0);
 assert.equal(s.rail.fleet.length,0);
 assert.equal(campaign.current?.objectives[0].value,0);
});

test('RC11.2 the eight chapters advance in order and unlock contract tiers at the agreed milestones',()=>{
 const s=freshGame();
 qualifyTier2(s);assert.equal(campaignStatus(s).completedStages,3);assert.equal(campaignStatus(s).current?.id,'bisnis');assert.equal(campaignContractTier(s),2);
 qualifyTier3(s);assert.equal(campaignStatus(s).completedStages,5);assert.equal(campaignStatus(s).current?.id,'regional');assert.equal(campaignContractTier(s),3);
 qualifyTier4(s);assert.equal(campaignStatus(s).completedStages,6);assert.equal(campaignStatus(s).current?.id,'intercity');assert.equal(campaignContractTier(s),4);
 qualifyTier5(s);assert.equal(campaignStatus(s).completedStages,7);assert.equal(campaignStatus(s).current?.id,'national');assert.equal(campaignContractTier(s),5);
 qualifyTier6(s);assert.equal(campaignStatus(s).completedStages,8);assert.equal(campaignStatus(s).complete,true);assert.equal(campaignStatus(s).current,undefined);assert.equal(campaignContractTier(s),6);
 assert.equal(s.regional.contracts.some(c=>c.category==='freight'),false); // Freight is optional, not a national-campaign prerequisite.
});

test('RC11.2 elapsed days and station level alone cannot bypass campaign contract gates',()=>{
 const s=freshGame();s.progress.level=6;
 refreshOffers(s,180*1440+360);
 assert.ok(s.regional.offers.every(o=>o.tier===1));
 qualifyTier2(s);s.regional.offers=[];
 refreshOffers(s,3*1440+360);
 assert.ok(s.regional.offers.some(o=>o.tier===2));
 assert.ok(s.regional.offers.every(o=>o.tier<=2));
});

test('RC11.2 renovation levels are gated by their chapter milestones',()=>{
 const s=freshGame();s.money=500000;s.passengers.boarded=10000;
 assert.equal(renovate(s),false); // Cash and passengers cannot skip the reliability chapter.
 qualifyLevel2(s);assert.equal(renovate(s),true);assert.equal(s.progress.level,2);
 qualifyTier2(s);s.money=500000;s.passengers.boarded=500;
 assert.equal(renovate(s),false); // Level 3 waits for the station-business chapter.
 qualifyTier3(s); // Includes the three shops, supply order, sales, staffing and own-train milestone.
 s.progress.level=2;s.money=500000;s.passengers.boarded=500;
 assert.equal(renovate(s),true);assert.equal(s.progress.level,3);
 s.progress.level=3;s.money=500000;s.passengers.boarded=1500;s.rail.completed=100;s.rail.delayed=10;s.rail.missed=0;
 for(const v of s.rail.services.slice(0,3))v.enabled=true;
 assert.equal(renovate(s),true);assert.equal(s.progress.level,4);
 s.progress.level=4;s.money=500000;s.passengers.boarded=4000;s.passengers.reputationDays=[{day:0,count:10,sum:600}];
 assert.equal(renovate(s),true);assert.equal(s.progress.level,5);
 s.progress.level=5;s.money=500000;s.passengers.boarded=10000;s.passengers.reputationDays=[{day:0,count:10,sum:700}];
 assert.equal(renovate(s),true);assert.equal(s.progress.level,6);
});

test('RC11.2 an RC11.1 v10 save reconstructs its campaign chapter during the v11 migration',()=>{
 const old=freshGame();qualifyTier3(old);old.regional.offers=[];old.version=10;
 const migrated=migrate(structuredClone(old))!;
 assert.equal(migrated.version,11);
 assert.equal(migrated.progress.campaign?.completedStages,5);
 assert.equal(campaignStatus(migrated).completedStages,5);
 assert.equal(campaignStatus(migrated).current?.id,'regional');
 assert.equal(campaignContractTier(migrated),3);
 assert.ok(migrated.regional.offers.some(o=>o.tier===3));
 assert.ok(migrated.regional.offers.some(o=>o.freight?.operation==='load'));
});

test('RC11.2 completed campaign chapters are permanent when temporary station conditions change',()=>{
 const s=freshGame();qualifyTier3(s);assert.equal(campaignStatus(s).completedStages,5);syncCampaignProgress(s);
 assert.equal(s.progress.campaign?.completedStages,5);
 s.rail.services=[];s.rail.depot=undefined;s.commerce.shops={};s.staff.employees=s.staff.employees.filter(e=>e.role!=='driver');s.passengers.reputationDays=[{day:0,count:10,sum:0}];
 assert.equal(campaignStatus(s).completedStages,5);
 assert.equal(campaignContractTier(s),3);
 const saved=migrate(structuredClone(s))!;
 assert.equal(saved.progress.campaign?.completedStages,5);
 assert.equal(campaignStatus(saved).completedStages,5);
});

test('RC11.2 a new game stores no completed campaign chapters',()=>{
 const s=freshGame();
 assert.deepEqual(s.progress.campaign,{completedStages:0});
});
