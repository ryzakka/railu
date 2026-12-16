// Additional frames live below the original atlas, with 2px gutters on each
// side. The existing idle, queue and sit keys still work without these rows.
export function gestureRows(group:string){
 return group.startsWith('p_')?['idle','sit','queue']:['idle','sit'];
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
export function gestureFrame(key:string,id:number,elapsed:number){
 if(!key.endsWith('_0')||!(/_(idle|sit|queue)_/.test(key)))return key;
 const period=3800+id%11*173;
 const phase=(elapsed+id*1439)%period;
 const frame=phase<150?1:phase>1900&&phase<2800?2:0;
 return frame?key.slice(0,-1)+frame:key;
}
