import test from 'node:test';
import assert from 'node:assert/strict';
import {stationPeriod,travellerLook} from '../src/station-day.ts';

test('rush, weekend and overnight visitors follow the scheduled day',()=>{
 assert.equal(stationPeriod(1440+420)[1],'Jam sibuk pagi');
 assert.equal(stationPeriod(719.9)[1],'Kedatangan wisatawan');
 assert.equal(stationPeriod(1440)[1],'Perawatan malam');
 assert.match(travellerLook(1,455,'elder_man'),/student/);
 assert.match(travellerLook(1,455+5*1440,'elder_man'),/photo|tourist|backpack/);
 assert.equal(travellerLook(3,455,'elder_man'),'elder_man');
});
