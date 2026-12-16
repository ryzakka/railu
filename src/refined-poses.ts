import type {Passenger} from './passengers.ts';

export const activityPoses=['meal','purchase','luggage','photo','watch'] as const;

// Additional frames live below the original atlas, with 2px gutters on each
// side. The existing idle, queue and sit keys still work without these rows.
export function gestureRows(group:string){
 return group.startsWith('p_')?['idle','sit','queue',...activityPoses]:['idle','sit'];
}

export function gestureFrames(group:string,top:number){
 return gestureRows(group).flatMap((pose,row)=>
  ['north','south','east','west'].flatMap((dir,column)=>
   [1,2].map(frame=>({
    name:group+'_'+pose+'_'+dir+'_'+frame,
    x:2+(column*2+frame-1)*36,y:top+row*52+2,w:32,h:48,
   }))));
}

// Each actor has its own cadence. Use the paused scene clock, not wall time.
type Activity=Pick<Passenger,'phase'|'appearance'|'visit'|'shopProgress'|'serviceProgress'>;
export function gestureFrame(key:string,id:number,elapsed:number,p?:Activity){
 if(!key.endsWith('_0'))return key;
 const match=/_(idle|sit|queue)_(north|east|west|south)_0$/.exec(key);
 if(!match)return key;
 if(p){
  const pose=match[1],t=elapsed+id*713;
  const active=(name:typeof activityPoses[number],raised:boolean)=>
   key.slice(0,match.index)+'_'+name+'_'+match[2]+(raised?'_2':'_1');
  if(pose==='sit'&&p.phase==='dining')return active('meal',t%1950<680);
  if(pose==='queue'){
   if(p.phase==='shop'&&(p.shopProgress??0)>0)return active('purchase',t%1350<640);
   if(p.phase==='ticket'&&p.serviceProgress>0)return key.slice(0,-1)+(t%1100<800?'2':'0');
  }
  if(pose==='idle'){
   if(p.phase==='facility'&&p.visit?.kind.startsWith('locker')&&p.visit.progress>0)
    return active('luggage',t%1200<650);
   if(p.phase==='wait'||p.phase==='platform'){
    if(/tourist|photographer/.test(p.appearance)&&t%6200<2600)return active('photo',t%6200<1500);
    if(t%5100<1550)return active('watch',t%5100<980);
   }
  }
 }
 const period=3800+id%11*173;
 const phase=(elapsed+id*1439)%period;
 const frame=phase<150?1:phase>1900&&phase<2800?2:0;
 return frame?key.slice(0,-1)+frame:key;
}
