import type {Passenger} from './passengers.ts';

// Periods are presentation cues. The timetable remains authoritative.
export const periods=[
 [0,'Perawatan malam','Overnight maintenance'],
 [300,'Persiapan pagi','Opening shift'],
 [420,'Jam sibuk pagi','Morning rush'],
 [540,'Kedatangan wisatawan','Visitor arrivals'],
 [720,'Istirahat siang','Lunch break'],
 [840,'Perjalanan sore','Afternoon departures'],
 [960,'Arus pulang','Evening rush'],
 [1140,'Kereta malam','Night services'],
 [1380,'Perawatan malam','Overnight maintenance'],
] as const;
export function stationPeriod(at:number){
 const m=Math.floor(at)%1440;
 for(let i=periods.length-1;i>0;i--)if(m>=periods[i][0])return periods[i];
 return periods[0];
}

type Look=Passenger['appearance'];
const students:Look[]=['student_boy','student_girl','university_man','university_woman'];
const commuters:Look[]=['commuter_woman','office_man','office_woman','commuter_man'];
const visitors:Look[]=['tourist_woman','backpacker_man','photographer_woman','tourist_man'];
const night:Look[]=['traveler_man','traveler_woman','backpacker_woman','winter_traveler_man'];
export function travellerLook(id:number,at:number,base:Look):Look{
 if(id%3===0)return base;
 const m=at%1440,weekday=Math.floor(at/1440)%7<5;
 const group=m>=1140||m<300?night:!weekday?visitors:
  m>=360&&m<540||m>=960&&m<1140?id%5<2?students:commuters:
  m>=540&&m<720?visitors:undefined;
 return group?.[(id+Math.floor(at/1440))%4]??base;
}
