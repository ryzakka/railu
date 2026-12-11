import test from 'node:test';
import assert from 'node:assert/strict';
import {fresh} from '../src/state.ts';
import type {Trip} from '../src/railway.ts';
import {liveBoardTimes,scheduledBoardTimes} from '../src/train-board-times.ts';

test('timetable keeps a next-day departure distinct from the arrival day',()=>{
  const times=scheduledBoardTimes(1430,15);
  assert.equal(times.reference,1430);
  assert.equal(times.departure,1445);
  assert.equal(scheduledBoardTimes(1430,15,true).departure,1430);
});

test('live board distinguishes timetable, delayed estimates and actual times',()=>{
  const service=fresh().rail.services[0];
  const trip:Trip={id:1,service:{...service,dwell:10},scheduled:390,lane:1,phase:'waiting',since:380};
  assert.equal(liveBoardTimes(trip,400).arrival,390);
  assert.equal(liveBoardTimes(trip,400).arrivalKind,undefined);

  trip.phase='entering';
  trip.since=396;
  const approaching=liveBoardTimes(trip,408);
  assert.equal(approaching.arrival,414);
  assert.equal(approaching.arrivalKind,'estimated');
  assert.equal(approaching.departure,424);

  trip.phase='stopped';
  trip.since=414;
  assert.equal(liveBoardTimes(trip,420).arrivalKind,'actual');
  assert.equal(liveBoardTimes(trip,420).departure,424);
  assert.equal(liveBoardTimes(trip,425).departure,undefined);

  trip.phase='leaving';
  trip.since=428;
  assert.equal(liveBoardTimes(trip,428).departureKind,'actual');
  assert.equal(liveBoardTimes(trip,428).departure,428);
  assert.equal(liveBoardTimes(trip,428).arrivalKind,undefined);
});
