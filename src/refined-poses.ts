import type {Employee} from './employees.ts';
import type {Passenger} from './passengers.ts';

export const activityPoses=['meal','purchase','luggage','photo','watch','paper','wave','clock'] as const;

// Additional frames live below the original atlas, with 2px gutters on each
// side. The existing idle, queue and sit keys still work without these rows.
export function gestureRows(group:string){
 return group.startsWith('p_')?['idle','sit','queue',...activityPoses]:['idle','sit','duty','break'];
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
type Activity={farewell?:boolean;late?:boolean}&Pick<Passenger,'phase'|'appearance'|'visit'|'shopProgress'|'serviceProgress'>;
export function gestureFrame(key:string,id:number,elapsed:number,p?:Activity){
 if(!key.endsWith('_0'))return key;
 const match=/_(idle|sit|queue)_(north|east|west|south)_0$/.exec(key);
 if(!match)return key;
 if(p){
  const pose=match[1],t=elapsed+id*713;
  const active=(name:typeof activityPoses[number],raised:boolean)=>
   key.slice(0,match.index)+'_'+name+'_'+match[2]+(raised?'_2':'_1');
  if(pose==='idle'&&p.farewell)return active('wave',t%850<420);
  if(pose==='sit'&&p.phase==='wait'&&id%2===0&&t%9000<4500)return active('paper',t%2700<1100);
  if(pose==='sit'&&p.phase==='dining')return active('meal',t%1950<680);
  if(pose==='queue'){
   if(p.phase==='shop'&&(p.shopProgress??0)>0)return active('purchase',t%1350<640);
   if(p.phase==='ticket'&&p.serviceProgress>0)return key.slice(0,-1)+(t%1100<800?'2':'0');
  }
  if(pose==='idle'){
   if(p.phase==='facility'&&p.visit?.kind.startsWith('locker')&&p.visit.progress>0)
    return active('luggage',t%1200<650);
   if(p.phase==='wait'||p.phase==='platform'){
    if(/office|commuter/.test(p.appearance)&&t%6300<1150)return active('clock',t%6300<740);
    if(/student|university/.test(p.appearance)&&t%8100<1100)return active('wave',t%740<370);
    if(p.late&&t%3700<2100)return active('clock',t%1100<800);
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

// Called only on a loaded Refined employee atlas. Never replace movement,
// deliveries or a rest pose with a job animation.
export function staffGesture(key:string,e:Pick<Employee,'id'|'activity'|'active'|'resting'|'role'>,elapsed:number){
 const match=/_(idle|sit|work)_(north|east|west|south)_[01]$/.exec(key);
 if(!match)return key;
 const pose=match[1],t=elapsed+e.id*757;
 const frame=(action:string,raised:boolean)=>key.slice(0,match.index)+'_'+action+'_'+match[2]+(raised?'_2':'_1');
 if(pose==='sit'&&e.activity==='rest'&&t%6700<2600)return frame('break',t%6700<1000);
 if(e.active&&!e.resting){
  const patrol=pose==='idle'&&e.activity==='patrol';
  const standby=pose==='idle'&&e.activity==='idle'&&['driver','dispatcher','workshop','platform','ticket','security','information','cashier'].includes(e.role);
  if(pose==='work'||((patrol||standby)&&t%6300<2400)){
   const period=e.activity==='clean'?900:1850+e.id%5*115;
   return frame('duty',t%period<period*.44);
  }
 }
 return gestureFrame(key,e.id,elapsed);
}

// Prefer the rider's current experience over a generic idle loop. Preserve
// the walking frames so the stride still matches the simulated path.
export function reactionFrame(key:string,p:Passenger,now:number,elapsed:number){
 const match=/_(idle|queue)_(south|west|east|north)_0$/.exec(key);
 if(!match)return;
 const t=elapsed+p.id*293;
 const frame=(pose:string,dir:string,raised:boolean)=>key.slice(0,match.index)+'_'+pose+'_'+dir+(raised?'_2':'_1');
 const dir=match[2];
 if(p.missAt!==undefined&&now-p.missAt<10)return frame('watch',t%840<420?'east':'west',t%840<420);
 if(p.phase==='ticket'&&p.serviceProgress===0&&now-(p.queueSince??p.spawned)>12&&t%3100<1800)
  return frame('clock',dir,t%800<470);
 if(p.phase==='platform'&&p.goal&&!p.path.length&&(p.goal.x!==p.pos.x||p.goal.y!==p.pos.y))
  return frame('watch',t%2400<1200?'east':'west',t%900<500);
 if(p.neighbour&&p.phase==='wait')return frame('wave','north',t%750<400);
 if(p.family&&p.phase==='wait'&&t%5800<2000)
  return frame('wave',p.family.role==='child'?'west':'east',t%820<410);
 if(p.phase==='facility'&&p.visit?.kind==='atm')return frame('purchase','north',t%710<470);
 if(p.phase==='wait'&&p.satisfaction>=95&&t%6200<1150)return frame('wave',dir,t%680<340);
}
