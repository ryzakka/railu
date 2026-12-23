import {seasonCard} from './season-ui';
import {helpDesk} from './help-desk-ui';
import {dailyPaper} from './day-paper-ui';
import {identityChoices} from './identity-ui';
import {chapter as regularChapter} from './regulars';
import {regularLetter} from './regulars-ui';
import {incidents,shiftChoice} from './shift-stories';
import {districtPage,districtName} from './district-ui';
import {districtOffer,districts,type District} from './districts';
import {projects,projectKeys,startProject,cityRank} from './city-projects';
import {jobNames,jobGoal,jobPin,type DispatchJob} from './dispatch';
import {operatorGoal} from './event-time';
import {clock} from './state';
import {markIcon} from './interface-icons';
import {assortment,availableProduct,purchaseNeeds} from './commercial';
import {communityPages,occasionName,objective} from './community-ui';
import {el,action,meter} from './presentation-ui';
import {beginTasks,checkLetters,acceptLetter,availableRewards,collectReward,collectAllRewards,requests,agenda,challenges} from './task-book';
import {campaignChapters,campaignStatus,missions} from './progression';
import {campaignTasks} from './game-flow';
import {dialogueCast} from './dialogue-cast';
import {secondDailyContractRoute,stationGrantProgress} from './station-grants';
import {openingMission} from './opening-mission';
import {stationCue} from './experience';
import {localized} from './navigation';
import type {State} from './state';
import type Phaser from 'phaser';

export type Page='story'|'letters'|'agenda'|'medals'|'rewards';
export type Focus={title:string;objective:string;value:number;target:number;button:string;route:string};
const icons:Record<Page,string>={
 story:'./assets/Game_UI_Kit_V1/03_icons/icon_map.png',
 letters:'./assets/station-mail.svg',
 agenda:'./assets/Game_UI_Kit_V1/03_icons/icon_schedule.png',
 medals:'./assets/Game_UI_Kit_V1/03_icons/icon_star.png',
 rewards:'./assets/station-gift.svg',
};
function image(src:string){
 const node=el('img');
 node.src=src;
 markIcon(node);
 node.alt='';
 return node;
}
function portrait(key:keyof typeof dialogueCast,happy=false){
 const person=dialogueCast[key];
 const pose=happy?person.poses.find(p=>['smile','delighted','amused','calm'].includes(p.key)):undefined;
 const img=image(pose?.url??person.url);
 img.className='journal-face';
 return img;
}

export function taskBook(s:State,lang:string,changed:()=>void,navigate:(route:string)=>void){
 let book=beginTasks(s);
 checkLetters(s);
 const tr=(id:string,en:string)=>lang==='id'?id:en;
 const fmt=(n:number)=>n.toLocaleString(tr('id-ID','en-US'));
 const pages:Record<Page,string>={
  story:tr('Cerita','Story'),letters:tr('Surat','Mail'),agenda:tr('Agenda','Agenda'),
  medals:tr('Medali','Medals'),rewards:tr('Hadiah','Gifts'),
 };
 const dialog=el('dialog',undefined,'journal');
 const header=el('div',undefined,'journal-cover');
 const heading=el('h2',tr('Buku Tugas','Station Journal'));
 dialog.setAttribute('aria-label',heading.textContent!);
 const close=action('×',()=>dialog.close());
 close.setAttribute('aria-label',tr('Tutup','Close'));
 header.append(image('./assets/rc10-logistics/book.png'),heading,el('small',s.name),close);
 const nav=el('nav');
 const paper=el('div',undefined,'journal-paper');
 const toast=el('div',undefined,'journal-prize');
 toast.setAttribute('role','status');
 toast.hidden=true;
 const links=el('div',undefined,'journal-links');
 for(const [label,route,icon] of [
  [tr('Renovasi','Upgrade'),'progress:0','upgrade'],
  [tr('Kontrak','Contracts'),'region:1','ticket'],
  [tr('Kota','Cities'),'region:0','map'],
 ]){
  const shortcut=link(label,route);
  shortcut.prepend(image('./assets/Game_UI_Kit_V1/03_icons/icon_'+icon+'.png'));
  links.append(shortcut);
 }
 dialog.append(header,nav,paper,links,toast);
 const shortcuts=el('aside',undefined,'task-shortcuts');
 const marker=action('!',()=>{
  const selected=nextLetter.id;
  navigate('book:letters');
  paper.querySelector<HTMLElement>('[data-letter="'+selected+'"]')?.scrollIntoView({block:'nearest'});
 },'letter-marker');
 marker.hidden=true;
 const farewell=el('div',undefined,'farewell');
 farewell.hidden=true;
 farewell.append(portrait('bayu',true),el('span',tr('Selamat jalan!','Safe travels!')));
 shortcuts.append(farewell);
 function wave(){
  farewell.hidden=false;
  setTimeout(()=>{farewell.hidden=true;},2600);
 }
 const buttons=new Map<Page,HTMLButtonElement>();
 const badges=new Map<Page,HTMLButtonElement>();
 let page:Page='story';
 let subpage=false;
 function town(){
  return communityPages(s,{tr,go,talk,pin,progress,refresh:()=>{
   changed();
   render(page,true);
  }});
 }
 function switcher(primary:string,secondary:string){
  const nav=el('div',undefined,'town-switch');
  for(const [index,label] of [primary,secondary].entries()){
   const b=action(label,()=>{subpage=!!index;render(page);});
   b.setAttribute('aria-pressed',String(!!index===subpage));
   nav.append(b);
  }
  paper.append(nav);
 }
 let toastTimer:ReturnType<typeof setTimeout>;
 let ready=availableRewards(s,book);
 let nextLetter=unread()[0];
 function unread(){return requests.filter(r=>book.letters[r.id]==='new');}
 for(const key of Object.keys(pages) as Page[]){
  const tab=action(pages[key],()=>render(key));
  tab.prepend(image(icons[key]));
  buttons.set(key,tab);
  nav.append(tab);
  if(key!=='letters'&&key!=='rewards')continue;
  const badge=action('',()=>navigate('book:'+key),'task-shortcut');
  badge.append(image(icons[key]),el('strong'));
  badge.hidden=true;
  badges.set(key,badge);
  shortcuts.append(badge);
 }
 let districtView=false;
 function open(key:Page='story',location?:District){
  districtView=!!location;
  subpage=false;
  render(key);
  if(location){
   subpage=true;
   render('story');
  }
  if(!dialog.open)dialog.showModal();
  if(location)paper.querySelector('[data-district="'+location+'"]')?.scrollIntoView({block:'nearest'});
 }
 function go(route:string){
  dialog.close();
  navigate(route);
 }
 function link(label:string,route:string,primary=false){
  return action(label,()=>go(route),primary?'journal-primary':'');
 }
 function rewardName(id:string){
  if(id==='cityBonus')return tr('Dana proyek kota','City grant');
  if(id==='eventBonus')return tr('Hadiah acara','Event prizes');
  if(id==='reopening')return tr('Bantuan gaji renovasi','Reopening wage grant');
  if(id==='bank')return tr('Hadiah terkumpul','Saved rewards');
  if(id==='firstDeparture')return tr('Kereta pertama','First train');
  const letter=requests.find(r=>r.id===id);
  if(letter)return tr(...letter.title);
  const challenge=challenges(s,book).find(r=>r.id===id);
  if(challenge)return tr(...challenge.title)+(challenge.kind==='daily'?tr(' · Harian',' · Daily'):tr(' · Mingguan',' · Weekly'));
  const mission=missions.find(m=>m.id===id);
  return mission?localized(mission.name,lang):'';
 }
 function celebrate(title:string,amount:number){
  stationCue('reward');
  toast.hidden=false;
  toast.replaceChildren(image(icons.rewards),el('strong',title),el('b','+'+fmt(amount)));
  for(let i=0;i<7;i++){
   const coin=image('./assets/Game_UI_Kit_V1/03_icons/icon_money.png');
   coin.style.setProperty('--coin',String(i-3));
   toast.append(coin);
  }
  clearTimeout(toastTimer);
  toastTimer=setTimeout(()=>{toast.hidden=true;},1850);
 }
 function collect(id:string){
  const amount=collectReward(s,id);
  if(!amount)return;
  changed();
  render(page,true);
  celebrate(rewardName(id),amount);
 }
 function take(id:string){
  return action(tr('Ambil +','Claim +')+fmt(ready.get(id)!),()=>collect(id),'journal-primary');
 }
 function pin(id:string){
  const selected=book.pin===id;
  const button=action(selected?tr('Ikuti cerita','Track story'):tr('Sematkan','Pin'),()=>{
   if(selected)delete book.pin;
   else book.pin=id;
   changed();
   render(page,true);
  });
  button.setAttribute('aria-pressed',String(selected));
  return button;
 }
 function progress(label:string,value:number,target:number){
  const row=el('div',undefined,'journal-progress');
  const done=value>=target;
  row.append(el('span',label),el('b',done?'✓':fmt(Math.floor(value))+' / '+fmt(target)),meter(value,target,label));
  if(done)row.classList.add('complete');
  return row;
 }
 function talk(key:keyof typeof dialogueCast,copy:string,happy=false){
  const strip=el('div',undefined,'journal-talk');
  const text=el('div');
  const actor=dialogueCast[key];
  text.append(el('strong',tr(...actor.name)),el('p',copy));
  strip.append(portrait(key,happy),text);
  return strip;
 }
 function dispatchText(job:DispatchJob){
  const time=(minute:number)=>clock({...s,minute}).time;
  if(job.status==='offer')return tr('Jawab sebelum ','Respond by ')+time(job.deadline);
  if(job.status==='accepted')return time(job.at)+' · '+jobGoal(job,tr);
  return job.status==='won'?tr('Berhasil · +','Completed · +')+job.reward:tr('Terlewat · tanpa denda','Missed · no penalty');
 }
 function track(storyOnly=false):Focus|undefined{
  const id=storyOnly?undefined:book.pin;
  if(id==='city'&&book.city){
   const {active,progress}=book.city;
   const project=projects[active];
   return {title:tr(project.name[0],project.name[1]),objective:tr(project.goal[0],project.goal[1]),value:progress[active]??0,target:project.target,
    button:tr('Kelola','Manage'),route:project.route};
  }
  const event=book.community?.event;
  const job=s.rail.traffic?.job;
  if(job&&id===jobPin(job)&&job.status!=='declined'){
   return {title:tr(...jobNames[job.kind]),objective:dispatchText(job),value:Number(job.status==='won'),target:1,
    button:tr('Pos wesel','Signal box'),route:'rail:traffic'};
  }
  if(id==='event'&&event?.plan&&event.plan!=='pass'&&!event.won){
   const early=s.minute<event.from;
   const title=occasionName(event,tr);
   return {title,objective:early?tr('Mulai hari ','Starts on day ')+(event.from/1440+1)+' · '+objective(event,tr):objective(event,tr),
    value:event.value??0,target:event.goal!,button:tr('Rencana acara','Event plan'),route:'book:agenda'};
  }
  if(id){
   const request=requests.find(r=>r.id===id);
   const challenge=challenges(s,book).find(row=>row.id===id);
   if(ready.has(id))return {title:rewardName(id),objective:tr('Hadiah siap diambil','Reward ready'),value:1,target:1,button:tr('Ambil hadiah','Collect reward'),route:'book:rewards'};
   if(request&&book.letters[id]==='accepted'){
    const [value,target]=request.progress?.(s)??[0,1];
    return {title:tr(...request.title),objective:tr(...request.goal),value,target,button:tr('Bantu ','Help ')+tr(...dialogueCast[request.speaker].name),route:request.route};
   }
   if(challenge)return {title:challenge.kind==='daily'?tr('Harian','Daily'):tr('Mingguan','Weekly'),objective:tr(...challenge.title),value:challenge.value,target:challenge.task.target,button:tr('Lihat tugas','View task'),route:challenge.route};
  }
  if(openingMission(s))return;
  const chapter=campaignStatus(s).current;
  const task=campaignTasks(s).find(t=>!t.done);
  const goal=chapter?.objectives.find(o=>o.id===task?.id);
  if(!chapter||!goal||!task)return;
  let route=task.route;
  let button=tr('Lihat tujuan','View goal');
  if(task.id==='contract-trips'){
   route=secondDailyContractRoute(s);
   if(route==='progress:0'){route='time:next';button=tr('Ke keberangkatan »','Next departure »');}
   else button=tr('Kontrak harian','Daily contracts');
  }
  if(task.id.startsWith('level-'))button=tr('Lihat renovasi','View renovation');
  return {title:tr(chapter.titleId,chapter.titleEn),objective:tr(goal.labelId,goal.labelEn),value:goal.value,target:goal.target,button,route};
 }
 function newspaper(){
  const city=book.city;
  const plan=city?.districts;
  if(plan){
   const nav=el('div',undefined,'town-switch');
   for(const [i,name] of [tr('Proyek','Projects'),tr('Kawasan','Districts')].entries()){
    const pick=action(name,()=>{districtView=i===1;render('story');});
    pick.setAttribute('aria-pressed',String(districtView===(i===1)));
    nav.append(pick);
   }
   paper.append(nav);
   if(districtView){
    paper.append(districtPage(s,tr,()=>{changed();render('story',true);},key=>go('district:'+key)));
    return;
   }
  }
  const title=el('article',undefined,'city-gazette');
  title.append(el('h3',tr('Warta Kota','Town Gazette')+' · '+tr('Hari ','Day ')+clock(s).day),
   el('strong',s.name+' · '+cityRank(city)+' / 5 '+tr('proyek selesai','projects complete')));
  if(!plan)title.append(el('p',tr('Pilih proyek pertama untuk membuka pembangunan kawasan.','Choose a project to unlock district development.')));
  else{
   const ready=districts.filter(k=>districtOffer(plan,k).ready);
   if(ready.length)title.append(action(tr('Siap dibangun · ','Ready to build · ')+ready.map(k=>districtName(k,tr)).join(', '),()=>{districtView=true;render('story');}));
  }
  const news=city?.news;
  if(news)title.append(el('p',tr('Hari ','Day ')+news.day+' · '+tr(projects[news.project].name[0],projects[news.project].name[1])+tr(' meraih penghargaan kota!',' wins a city award!')));
  const report=dailyPaper(s,tr,go);
  if(report)title.append(report);
  const yesterday=s.progress.performance?.find(row=>row.day===clock(s).day-1);
  if(yesterday)title.append(el('p',tr(`Kemarin ada ${yesterday.boarded} penumpang naik dan ${yesterday.completed} perjalanan selesai.`,
    `Yesterday ${yesterday.boarded} boarded and ${yesterday.completed} trips finished.`)));
  title.append(el('small',tr('Pilih satu fokus. Kemajuan tersimpan saat berganti. Setiap proyek memberi 450 koin di Hadiah.',
   'Choose one focus. Switching keeps progress. Each project awards 450 coins in Gifts.')));
  title.append(link(tr('Jaringan antarkota','Rail network'),'network'),link(tr('Identitas & album','Identity & album'),'studio'));
  paper.append(title);
  if(city)paper.append(identityChoices(s,tr,changed));
  for(const key of projectKeys){
   const project=projects[key],value=city?.progress[key]??0;
   const card=el('article');
   card.style.borderLeft='5px solid #'+project.color.toString(16);
   card.append(el('h4',tr(project.name[0],project.name[1])),progress(tr(project.goal[0],project.goal[1]),value,project.target));
   if(value>=project.target)card.append(el('strong',tr('✓ Tuntas','✓ Complete')));
   else if(city?.active===key)card.append(el('small',tr('Sedang berjalan','In progress')),pin('city'),link(tr('Kelola','Manage'),project.route,true));
   else card.append(action(tr('Pilih fokus','Choose focus'),()=>{
    if(startProject(s,key)){changed();render('story',true);}
   }));
   paper.append(card);
  }
 }
 function story(){
  if(s.progress.level>=2){
   switcher(tr('Kampanye','Campaign'),tr('Warta Kota','Town Gazette'));
   if(subpage){newspaper();return;}
  }
  const {current,completedStages,metrics}=campaignStatus(s);
  const route=el('div',undefined,'chapter-line');
  for(const [i,chapter] of campaignChapters.entries()){
   const stop=el('span',i<completedStages?'✓':String(i+1));
   stop.title=tr(chapter.titleId,chapter.titleEn);
   if(i===completedStages)stop.setAttribute('aria-current','step');
   if(i<completedStages)stop.className='passed';
   route.append(stop);
  }
  paper.append(route);
  const card=el('article',undefined,'journal-story');
  if(current){
   const cast=['ratri','bayu','sari','intan','damar','lestari','wira','ratri'] as const;
   const first=openingMission(s);
   const summary=first?.step==='contract'?tr('Pilih kontrak pengumpan. Mitra kita sudah menyiapkan kereta dan awaknya!','Choose a feeder contract. Our partner has the train and crew ready!'):
    first?.step==='schedule'?tr('Tawaran sudah kita terima. Pilih jam tiba dan peron untuk mengaktifkan layanan.','Offer accepted! Choose an arrival time and platform to start the service.'):
    first?.step==='run'?tr('Jadwal aktif! Mari ke peron untuk menyambut kereta pertama.','Timetable ready! Meet the first train at the platform.'):
    tr(current.summaryId,current.summaryEn);
   card.append(el('h3',tr(current.titleId,current.titleEn)),talk(cast[completedStages],summary));
   for(const goal of current.objectives){
    const suffix=goal.unit==='%'?' (%)':'';
    card.append(progress(tr(goal.labelId,goal.labelEn)+suffix,goal.value,goal.target));
   }
   if(first)card.append(el('small',tr('Hadiah keberangkatan pertama · +500','First departure bonus · +500')));
   if(first?.step==='run')card.append(action(tr('Pantau kereta','Watch train'),()=>{
    delete book.pin;changed();dialog.close();
   },'journal-primary'));
   else if(first){
    card.append(link(first.step==='contract'?tr('Pilih kontrak','Choose contract'):tr('Atur jadwal','Set timetable'),first.route,true));
   }
   else{
    const task=track(true);
    if(task)card.append(link(task.button,task.route,true));
   }
   if(book.pin&&first?.step!=='run')card.append(pin(book.pin));
  }else card.append(talk('ratri',tr('Terminal Nasional! Kini kamu bebas menentukan arah stasiun ini.','National Terminal! Shape the future of your station.'),true));
  paper.append(card);
  const out=Object.values(s.commerce.shops).filter(shop=>shop.open!==shop.close&&!assortment[shop.kind].some(sku=>availableProduct(shop,sku)));
  if(out.length){
   const stock=el('article');
   const need=Object.values(purchaseNeeds(s.commerce,s.regional.cargoOrders)).some(n=>n>0);
   stock.append(talk('intan',need?tr('Rak toko kosong. Yuk, pesan bahan sebelum pelanggan berikutnya datang.','The shelves are bare. Let’s order supplies before more customers arrive.'):
    tr('Rak toko kosong. Periksa pengiriman dan penugasan porter, ya.','The shelves are bare. Check incoming deliveries and porter assignments.')));
   stock.append(need?link(tr('Pesan stok','Order supplies'),'commerce:needs'):link(tr('Buka gudang','View warehouse'),'commerce:stock'));
   paper.append(stock);
  }
  const reopening=book.reopening;
  if(reopening&&reopening.days<3){
   const grant=el('article');
   grant.append(progress(tr('Bantuan gaji · hari dengan perjalanan tepat waktu','Wage grant · days with on-time trips'),reopening.days,3),
    el('small',tr('Hingga 150 koin per hari. Ambil di Hadiah.','Up to 150 coins a day. Collect in Gifts.')));
   paper.append(grant);
  }
  for(const {grant,goals,paid} of stationGrantProgress(s,metrics)){
   const box=el('article');
   box.append(el('h4',tr(...grant.title)),el('small',tr(paid?'Diterima':'Bantuan otomatis',paid?'Received':'Automatic grant')+' · +'+fmt(grant.amount)));
   if(!paid){
    for(const g of goals)box.append(progress(tr(g.id,g.en),g.value,g.target));
    if(grant.action)box.append(link(tr(grant.action[0],grant.action[1]),grant.action[2]));
    if(grant.id==='grant-daily')box.append(link(tr('Cek kontrak harian','Check daily contracts'),secondDailyContractRoute(s)));
   }
   paper.append(box);
  }
 }
 function letters(){
  switcher(tr('Kotak surat','Inbox'),tr('Sahabat','Friends'));
  const riders=book.regulars??[];
  for(const [index,r] of riders.entries()){
   if(!subpage&&(r.read??0)>=regularChapter(r))continue;
   paper.append(regularLetter(r,index,tr,talk,()=>{
    r.read=regularChapter(r);changed();render('letters',true);
   },()=>s.minute,()=>{changed();render('letters',true);}));
  }
  if(subpage){paper.append(town().friends());return;}
  const event=book.community?.event;
  if(event&&!event.plan){
   const b=action(occasionName(event,tr)+' ›',()=>render('agenda'),'town-invite');
   b.prepend(portrait(event.host));
   paper.append(b);
  }
  const order={new:0,ready:1,accepted:2,later:3,paid:4};
  const sorted=requests.filter(r=>book.letters[r.id]).sort((a,b)=>order[book.letters[a.id]]-order[book.letters[b.id]]);
  if(!sorted.length&&!riders.some(r=>(r.read??0)<regularChapter(r)))paper.append(talk('ratri',tr('Belum ada surat. Temui warga saat stasiun mulai ramai!','No mail yet. Meet the locals as the station gets busier!')));
  for(const r of sorted){
   const status=book.letters[r.id];
   const card=el('article',undefined,'request-letter');
   card.dataset.letter=r.id;
   const done=status==='paid';
   card.append(el('h3',tr(...r.title)),talk(r.speaker,done?tr('Terima kasih sudah membantu!','Thanks for helping!'):tr(...r.message),done));
   const label=tr(...r.goal);
   card.append(r.progress&&!done&&!ready.has(r.id)?progress(label,...r.progress(s)):el('strong',label));
   if(!ready.has(r.id))card.append(el('small',(done?'✓ ':'')+'+'+fmt(r.reward)));
   if(ready.has(r.id))card.append(take(r.id));
   else if(status==='accepted')card.append(link(tr('Ke lokasi','Go there'),r.route,true),pin(r.id));
   else if(!done){
    const respond=(accept:boolean)=>{
     if(!acceptLetter(s,r.id,accept))return;
     changed();
     render('letters',true);
     if(accept)paper.querySelector<HTMLElement>('[data-letter="'+r.id+'"]')?.scrollIntoView({block:'nearest'});
    };
    card.append(action(tr('Terima','Accept'),()=>respond(true),'journal-primary'));
    if(status==='new')card.append(action(tr('Nanti','Later'),()=>respond(false)));
    else card.append(el('small',tr('Ditunda','Deferred')));
   }
   paper.append(card);
  }
 }
 function calendar(){
  const report=dailyPaper(s,tr,go);
  if(report)paper.append(report);
  const community=town();
  const job=s.rail.traffic?.job;
  if(job&&job.status!=='declined'){
   const card=el('article',undefined,'festival-ticket');
   card.append(el('h3',tr('Operator · ','Operator · ')+tr(...jobNames[job.kind])),el('strong',dispatchText(job)));
   if(job.status==='offer'||job.status==='accepted'){
    if(job.status==='offer')card.append(el('p',clock({...s,minute:job.at}).time+' · '+jobGoal(job,tr)));
    card.append(el('small',tr('Imbalan otomatis +','Automatic reward +')+job.reward),link(tr('Pos wesel','Signal box'),'rail:traffic',true),pin(jobPin(job)));
    if(operatorGoal(s))card.append(link(tr('Percepat ke tugas »','Skip to task »'),'time:operator'));
   }
   paper.append(card);
  }
  paper.append(link(tr('Suara warga','Passenger voices'),'voices'));
  if(s.progress.level>=2)paper.append(helpDesk(s,tr,lang,()=>{changed();render('agenda',true);},go),seasonCard(s,tr,()=>{changed();render('agenda',true);}));
  const shift=book.shift;
  if(shift&&shift.status!=='skip'){
   const [id,en,task,goal,target,route]=incidents[shift.kind];
   const card=el('article',undefined,'festival-ticket');
   card.append(el('h3',tr(id,en)),progress(tr(task,goal),shift.value,target));
   if(shift.status==='done')card.append(el('strong',tr('✓ 120 koin di Hadiah','✓ 120 coins in Gifts')));
   else{
    card.append(el('p',tr('Sampai tengah malam · 120 koin. Bantuan mempercepat layanan tiket 25% selama tugas.',
     'Until midnight · 120 coins. Help speeds up ticket service by 25% during this job.')));
    if(shift.status==='open')for(const choice of ['solo','help','skip'] as const){
     const label=choice==='solo'?tr('Tangani sendiri','Take it on'):choice==='help'?tr('Panggil bantuan · 35','Call for help · 35'):tr('Lewati','Skip');
     const b=action(label,()=>{if(shiftChoice(s,shift.day,choice)){changed();render('agenda',true);}});
     b.disabled=choice==='help'&&s.money<35;
     card.append(b);
    }
    else card.append(link(tr('Ke lokasi','Go to task'),route,true));
   }
   paper.append(card);
  }
  const invitation=community.invitation(),recap=community.recap();
  if(invitation)paper.append(invitation);
  if(recap)paper.append(recap);
  const rows=challenges(s,book);
  for(const kind of ['daily','weekly'] as const){
   const title=kind==='daily'?tr('Hari ','Day ')+String(book.daily.index+1):tr('Pekan ','Week ')+String(book.weekly.index+1);
   paper.append(el('h3',title));
   const tasks=rows.filter(r=>r.kind===kind);
   if(!tasks.length)paper.append(el('p',tr('Aktifkan layanan atau buka toko untuk periode berikutnya.','Start a service or open a shop for the next period.')));
   for(const row of tasks){
    const card=el('article');
    card.append(progress(tr(...row.title),row.value,row.task.target));
    if(row.task.paid)card.append(el('small',tr('Sudah diambil','Collected')));
    else if(ready.has(row.id))card.append(take(row.id));
    else card.append(el('small','+'+fmt(row.reward)),pin(row.id),link(tr('Lihat','View'),row.route));
    paper.append(card);
   }
  }
  paper.append(el('h3',tr('Acara daerah','Regional events')));
  const events=agenda(s);
  if(!events.some(entry=>entry.event))paper.append(el('p',tr('Tidak ada acara dalam tujuh hari ke depan.','No events in the next seven days.')));
  for(const {day,event} of events){
   if(!event)continue;
   const names={festival:tr('Festival','Festival'),trade:tr('Pekan niaga','Trade fair'),holiday:tr('Liburan','Holiday')};
   const card=el('article',undefined,'festival-ticket');
   card.append(el('strong',tr('Hari ','Day ')+day+' · '+names[event.id]),el('p',event.cities.join(', ')+tr(' · Permintaan +',' · Demand +')+Math.round((event.multiplier-1)*100)+'%'));
   const offer=s.regional.offers.find(o=>o.specialEvent?.eventId===event.id&&o.expiresAt>s.minute);
   if(offer)card.append(link(tr('Lihat penawaran','View offer'),'region:offer:'+offer.id));
   paper.append(card);
  }
 }
 function medals(){
  switcher(tr('Medali','Medals'),tr('Koleksi','Collection'));
  if(subpage){paper.append(town().collection());return;}
  const count=missions.filter(m=>s.progress.claimed.includes(m.id)).length;
  paper.append(el('h3',tr('Album medali','Medal album')+' · '+count+'/'+missions.length));
  const grid=el('div',undefined,'medal-grid');
  for(const m of missions){
   const paid=s.progress.claimed.includes(m.id);
   const card=el('article',undefined,'medal');
   card.dataset.state=paid?'paid':ready.has(m.id)?'ready':'locked';
   const emblem=el('div');
   const symbol=m.id.startsWith('passengers')?'passengers':m.id.startsWith('tickets')?'ticket':
    m.id.startsWith('platform')?'platform':m.id.startsWith('contract')?'route':
    m.id.startsWith('retail')?'bag':{rail:'train',station:'upgrade',commerce:'shop'}[m.category];
   emblem.append(image('./assets/Game_UI_Kit_V1/03_icons/icon_'+symbol+'.png'));
   card.append(emblem,el('strong',localized(m.name,lang)));
   if(paid)card.append(el('small','✓ +'+fmt(m.reward)));
   else if(ready.has(m.id))card.append(take(m.id));
   else card.append(meter(m.metric(s),m.target,localized(m.name,lang)),el('small',fmt(m.metric(s))+' / '+fmt(m.target)+' · +'+fmt(m.reward)));
   grid.append(card);
  }
  paper.append(grid);
 }
 function gifts(){
  if(ready.size>1){
   const total=Array.from(ready.values()).reduce((sum,amount)=>sum+amount,0);
   const all=action(tr('Ambil semua','Claim all')+' · +'+fmt(total),()=>{
    const amount=collectAllRewards(s);
    if(!amount)return;
    changed();
    render('rewards');
    celebrate(tr('Semua hadiah','All rewards'),amount);
   },'journal-primary take-all');
   paper.append(all);
  }
  if(!ready.size)paper.append(talk('ratri',tr('Semua hadiah sudah diambil. Cek agenda untuk tantangan berikutnya!','All caught up! Check the agenda for your next challenge.'),true));
  for(const [id] of ready){
   const row=el('article',undefined,'gift-row');
   row.append(image(icons.rewards),el('strong',rewardName(id)),take(id));
   paper.append(row);
  }
 }
 function render(next:Page,keep=false){
  if(page!==next)subpage=false;
  page=next;
  const scroll=keep?paper.scrollTop:0;
  paper.replaceChildren();
  update(true);
  for(const [key,button] of buttons)button.setAttribute('aria-pressed',String(key===page));
  const views={story,letters,agenda:calendar,medals,rewards:gifts};
  views[page]();
  paper.scrollTop=scroll;
 }
 let lastDistrictDay=book.city?.districts?.history.at(-1)?.day??0;
 let cityAwards=cityRank(book.city);
 let lastLevel=s.progress.level;
 let lastWins=book.community?.wins??0;
 const news=el('div',undefined,'town-news');
 news.setAttribute('role','status');
 news.hidden=true;
 shortcuts.append(news);
 let noticeTimer:ReturnType<typeof setTimeout>;
 function announce(copy:string){
  news.textContent=copy;
  news.hidden=false;
  stationCue('reward');
  clearTimeout(noticeTimer);
  noticeTimer=setTimeout(()=>{news.hidden=true;},3900);
 }
 let editionDay=Math.floor(s.minute/1440);
 let lastMinute=-1;
 let lastFocus:Focus|undefined;
 function update(force=false){
  const minute=Math.floor(s.minute);
  if(!force&&lastMinute===minute&&s.progress.book===book)return lastFocus;
  lastMinute=minute;
  book=beginTasks(s);
  ready=availableRewards(s,book);
  const day=Math.floor(s.minute/1440);
  if(day>editionDay){
   editionDay=day;
   announce(tr('Kabar stasiun tersedia di Agenda','Station gazette available in Agenda'));
  }
  const latest=book.city?.districts?.history.at(-1);
  if(latest&&latest.day>lastDistrictDay){
   lastDistrictDay=latest.day;
   if(latest.earned.length)announce(tr('Cap kawasan baru · Warta Kota','New district stamps · Town Gazette'));
  }
  const rank=cityRank(book.city);
  if(rank>cityAwards)announce(tr('Proyek kota selesai! Ambil 450 koin.','Project complete! Collect 450 coins.'));
  cityAwards=rank;
  const wins=book.community?.wins??0;
  if(wins>lastWins)announce(tr('Acara sukses! Hadiah siap diambil.','Event complete! Collect your reward.'));
  if(s.progress.level>lastLevel)announce(tr('Renovasi selesai! Tingkat ','Renovation complete! Level ')+s.progress.level);
  lastWins=wins;
  lastLevel=s.progress.level;
  const event=book.community?.event;
  const invite=!!event&&!event.plan;
  const job=s.rail.traffic?.job;
  if(book.pin?.startsWith('dispatch:')&&(!job||jobPin(job)!==book.pin||job.status==='declined'))delete book.pin;
  buttons.get('agenda')!.dataset.count=invite||job?.status==='offer'||book.call?.mode==='open'||book.shift?.status==='open'?'!':'';
  const mail=unread();
  nextLetter=mail[0];
  for(const [key,badge] of badges){
   const count=key==='letters'?mail.length+Number(invite)+(book.regulars??[]).filter(r=>(r.read??0)<regularChapter(r)).length:ready.size;
   if(buttons.get(key)!.dataset.count===String(count||''))continue;
   badge.hidden=count===0;
   badge.querySelector('strong')!.textContent=String(count);
   badge.title=pages[key]+' · '+count;
   badge.setAttribute('aria-label',badge.title);
   buttons.get(key)!.dataset.count=count?String(count):'';
  }
  lastFocus=track();
  return lastFocus;
 }
 function placeMarker(camera:Phaser.Cameras.Scene2D.Camera,enabled:boolean,
  people:ReadonlyMap<number,{sprite:Phaser.GameObjects.Sprite}>,
  staff:ReadonlyMap<number,{image:Phaser.GameObjects.Sprite}>){
  if(!enabled||!nextLetter){marker.hidden=true;return;}
  const role=({nisa:'ticket',bayu:'platform',intan:'cook',damar:'workshop',ratri:'dispatcher'} as Record<string,string>)[nextLetter.speaker];
  const worker=role&&s.staff.employees.find(e=>e.role===role&&e.active);
  const actor=worker?staff.get(worker.id)?.image:!role?people.get(s.passengers.people.find(p=>{
   const sprite=people.get(p.id)?.sprite;
   return p.kind==='visitor'&&sprite?.active&&camera.worldView.contains(sprite.x,sprite.y);
  })?.id??-1)?.sprite:undefined;
  if(!actor?.active||actor.alpha<.8){marker.hidden=true;return;}
  const px=(actor.x-camera.midPoint.x)*camera.zoom+camera.width/2;
  const py=(actor.y-23-camera.midPoint.y)*camera.zoom+camera.height/2;
  marker.hidden=px<22||px>camera.width-55||py<33||py>camera.height-12;
  if(marker.hidden)return;
  marker.style.left=Math.round(px)+'px';
  marker.style.top=Math.round(py)+'px';
  marker.title=tr(...nextLetter.title);
  marker.setAttribute('aria-label',marker.title);
 }
 return {dialog,shortcuts,marker,open,update,placeMarker,wave};
}
