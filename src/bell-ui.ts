import {effectsContext,preferences,savePreferences,syncAudio} from './experience';
import {bellEvents,BellPlayer,bellScore,melodies,readBell,solfege,type Bell,type BellEvent,type LaneBells} from './lane-bells';
import {PlatformSound} from './platform-sound';
import {PassingAudio} from './traffic-life';
import {action,el} from './presentation-ui';
import {windowPanel,type Translate} from './station-studio';
import type {State} from './state';

export function bellPanel(s:State,tr:Translate,save:()=>void,initialLane:number){
 const title=tr('Bel peron','Platform bells');
 const panel=windowPanel(title,tr);
 panel.classList.add('bell-panel');
 panel.setAttribute('aria-label',title);
 const lanes=s.rail.lanes;
 let lane=lanes.find(l=>l.id===initialLane)??lanes[0];
 let event:BellEvent=lane.bypass?'passing':'trainArrival';
 const events=Object.keys(bellEvents) as BellEvent[];
 const labels={
  default:tr('Bawaan','Default'),embun:tr('Embun','Dew'),senja:tr('Senja','Dusk'),
  melati:tr('Melati','Jasmine'),kilat:tr('Kilat','Flash'),custom:tr('Racik sendiri','Compose'),mute:tr('Hening','Silent')
 };
 const drafts=new Map<number,LaneBells>();
 for(const l of lanes){
  const bells:LaneBells={};
  for(const key of events){
   const bell=readBell(l,key);
   if(bell)bells[key]=bell;
  }
  drafts.set(l.id,bells);
 }
 const current=()=>drafts.get(lane.id)![event];
 const pending=new Set<number>();
 const player=new BellPlayer(),regular=new PlatformSound(),passing=new PassingAudio();
 function stop(){
  player.stop();regular.stop();passing.stop();
  roll.getAnimations({subtree:true}).forEach(a=>a.cancel());
 }
 const tracks=el('div',undefined,'bell-tracks');
 const choices=el('div',undefined,'bell-events');
 const editor=el('div',undefined,'bell-editor');
 const sound=el('div',undefined,'bell-sound');
 const status=el('div',undefined,'bell-status');status.setAttribute('role','status');
 const roll=el('div',undefined,'bell-roll');
 const listen=action(tr('▶ Dengarkan','▶ Listen'),()=>{
  stop();
  const ctx=effectsContext();
  if(!ctx){status.textContent=tr('Audio tidak tersedia','Audio unavailable');return;}
  const b=current();
  if(!b){
   if(event==='passing')passing.warning(ctx);
   else regular.signal(event,0);
   return;
  }
  player.play(ctx,lane.id,b,preferences.volume);
  if(preferences.motion&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
   for(const note of bellScore(b))roll.children[note.step].animate(
    [{background:'#ffe9a2',color:'#29443b'},{}],{duration:320,delay:note.offset*1000});
  }
 });
 const apply=action(tr('Terapkan','Apply'),()=>{
  for(const l of lanes){
   if(!pending.has(l.id))continue;
   const bells=drafts.get(l.id)!;
   if(Object.keys(bells).length)l.bells=structuredClone(bells);
   else delete l.bells;
  }
  save();pending.clear();refresh();
  status.textContent=tr('Bel diterapkan','Bells applied');
 },'game-primary');
 const actions=el('div',undefined,'bell-actions');
 actions.append(listen,apply);
 panel.append(tracks,choices,editor,sound,actions,status);
 const tabs=lanes.map(l=>{
  const b=action(tr('Jalur ','Track ')+l.id,()=>{
   stop();lane=l;
   if(lane.bypass)event='passing';
   render();
  });
  const name=s.studio?.lanes[l.id];
  if(name)b.append(el('small',name));
  tracks.append(b);return b;
 });
 const buttons=events.map(key=>{
  const b=action(tr(bellEvents[key][0],bellEvents[key][1]),()=>{stop();event=key;render();});
  const caption=el('small');b.append(caption);choices.append(b);
  return {b,key,caption};
 });
 const disabledAudio=()=>!preferences.effects||!preferences.volume;
 let replaceAt=-1;
 function refresh(){
  tabs.forEach((b,i)=>b.setAttribute('aria-pressed',String(lanes[i]===lane)));
  const bells=drafts.get(lane.id)!;
  for(const {key,b,caption} of buttons){
   b.setAttribute('aria-pressed',String(event===key));
   b.disabled=!!lane.bypass&&key!=='passing';
   caption.textContent=b.disabled?'—':labels[bells[key]?.voice??'default'];
  }
  const b=current();
  const invalid=Array.from(pending).flatMap(id=>events.map(key=>({id,key}))).find(({id,key})=>{
   const item=drafts.get(id)![key];
   return item?.voice==='custom'&&!item.notes.some(Boolean);
  });
  listen.disabled=disabledAudio()||!!b&&!b.notes.some(Boolean);
  apply.disabled=!pending.size||!!invalid;
  status.textContent=pending.size?tr('Terapkan untuk menyimpan semua perubahan.','Apply to save all changes.'):'';
  if(replaceAt>=0)status.textContent=tr(`Pilih nada pengganti untuk ketukan ${replaceAt+1}.`,`Choose a new note for beat ${replaceAt+1}.`);
  else if(invalid){
   const [id,en]=bellEvents[invalid.key];
   status.textContent=tr(`Jalur ${invalid.id} · ${id} perlu satu nada.`,`Track ${invalid.id} · ${en} needs a note.`);
  }
  else if(b?.voice==='custom'&&b.notes.length===8)status.textContent=tr('Ketuk nada di atas untuk menggantinya.','Tap a note above to replace it.');
  roll.replaceChildren();
  if(b&&b.voice!=='mute')for(let i=0;i<8;i++){
   const note=b.notes[i];
   const editable=b.voice==='custom'&&note!==undefined;
   const cell=editable?action(solfege[note],()=>{
    stop();replaceAt=replaceAt===i?-1:i;
    render(replaceAt);(roll.children[i] as HTMLElement).focus({preventScroll:true});
   }):el('span',solfege[note]??'·');
   if(editable){
    cell.setAttribute('aria-pressed',String(i===replaceAt));
    cell.setAttribute('aria-label',tr('Ubah ketukan ','Edit beat ')+(i+1)+' · '+(note?solfege[note]:tr('Jeda','Rest')));
   }
   if(note)cell.style.setProperty('--pitch',String(note));
   roll.append(cell);
  }
 }
 function mark(){pending.add(lane.id);refresh();}
 function render(selected=-1){
  replaceAt=selected;
  editor.replaceChildren();sound.replaceChildren();
  const voice=el('select');
  const label=el('label',tr('Melodi','Melody'),'bell-voice');label.append(voice);
  for(const [key,name] of Object.entries(labels))voice.append(new Option(name,key));
  const b=current();
  voice.value=b?.voice??'default';
  voice.onchange=()=>{
   stop();
   const key=voice.value as keyof typeof labels;
   const draft=drafts.get(lane.id)!;
   if(key==='default')delete draft[event];
   else draft[event]={voice:key,tempo:b?.tempo??100,volume:b?.volume??85,
    notes:key==='custom'?[...(b?.notes??[])]:key==='mute'?[]:[...melodies[key][2]]};
   pending.add(lane.id);render();
   editor.querySelector('select')?.focus({preventScroll:true});
  };
  editor.append(label);
  if(b&&b.voice!=='mute'){
   editor.append(roll);
   if(b.voice==='custom'){
    const keys=el('div',undefined,'bell-keys');
    const tools=el('div',undefined,'bell-tools');
    const undo=action(tr('Hapus akhir','Undo note'),()=>{b.notes.pop();update();});
    const clear=action(tr('Kosongkan','Clear'),()=>{b.notes=[];update();});
    const rest=action(tr('Jeda','Rest'),()=>put(0));
    function put(pitch:number){
     if(replaceAt<0)b!.notes.push(pitch);
     else b!.notes[replaceAt]=pitch;
     update();
    }
    function update(dirty=true){
     if(dirty){pending.add(lane.id);replaceAt=-1;}
     stop();
     keys.querySelectorAll('button').forEach(key=>key.disabled=replaceAt<0&&b!.notes.length>=8);
     rest.disabled=replaceAt<0&&b!.notes.length>=8;clear.disabled=undo.disabled=!b!.notes.length;
     refresh();
    }
    for(let i=1;i<=8;i++){
     const key=action(solfege[i],()=>{
      put(i);
      const ctx=effectsContext();
      if(ctx)player.play(ctx,lane.id,{...b,notes:[i]},preferences.volume);
     });
     key.style.setProperty('--pitch',String(i));keys.append(key);
    }
    tools.append(rest,undo,clear);
    editor.append(keys,tools);update(false);
   }else editor.append(action(tr('Ubah susunan nada','Edit notes'),()=>{
    voice.value='custom';voice.dispatchEvent(new Event('change'));
   },'bell-remix'));
   const sliders=el('div',undefined,'bell-sliders');
   for(const key of ['tempo','volume'] as const){
    const tempo=key==='tempo';
    const field=el('label',tempo?tr('Tempo','Tempo'):tr('Volume bel','Bell volume'));
    const input=el('input'),value=el('output');
    input.type='range';input.min=tempo?'60':'1';input.max=tempo?'180':'100';input.step=tempo?'5':'1';
    input.value=String(b[key]);
    const display=()=>value.value=b[key]+'%';
    input.oninput=()=>{b[key]=Number(input.value);display();mark();};
    display();field.append(value,input);sliders.append(field);
   }
   editor.append(sliders);
  }else editor.append(el('p',b?tr('Bel ini senyap. Suara kereta tetap aktif.','This bell is silent. Train sounds stay on.'):
   tr('Pilih melodi atau racik hingga delapan nada.','Choose a tune or compose up to eight notes.')));
  if(disabledAudio()){
   const name=!preferences.volume?tr('Aktifkan efek suara · volume 40%','Enable sound effects · volume 40%'):tr('Aktifkan efek suara','Enable sound effects');
   sound.append(action(name,()=>{
    preferences.effects=true;
    if(!preferences.volume)preferences.volume=40;
    savePreferences();syncAudio();effectsContext();render();
   }));
  }
  refresh();
 }
 // Stop a preview even if the player exits via another workspace.
 const observer=new MutationObserver(()=>{
  if(!panel.isConnected){
   stop();observer.disconnect();document.removeEventListener('visibilitychange',stop);
  }
 });
 observer.observe(document.getElementById('app')!,{childList:true});
 document.addEventListener('visibilitychange',stop);
 render();
 return panel;
}
