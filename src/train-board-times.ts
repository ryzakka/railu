import {movement,type Trip} from './railway.ts';

export type TrainBoardTimes={
  arrival:number;
  departure?:number;
  arrivalKind?:'estimated'|'actual';
  departureKind?:'estimated'|'earliest'|'actual';
  stop:number;
  passing?:boolean;
  reference:number;
};

export function scheduledBoardTimes(arrival:number,dwell:number,passing=false):TrainBoardTimes{
  const stop=passing?0:dwell;
  return {arrival,departure:arrival+stop,stop,passing,reference:arrival};
}

export function liveBoardTimes(trip:Trip,minute:number):TrainBoardTimes{
  const schedule=scheduledBoardTimes(trip.scheduled,trip.service.dwell,trip.service.pass);
  switch(trip.phase){
    case 'entering': {
      const arrival=trip.since+movement;
      return {...schedule,arrival,departure:arrival+schedule.stop,arrivalKind:'estimated',departureKind:'earliest'};
    }
    case 'stopped': {
      const earliest=Math.max(trip.meeting?.until??0,trip.since+schedule.stop);
      const departure=minute<earliest?earliest:undefined;
      return {...schedule,arrival:trip.since,arrivalKind:'actual',departure,departureKind:'earliest'};
    }
    case 'leaving':
      return {...schedule,arrival:trip.arrivedAt??schedule.arrival,arrivalKind:trip.arrivedAt===undefined?undefined:'actual',departure:trip.since,departureKind:'actual'};
    case 'waiting':
      return schedule;
  }
}
