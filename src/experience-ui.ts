import assets from './assets.json';
import {refinedPath,titleTrain} from './graphics-theme';
import {tutorialTasks} from './game-flow';
import {characterDialogue} from './character-dialogue';
import {dialogueCast} from './dialogue-cast';
import {portraitList,portraitUrl} from './asset-ui';
import type {StationDialogue} from './station-dialogue';
import {preferences,savePreferences,syncAudio,tutorialSteps,alerts} from './experience';
import type {State} from './state';
const guideSpeakers=[
  [dialogueCast.ratri,'smile'],
  [dialogueCast.sari,'smile'],
  [{url:portraitUrl('construction_m'),name:['Petugas konstruksi','Construction worker'],role:['',''],poses:[]},'default'],
  [dialogueCast.nisa,'default'],
  [dialogueCast.wira,'default'],
  [dialogueCast.bayu,'focused'],
  [dialogueCast.intan,'thoughtful'],
  [dialogueCast.lestari,'default'],
  [dialogueCast.joko,'delighted'],
  [dialogueCast.ratri,'thoughtful'],
] as const;
const element=<K extends keyof HTMLElementTagNameMap>(tag:K,text?:string)=>{const e=document.createElement(tag);if(text!==undefined)e.textContent=text;return e;};
function speakerDialogue(src:string,speaker:string,heading:string|undefined,lines:string[],facesLeft=false){
  const scene=element('div');
  scene.className='speaker-dialogue';
  const speakerArt=Object.values(dialogueCast).find(person=>person.poses.some(pose=>pose.url===src));
  scene.dataset.backdrop=speakerArt?.category??'station';
  scene.classList.toggle('portrait-on-right',facesLeft);
  const portrait=element('img');
  portrait.src=src;
  portrait.alt='';
  const speech=element('div');
  speech.className='speaker-speech';
  const name=element(heading?'p':'h3',speaker);
  name.className='speaker-name';
  speech.append(name);
  if(heading)speech.append(element('h3',heading));
  for(const line of lines)speech.append(element('p',line));
  scene.append(portrait,speech);
  return scene;
}

export function openStationDialogue(app:HTMLElement,lang:string,scene:StationDialogue,onClose:(route?:string)=>void){
 const dialog=element('dialog');
 dialog.className='experience-dialog rpg-dialogue';
 dialog.dataset.scene=scene.id;
 dialog.setAttribute('aria-labelledby','station-dialogue-speaker');
 const languageIndex=lang==='id'?0:1;
 let index=0;
 let route:string|undefined;
 function render(){
  const line=scene.lines[index];
  const speaker=dialogueCast[line.speaker];
  const usePose=preferences.graphics==='refined'||scene.id!=='first-trip'||line.speaker==='ratri';
  const pose=usePose?speaker.poses.find(p=>p.key===line.pose):undefined;
  const label=`${speaker.name[languageIndex]} · ${speaker.role[languageIndex]}`;
  const page=speakerDialogue(pose?.url??speaker.url,label,undefined,[line.copy[languageIndex]],pose?.facesLeft);
  page.querySelector('.speaker-name')!.id='station-dialogue-speaker';
  if(index===0&&scene.id==='first-trip'){
   const ribbon=element('div',lang==='id'?'Kereta pertama berangkat!':'First train departed!');
   ribbon.className='station-milestone';
   const sparks=element('span');
   sparks.className='station-milestone-sparks';
   sparks.setAttribute('aria-hidden','true');
   for(let i=0;i<8;i++)sparks.append(element('i'));
   ribbon.append(sparks);
   page.querySelector('.speaker-speech')!.prepend(ribbon);
  }
  const actions=element('div');
  actions.className='rpg-dialogue-actions';
  const last=index===scene.lines.length-1;
  const task=last?scene.action:undefined;
  const next=element('button',task?task.label[languageIndex]:lang==='id'?(last?'Tutup':'Lanjut'):(last?'Close':'Next'));
  next.type='button';
  next.autofocus=true;
  next.onclick=()=>{
   if(last){route=task?.route;dialog.close();}
   else{index++;render();}
  };
  if(task){
   const dismiss=element('button',lang==='id'?'Nanti':'Later');
   dismiss.type='button';
   dismiss.onclick=()=>dialog.close();
   actions.append(dismiss);
  }
  actions.append(next);
  page.querySelector('.speaker-speech')!.append(actions);
  dialog.replaceChildren(page);
  if(dialog.open)next.focus();
 }
 render();
 app.append(dialog);
 dialog.addEventListener('close',()=>{dialog.remove();onClose(route);},{once:true});
 dialog.showModal();
}

function graphicsPicker(lang:string){
 const tr=(id:string,en:string)=>lang==='id'?id:en;
 const field=element('fieldset');
 field.className='graphics-picker';
 const cards=element('div');
 const help=element('p',tr(
  'Refined mengubah tampilan stasiun di semua level, kereta, karakter, cuaca, dan menu. Kamu bisa berganti tema kapan saja.',
  'Refined updates every station level, trains, characters, weather and menus. Switch themes at any time.'));
 for(const mode of ['classic','refined'] as const){
  const label=element('label'),radio=element('input');
  radio.type='radio';
  radio.name='graphics';
  radio.value=mode;
  radio.dataset.graphics=mode;
  radio.checked=preferences.graphics===mode;
  radio.onchange=()=>{
   preferences.graphics=mode;
   savePreferences();
   void titleTrain(mode);
  };
  const sample=element('img');
  sample.alt='';
  const classic=assets.economy_green_gold_closed;
  sample.src=mode==='refined'?refinedPath('economy_green_gold_closed')??classic:classic;
  if(mode==='refined')sample.addEventListener('error',()=>{
   sample.src=classic;
   help.textContent=tr('Pratinjau belum tersedia. Gim memakai Classic saat aset gagal dimuat.',
    'Preview unavailable. The game uses Classic for missing artwork.');
  },{once:true});
  const name=element('strong',mode==='classic'?'Classic':'Refined');
  label.append(sample,radio,name,element('small',mode==='classic'?tr('Bawaan','Default'):tr('Uji coba','Beta')));
  cards.append(label);
 }
 field.append(element('legend',tr('Tema grafis','Graphics theme')),cards,help);
 return field;
}

export function openExperience(app:HTMLElement,lang:string,kind:'settings'|'tutorial'|'alerts',state?:State,onClose?:()=>void,onLanguage?:(lang:string)=>void,onTask?:(route:string)=>void){if(app.querySelector('.experience-dialog'))return;const tr=(a:string,b:string)=>lang==='id'?a:b;const dialog=element('dialog');dialog.className='experience-dialog';if(kind==='tutorial'&&state)dialog.classList.add('in-game-guide');const top=element('div');top.className='experience-top';const title=element('h2',kind==='settings'?tr('Pengaturan','Settings'):kind==='tutorial'?tr('Panduan manajer','Manager guide'):tr('Pusat informasi','Information center'));title.id='experience-title';dialog.setAttribute('aria-labelledby',title.id);const close=element('button','×');close.setAttribute('aria-label',tr('Tutup','Close'));close.onclick=()=>dialog.close();top.append(title,close);const body=element('div');body.className='experience-body';dialog.append(top,body);app.append(dialog);dialog.addEventListener('close',()=>{if(kind==='tutorial'&&!preferences.tutorial){preferences.tutorial=true;savePreferences();}dialog.remove();onClose?.();});const button=(name:string,fn:()=>void)=>{const b=element('button',name);b.onclick=fn;return b;};
 if(kind==='settings'){body.append(graphicsPicker(lang));const toggle=(key:'music'|'effects'|'weather'|'motion'|'largeText'|'keyboard',name:string)=>{const row=element('label',name),input=element('input');input.type='checkbox';input.checked=preferences[key];input.onchange=()=>{preferences[key]=input.checked;savePreferences();syncAudio();};row.append(input);body.append(row);};body.append(element('h3',tr('Audio','Audio')));toggle('music',tr('Musik latar','Background music'));toggle('effects',tr('Efek suara & atmosfer','Sound effects & ambience'));const volume=element('label',tr('Volume','Volume')),range=element('input');range.type='range';range.min='0';range.max='100';range.value=String(preferences.volume);const value=element('output',`${preferences.volume}%`);range.oninput=()=>{preferences.volume=Number(range.value);value.textContent=`${preferences.volume}%`;savePreferences();syncAudio();};volume.append(range,value);body.append(volume,element('h3',tr('Tampilan & kontrol','Display & controls')));toggle('weather',tr('Efek visual cuaca dan malam','Weather and night overlays'));toggle('motion',tr('Animasi UI & lingkungan','UI & environment animations'));toggle('largeText',tr('Teks lebih besar','Larger text'));toggle('keyboard',tr('Pintasan keyboard','Keyboard shortcuts'));if(onLanguage){const row=element('label',tr('Bahasa','Language')),select=element('select');for(const [v,n] of [['id','Indonesia'],['en','English']]){const opt=element('option',n);opt.value=v;select.append(opt);}select.value=lang;select.onchange=()=>{dialog.close();onLanguage(select.value);};row.append(select);body.append(row);}body.append(element('p',tr('Efek cuaca visual tidak mengubah simulasi. Pengaturan disimpan di perangkat.','Visual weather does not change simulation. Preferences are stored on this device.')));}
 if(kind==='tutorial'){
  let step=0;
  const languageIndex=lang==='id'?0:1;
  function speakerLabel(speaker:{name:readonly [string,string];role:readonly [string,string]}){
   return [speaker.name[languageIndex],speaker.role[languageIndex]].filter(Boolean).join(' · ');
  }
  function finish(){dialog.close();}
  function render(){
   dialog.classList.toggle('rpg-dialogue',!!state);
   const t=tutorialSteps[step];
   const copy=lang==='id'?t.id:t.en;
   const [speaker,poseKey]=guideSpeakers[step];
   const lines=step===0
    ?[tr('Selamat datang, Manajer! Mari saya tunjukkan stasiun kita.','Welcome, Manager! Let me show you around our station.'),copy[1]]
    :[copy[1]];
   const pose=speaker.poses.find(p=>p.key===poseKey);
   const scene=speakerDialogue(pose?.url??speaker.url,speakerLabel(speaker),copy[0],lines,pose?.facesLeft);
   const progress=element('progress');
   progress.max=tutorialSteps.length;
   progress.value=step+1;
   progress.setAttribute('aria-label',tr('Kemajuan panduan','Guide progress'));
   progress.className='guide-progress';
   const actions=element('div');
   actions.className='experience-actions';
   const prev=button(tr('Kembali','Back'),()=>{step--;render();});
   prev.disabled=step===0;
   const last=step===tutorialSteps.length-1;
   const advance=button(last?tr('Selesai','Finish'):tr('Lanjut','Next'),()=>{
    if(last)finish();
    else{step++;render();}
   });
   actions.append(prev,button(tr('Lewati','Skip'),finish),advance);
   const links=element('div');
   links.className='guide-links';
   links.append(button(tr('Kenali tokoh','Meet the characters'),showDirectory));
   if(state&&onTask)links.append(button(tr('Lihat tujuan bab saat ini','View current chapter goals'),()=>showTasks(state,onTask)));
   if(state){
    scene.querySelector('.speaker-speech')!.append(progress,actions,links);
    body.replaceChildren(scene);
   }else body.replaceChildren(scene,progress,actions,links);
   if(dialog.open)advance.focus();
   else advance.autofocus=true;
  }
  function showDirectory(){
   dialog.classList.remove('rpg-dialogue');
   const back=button(tr('Kembali ke panduan','Back to guide'),render);
   const filter=element('select');
   filter.setAttribute('aria-label',tr('Kelompok tokoh','Character group'));
   for(const [value,label] of [
    ['operations',tr('Tim operasional','Operations crew')],
    ['services',tr('Tim layanan','Service crew')],
    ['passengers',tr('Penumpang','Passengers')],
   ]){
    const option=element('option',label);
    option.value=value;
    filter.append(option);
   }
   for(let v=1;v<=5;v++){
    const option=element('option',`Vol. ${v}`);
    option.value=String(v);
    filter.append(option);
   }
   const grid=element('div');
   grid.className='portrait-directory';
   function show(){
    grid.replaceChildren();
    const cards=[
     ...Object.values(dialogueCast).filter(p=>p.category===filter.value),
     ...portraitList.filter(p=>String(p.volume)===filter.value),
    ];
    for(const p of cards){
     const name='name' in p?p.name[languageIndex]:p.key.replaceAll('_',' ');
     const label='name' in p?speakerLabel(p):name;
     const tile=element('button');
     tile.type='button';
     tile.setAttribute('aria-label',label);
     const img=element('img');
     img.src=p.url;
     img.loading='lazy';
     img.alt='';
     tile.append(img,element('span',name));
     tile.onclick=()=>{
      dialog.classList.toggle('rpg-dialogue',!!state);
      const copy=characterDialogue(p,lang,state);
      const lines=copy.context?[copy.advice,copy.context]:[copy.advice];
      const returnToCharacters=button(tr('Kembali ke tokoh','Back to characters'),()=>{
       showList();
       tile.focus();
      });
      const scene=speakerDialogue(p.url,label,undefined,lines);
      body.replaceChildren(scene);
      const controls=state?scene.querySelector('.speaker-speech')!:body;
      if('poses' in p){
       const expression=element('label',tr('Ekspresi','Expression'));
       const select=element('select');
       for(const pose of p.poses){
        const option=element('option',pose.label[languageIndex]);
        option.value=pose.url;
        select.append(option);
       }
       const portrait=scene.querySelector('img')!;
       select.onchange=()=>{
        const pose=p.poses[select.selectedIndex];
        portrait.src=pose.url;
        scene.classList.toggle('portrait-on-right',Boolean(pose.facesLeft));
       };
       expression.append(select);
       controls.append(expression);
      }
      controls.append(returnToCharacters);
      returnToCharacters.focus();
     };
     grid.append(tile);
    }
   }
   function showList(){
    dialog.classList.remove('rpg-dialogue');
    body.replaceChildren(back,element('p',tr('Pilih tokoh untuk berbicara.','Choose a character to talk to.')),filter,grid);
   }
   filter.onchange=show;
   show();
   showList();
   back.focus();
  }
  function showTasks(currentState:State,navigate:(route:string)=>void){
   dialog.classList.remove('rpg-dialogue');
   const checks=tutorialTasks(currentState);
   body.replaceChildren(element('h3',tr('Tujuan campaign saat ini','Current campaign goals')),element('p',checks.length
    ?`${checks.filter(t=>t.done).length}/${checks.length} ${tr('terpenuhi','met')}`
    :tr('Kampanye utama telah selesai. Pengembangan sandbox dapat dilanjutkan.','The main campaign is complete. Continue developing the sandbox station.')));
   for(const task of checks){
    const line=element('div');
    line.className='guide-task';
    const label=lang==='id'?task.labelId:task.labelEn;
    const open=button(task.done?tr('Selesai','Complete'):tr('Buka','Open'),()=>{
     dialog.addEventListener('close',()=>navigate(task.route),{once:true});
     dialog.close();
    });
    open.disabled=task.done;
    line.append(element('strong',(task.done?'✓ ':'○ ')+label),open);
    body.append(line);
   }
   const back=button(tr('Kembali ke panduan','Back to guide'),render);
   body.append(back);
   back.focus();
  }
  render();
 }
 if(kind==='alerts'&&state){
  const data=alerts(state);
  const copy:Record<string,[string,string]>={
   rain:['Hujan hari ini. Peron terbuka dapat mengurangi kenyamanan.','Rain today. Open platforms may reduce comfort.'],
   fog:['Kabut dapat memperlambat kereta.','Fog may delay trains.'],
   missed:['Penumpang tertinggal · 24 jam terakhir','Missed passengers · last 24 hours'],
   disruption:['Layanan terlambat atau batal · 24 jam terakhir','Delayed or cancelled services · last 24 hours'],
   queue:['Antrean di loket terpadat','Passengers at the busiest counter'],
   bins:['Tempat sampah penuh','Full bins'],
   stock:['Persediaan perlu dibeli','Supplies needed'],
   funds:['Dana rendah','Low funds'],
  };
  const intro=element('div');
  intro.className='alert-intro';
  const img=element('img');
  img.src=data.some(a=>a.id==='queue')?dialogueCast.nisa.url:portraitUrl(data.some(a=>a.id==='bins')?'cleaner':data.some(a=>a.id==='missed')?'dispatcher':data.some(a=>a.id==='funds')?'analyst_f':'platform_officer');
  img.alt='';
  intro.append(img,element('p',tr('Laporan kondisi stasiun saat ini.','Current station status report.')));
  body.append(intro);
  if(!data.length)body.append(element('p',tr('Tidak ada perhatian khusus saat ini.','No issues at the moment.')));
  for(const alert of data){
   const line=element('div');
   line.className='rail-row';
   line.append(element('span',copy[alert.id][lang==='id'?0:1]),element('strong',alert.id==='rain'||alert.id==='fog'?'':String(alert.count)));
   const route=alert.id==='stock'?'commerce:needs':alert.route;
   if(route&&onTask){
    const label=alert.id==='queue'?tr('Periksa loket','Check counter'):alert.id==='stock'?tr('Pesan kebutuhan','Order supplies'):tr('Lihat perjalanan','View trip report');
    line.append(button(label,()=>{
     dialog.addEventListener('close',()=>onTask(route),{once:true});
     dialog.close();
    }));
   }
   body.append(line);
  }
 }
 dialog.showModal();}
