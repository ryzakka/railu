import {drawTruck} from './road-freight';
import {reactionFrame} from './refined-poses';
import {studyWalk} from './walk-study';
import {reviewsPanel} from './review-ui';
import {networkPanel} from './network-ui';
import {studioPanel,signText,colors} from './station-studio';
import {collapsible} from './map-controls';
import {roadRate,streetTransport,streetWeather} from './road-life';
import {platformCue} from './platform-sequence';
import {mapActions,type MapChoice} from './map-actions';
import {routine,riderDetails} from './rider-routine';
import {ticketBoost} from './service-pressure';
import {neighbourhood} from './diorama-layout';
import {plotDistrict} from './districts';
import {counterLife,hallLife} from './hall-life';
import {Forecourt} from './forecourt';
import {JunctionArt} from './junction-art';
import {crossingX,junctionPose} from './junction';
import {trafficNotice,signalStaff} from './traffic-life';
import {visibleTrips} from './through-traffic';
import {scenicView} from './scenic-view';
import {drawDepotArt,preloadDepotArt,updateDepotArt,type DepotArt} from './depot-art';
import {drawGrass,createLandscape} from './terrain-art';
import {operationsHud,operationsPanel} from './operations-board';
import {isStationService,serviceOccupancy,serviceFee,serviceSpecs} from './station-services.ts';
import {platformNotices,platformNoticeTime} from './platform-information.ts';
import {drawPlatformNotices} from './platform-information-ui.ts';
import {gateTile,mainGateSite,ticketGateOpen} from './ticket-gates.ts';
import {decorations,isDecoration,isWaitingSeat,isLocker} from './catalog.ts';
import {contractPanel,type ContractListPosition} from './contract-ui';
import {activateDepot,layoutDepot,depotHeight,depotWidth,depotStart,depotTrackRow,berthPosition,parkedFleet,unitLength,deliveryVisible,couplingPoses,retiringEngine,workshopUnitPosition} from './depot';
import {holdConnection,allowsPassengers as passengerService,platformUsage} from './railway';
import {architectureEditor} from './architecture-ui';
import {shellCell,shapedRoof,warehousePoint,warehouseCells,customWarehouse} from './architecture';
import {workforceView} from './workforce-ui';
import {type Employee,facilityRoles,jobSlots,effectiveFacility,staffName,onShift,warehouseFacility,platformFacility,roleLabel} from './employees.ts';
import {SaveQueue,lockControls} from './release-safety';
import {hubs,workspaceLanding,workspaceSections,constructionGroup,type Hub} from './navigation';
import {StationClocks,refinedRoof,hallPalette} from './refined-architecture';
import {roofSections,roofPalette} from './architecture-view';
import {sampleBoarding,damp,zoomScroll,trafficPose,type BoardingEvent} from './living-motion';
import {porterUsesTrolley,staffTaskTexture} from './staff-appearance';
import {gestureFrame,staffGesture} from './refined-poses';
import actorAtlases from './actor-atlases.json';
import {variants,variantKey,moduleSide,passengerPose,waitingSeatLooks} from './asset-variants';
import {rollingTexture} from './rolling-visuals';
import {ActorMotion} from './actor-motion';
import {trainMotion,orderedCars,carIndex,doorFrame} from './train-motion';
import {terrainHash,gardenBeds,wallFixtures,windowColumns,staffPose,actorFade} from './scene-detail';
import type {Cell,Passenger} from './passengers';
import {WorldVisuals} from './world-visuals';
import {tripBell} from './lane-bells';
import {bellPanel} from './bell-ui';
import {WorldAudio} from './world-audio';
import {isFloor,isStructure,isSubgrid} from './catalog';
import {progressionPanel} from './progression-ui';
import {parcels,recordCash,sideDoor,campaignStatus,syncCampaignProgress} from './progression';
import {cloud,identity,remote,push} from './cloud';
import {managementPanel} from './management-ui';
import {machineTicketRate} from './ticket-machines';
import {productivity,presentWorker,staffedShop,binCapacity} from './employees';
import Phaser from 'phaser';
import assets from './assets.json';
import {TILE,WIDTH,HEIGHT,catalog,freshGame,valid,build,move,remove,advance,clock,buildArea,extendShop,rotate,undoConstruction,canPlaceDoor,type ConstructionUndo,type Item,type Kind,type State} from './state';
import {save,load,loadRecord} from './save';
import './style.css';
import './station-ui.css';
import './event-time.css';
import './station-life.css';
import './task-book.css';
import './community.css';
import './graphics-theme.css';
import './refined-interface.css';
import {markIcon} from './interface-icons';
import {assetPreview} from './asset-ui';
import {GraphicsTheme,titleTrain} from './graphics-theme';
import {communityWorld} from './community-world';
import {taskBook,type Page} from './task-book-ui';
import {checkLetters} from './task-book';
import {stationChatter} from './station-chatter';
import {titleScreen} from './title-screen';
import {preferences,applyPreferences,syncAudio,clickSound,stationCue,catalogMatches,alerts} from './experience';
import {openExperience,openStationDialogue} from './experience-ui';
import {firstTrainBriefing,stationDialogueQueue,type StationDialogue} from './station-dialogue';
import {openingCatalogRoute,openingMission,firstContractTripCompleted} from './opening-mission';
import {refreshOffers} from './regional.ts';
import {awardStationGrants} from './station-grants.ts';
import {stationIncomeLayer} from './station-income-ui.ts';
import type {StationIncome} from './station-income.ts';
import {eventSpeed,operatorGoal,watchService,nextDepartureGoal,timeGoalResult,type TimeGoal} from './event-time';
import {eventTimePanel} from './event-time-ui';
import {openingMissionHud} from './opening-mission-ui';
import {length,platformStart,type Car} from './railway';
import {railwayPanel} from './rail-ui';
import {bridgeX,findPath,reputation,topology} from './passengers';
import {commercialPanel} from './commercial-ui';
import {isOpen,isShop,assortment,availableProduct,shopNeeds,shopOutOfStock,purchaseNeeds} from './commercial';
import {passengerPanel,type PassengerOverlay} from './passenger-ui';
import {passengerDensity} from './passenger-life.ts';
const app=document.querySelector<HTMLDivElement>('#app')!;
const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)');
applyPreferences();
app.addEventListener('click',e=>{if(e.target instanceof Element&&e.target.closest('button')&&!e.composedPath().some(n=>n instanceof Element&&n.classList.contains('bell-panel')))clickSound();if(preferences.music)syncAudio();});
document.addEventListener('visibilitychange',syncAudio);
let game:Phaser.Game|undefined, state:State, slot=1, speed=1, tool:'select'|'move'|'remove'|'duplicate'|'rotate'|'extend'|Kind='select', selected=0, lang=localStorage.getItem('rail-u-language')==='en'?'en':'id', lastSave=0;
let progressUI:ReturnType<typeof progressionPanel>|undefined, progressRefresh=0;
let campaignHud:ReturnType<typeof campaignStatus>|undefined,campaignHudAt=0,campaignHudStage=0;
let owner='',cloudRevision:number|null|undefined=undefined,cloudBusy=false,lastCloud=0,cashCheckpoint=0;
const themeKey=(k:string)=>{const candidate=`theme${state.progress.level}_${k}`;return Object.hasOwn(assets,candidate)?candidate:k;};
let managementUI:ReturnType<typeof managementPanel>|undefined,managementRefresh=0;
let commerceUI:ReturnType<typeof commercialPanel>|undefined,commerceRefresh=0;
let passengerUI:ReturnType<typeof passengerPanel>|undefined;
let railUI:ReturnType<typeof railwayPanel>|undefined, railRefresh=0;
const tr=(id:string,en:string)=>lang==='id'?id:en;
const uiBase='./assets/Game_UI_Kit_V1/03_icons/';
function iconButton(label:string,icon:string,action:()=>void){const b=document.createElement('button');b.type='button';b.title=label;b.setAttribute('aria-label',label);const img=document.createElement('img');img.src=icon==='journal'?'./assets/rc10-logistics/book.png':uiBase+'icon_'+icon+'.png';img.alt='';img.className='game-icon';markIcon(img);const text=document.createElement('span');text.textContent=label;b.append(img,text);b.onclick=action;return b;}
function editing(){const el=document.activeElement;return el instanceof HTMLElement&&!!el.closest('input,textarea,select,button,[contenteditable=true]');}

const names:Record<Exclude<Kind,keyof typeof decorations>,[string,string]>={floor:['Lantai','Floor'],bench:['Bangku','Bench'],lamp:['Lampu','Lamp'],cafe:['Kafe','Cafe'],ticket:['Loket','Tickets'],ticketMachine:['Mesin tiket','Ticket machine'],ticketGate:['Gerbang tiket','Ticket gate'],market:['Minimarket','Market'],restaurant:['Restoran','Restaurant'],bakery:['Toko roti','Bakery'],flower:['Toko bunga','Flower shop'],souvenir:['Suvenir','Souvenir shop'],news:['Kios koran','Newsstand'],toilet:['Toilet','Restroom'],bin:['Tempat sampah','Bin'],floorA:['Lantai terakota','Terracotta floor'],floorB:['Lantai kotak','Checker floor'],floorPaving:['Lantai batu','Paving'],partitionH:['Sekat kayu ↔','Wood partition ↔'],partitionV:['Sekat kayu ↕','Wood partition ↕'],glassH:['Sekat kaca ↔','Glass partition ↔'],glassV:['Sekat kaca ↕','Glass partition ↕'],pillar:['Tiang','Column'],wallH:['Dinding horizontal','Horizontal wall'],wallV:['Dinding vertikal','Vertical wall'],doorway:['Pintu terbuka','Open doorway'],shopModule:['Modul toko','Shop module'],infoDesk:['Meja informasi','Information desk'],platformBoard:['Papan informasi peron','Platform information board'],informationKiosk:['Kios informasi','Information kiosk'],staffRest:['Bangku istirahat staf','Staff rest bench'],diningTable:['Meja makan','Dining table'],premiumBench:['Bangku premium','Premium bench'],waitingSeat:['Kursi tunggu','Waiting seat'],waitingSeatRow:['Deret kursi tunggu','Waiting seat row'],planter:['Tanaman hias','Planter'],queueBarrier:['Pembatas antrean','Queue barrier'],clockPole:['Jam berdiri','Standing clock'],lockerSmall:['Loker kecil','Small luggage locker'],lockerDecor:['Loker bagasi','Luggage locker'],lockerLarge:['Loker besar','Large luggage locker'],recyclingDecor:['Stasiun daur ulang','Recycling station'],vendingDecor:['Mesin penjual otomatis','Vending machine'],atm:['ATM','ATM'],prayerRoom:['Musala','Prayer room'],clinic:['Pos kesehatan','First aid station'],lounge:['Ruang tunggu premium','Premium lounge'],securityPost:['Pos keamanan','Security post'],dispatchDesk:['Meja pengendali','Dispatch desk'],workshopDesk:['Meja bengkel','Workshop desk']};
function facilityName(kind:Kind){
 const label=isDecoration(kind)?decorations[kind].name:names[kind];
 return tr(label[0],label[1]);
}

function openOperations(selected?:string,platform?:number,tripId?:number){
 if(!closeWorkspaces())return;
 const scene=game?.scene.getScene('station') as Station|undefined;
 const panel=operationsPanel(state,lang,{navigate:openStationTask,follow:preferences.graphics==='refined'&&preferences.motion&&!reducedMotion.matches?id=>scene?.followTrain(id):undefined,focus:(platform,access)=>scene?.highlightPlatform(platform,access)},selected,tripId);
 mountWorkspace(panel,'rail','rail:operations');
 if(platform)scene?.highlightPlatform(platform);
}
function openStationTask(route:string){
 if(route.startsWith('bells:')){
  if(!closeWorkspaces())return;
  mountWorkspace(bellPanel(state,tr,changed,Number(route.slice(6))),'menu',route);return;
 }
 if(route==='voices'){
  if(!closeWorkspaces())return;
  mountWorkspace(reviewsPanel(state,tr,openStationTask,changed),'menu',route);return;
 }
 if(route==='network'){
  if(!closeWorkspaces())return;
  mountWorkspace(networkPanel(state,tr,changed,openStationTask),'menu',route);return;
 }
 if(route==='studio'){
  if(!closeWorkspaces()||!game)return;
  const panel=studioPanel(state,tr,changed,callback=>game!.renderer.snapshot(image=>callback(image as HTMLImageElement)));
  mountWorkspace(panel,'menu',route);return;
 }
 if(route.startsWith('rider:')){openPassengers(Number(route.slice(6)));return;}
 if(route.startsWith('district:')){
  const plot=neighbourhood(state.progress.level,state.progress.land).find(h=>route==='district:'+plotDistrict(h.x));
  if(plot&&closeWorkspaces()){
   const scene=game?.scene.getScene('station') as Station|undefined;
   scene?.focusPassenger({x:plot.x-.5,y:plot.y-3});
  }
  return;
 }
 if(route==='progress:3')route='book:medals';
 if(route.startsWith('book:')){
  if(!closeWorkspaces())return;
  cancelTimeGoal();
  if(tool!=='select')choose('select');
  journal.open(route.slice(5) as Page);
  return;
 }
 if(route==='build:bench'||route==='build:bin'||route==='build:platformBoard'){
  if(!closeWorkspaces())return;
  choose(route==='build:bench'?'bench':route==='build:bin'?'bin':'platformBoard');
  return;
 }
 if(route==='build:ticket-machine'){
  if(!closeWorkspaces())return;
  choose('ticketMachine');
  status(tr('Ketuk petak kosong di aula untuk memasang mesin tiket.','Tap a free tile in the hall to place the ticket machine.'));
  return;
 }
 if(route==='time:operator'){
  const goal=operatorGoal(state);
  if(goal&&closeWorkspaces())startTimeGoal(goal);
  else openStationTask('rail:traffic');
  return;
 }
 if(route.startsWith('watch:')){
  const goal=watchService(state,Number(route.slice(6)));
  if(!goal){status(tr('Jadwal sudah berubah.','Schedule changed.'));return;}
  if(closeWorkspaces())startTimeGoal(goal);
  return;
 }
 if(route.startsWith('departures:')){openOperations(route.slice('departures:'.length));return;}
 if(route.startsWith('commerce:')||route==='progress:4'||route==='region:2'){void openDestination(route,'business');return;}
 if(route.startsWith('queue:')){
  (game?.scene.getScene('station') as Station|undefined)?.focusTicketCounter(Number(route.split(':')[1]));
  return;
 }
 if(route==='time:next'||route==='time:occasion'){
  if(!closeWorkspaces())return;
  if(timeGoal){cancelTimeGoal();return;}
  const event=state.progress.book?.community?.event;
  const goal:TimeGoal|undefined=route==='time:occasion'&&event&&event.from>state.minute?
   {kind:'occasion',at:event.from,deadline:event.from}:nextDepartureGoal(state);
  if(goal)startTimeGoal(goal);
  else openStationTask('rail:schedule');
  return;
 }
 if(route==='time:events'){openEventTime();return;}
 if(route==='build'){app.querySelector<HTMLButtonElement>('button[data-hub=build]')?.click();return;}
 if(route.startsWith('staff:2:')){void openDestination(route,'station');return;}
 if(route.startsWith('region:1:')||route.startsWith('region:contract:')||route.startsWith('region:offer:')){void openDestination(route,'office');return;}
 if(route.startsWith('rail:')){void openDestination(route,'rail');return;}
 const hub=(Object.keys(hubs) as Hub[]).find(key=>hubs[key].tasks.some(task=>task.id===route));
 if(hub)void openDestination(route,hub);
}

function refreshEventClock(){
 const clockButton=app.querySelector<HTMLButtonElement>('.hud-clock');
 if(!clockButton)return;
 app.classList.toggle('time-jump-active',!!timeGoal);
 clockButton.title=timeGoal?tr('Hentikan percepatan waktu','Stop fast-forward'):tr('Percepat ke kejadian','Fast-forward to event');
 clockButton.setAttribute('aria-label',clockButton.title);
 clockButton.querySelector('span')!.textContent=timeGoal?'■':'»';
}
function configureEventClock(){
 const existing=app.querySelector<HTMLElement>('.hud-clock');
 if(!existing)return;
 const button=document.createElement('button');
 button.type='button';
 button.className=existing.className;
 const arrow=document.createElement('span');
 arrow.setAttribute('aria-hidden','true');
 button.append(...Array.from(existing.childNodes),arrow);
 button.onclick=()=>timeGoal?cancelTimeGoal():openEventTime();
 existing.replaceWith(button);
 timeGoal=undefined;
 refreshEventClock();
}
function cancelTimeGoal(nextSpeed=0){
 if(!timeGoal)return;
 timeGoal=undefined;
 refreshEventClock();
 speed=nextSpeed;
 refreshSpeed();
}
function startTimeGoal(goal:TimeGoal){
  if(tool!=='select')choose('select');
  openingFastForward=false;
  timeGoal=goal;
  refreshEventClock();
  speed=eventSpeed;
  refreshSpeed();
  status(goal.kind==='wave'?tr('Menjelang kedatangan penumpang…','Approaching the next wave…'):goal.kind==='operator'?tr('Menuju tugas operator…','Approaching the assignment…'):goal.kind==='watch'?tr('Memantau layanan yang sama…','Following this service…'):goal.kind==='occasion'?tr('Menuju awal acara…','Fast-forwarding to the event…'):goal.kind==='departure'?tr('Menuju keberangkatan berikutnya…','Fast-forwarding to the next departure…'):tr('Menuju penawaran perpanjangan…','Fast-forwarding to the renewal offer…'));
}
function openEventTime(){
 const alreadyOpen=!!app.querySelector('#event-time-menu');
 if(!closeWorkspaces())return;
 cancelTimeGoal();
 if(alreadyOpen)return;
 const panel=eventTimePanel(state,lang,startTimeGoal,openStationTask);
 mountWorkspace(panel,'menu','time:events');
}

function showExperience(kind:'settings'|'tutorial'|'alerts'){
 if(app.querySelector('dialog[open]'))return;
 cancelTimeGoal();
 const session=game,previousSpeed=speed;
 if(session){speed=0;refreshSpeed();}
 openExperience(app,lang,kind,session?state:undefined,()=>{
  if(session&&game===session){speed=previousSpeed;refreshSpeed();}
 },session?undefined:value=>{
  lang=value;localStorage.setItem('rail-u-language',lang);document.documentElement.lang=lang;menu();
 },session?openStationTask:undefined);
}
let statusTimer:ReturnType<typeof setTimeout>|undefined;function status(s:string){const e=document.querySelector('#status');if(!e)return;clearTimeout(statusTimer);e.textContent=s;if(s&&tool==='select')statusTimer=setTimeout(()=>{if(e.isConnected&&tool==='select')e.textContent='';},4500);}
function hud(){const c=clock(state);const minute=state.minute%1440;const world=document.querySelector<HTMLElement>('#world');const light=minute<320||minute>=1140?'night':'day';if(world&&world.dataset.light!==light)world.dataset.light=light;const e=document.querySelector<HTMLElement>('#money');if(e){const next=state.money.toLocaleString(lang==='id'?'id-ID':'en-US');if(e.textContent!==next){if(e.textContent&&preferences.motion){e.classList.remove('metric-pulse');void e.offsetWidth;e.classList.add('metric-pulse');}e.textContent=next;}}const r=document.querySelector('#rep');if(r)r.textContent=`♥ ${reputation(state.passengers)}%`;const t=document.querySelector('#time');if(t)t.textContent=`${tr('Hari','Day')} ${c.day} · ${c.time}`;const n=document.querySelector('#station-name');if(n)n.textContent=`${state.name} · Lv.${state.progress.level}`;const weather=document.querySelector<HTMLImageElement>('#weather-icon');if(weather){const k=state.progress.weather==='rain'?'rain':state.progress.weather==='fog'?'warning':state.minute%1440>=1140||state.minute%1440<360?'moon':'sun';if(weather.dataset.weather!==k){weather.dataset.weather=k;weather.src=uiBase+'icon_'+k+'.png';markIcon(weather);weather.title=state.progress.weather==='fog'?tr('Kabut','Fog'):state.progress.weather==='rain'?tr('Hujan','Rain'):tr('Cerah','Clear');}}const count=document.querySelector('#alert-count');if(count){const n=alerts(state).length;count.textContent=String(n);(count as HTMLElement).hidden=n===0;}if(!campaignHud||performance.now()-campaignHudAt>750){const previous=campaignHudStage;campaignHud=campaignStatus(state);campaignHudAt=performance.now();campaignHudStage=campaignHud.completedStages;if(campaignHud.completedStages>previous){stationCue('reward');const next=campaignHud.current;status(campaignHud.complete?tr('Kampanye utama selesai! Terminal Nasional telah dicapai.','Main campaign complete! The National Terminal has been reached.'):`${tr('Bab baru terbuka','New chapter unlocked')}: ${next?(lang==='id'?next.titleId:next.titleEn):tr('Kampanye utama selesai','Main campaign complete')}`);void persist(true);}}const campaignButton=document.querySelector<HTMLButtonElement>('#campaign-hud');if(campaignButton&&campaignHud){const number=campaignHud.complete?8:campaignHud.completedStages+1;const title=campaignHud.current?`${tr('Bab','Chapter')} ${number}: ${tr(campaignHud.current.titleId,campaignHud.current.titleEn)}`:tr('Kampanye utama selesai','Main campaign complete');campaignButton.title=title;campaignButton.setAttribute('aria-label',title);const badge=campaignButton.querySelector<HTMLElement>('#campaign-count');if(badge)badge.textContent=`${number}/8`;}}
const saveQueue=new SaveQueue<State>();
let leaving=false;
let stationDialogues:ReturnType<typeof stationDialogueQueue>;
let journal:ReturnType<typeof taskBook>;
let missionHud:ReturnType<typeof openingMissionHud>;
let operations:ReturnType<typeof operationsHud>;
function scheduleEditing(){return !!app.querySelector('.rail-panel .schedule-editor');}
let needsOpeningBriefing=false;
let openingFastForward=false;
let timeGoal:TimeGoal|undefined;

function playStationDialogue(scene:StationDialogue){
 const session=game;
 if(!session||leaving||app.querySelector('dialog[open]'))return;
 cancelTimeGoal();
 const previousSpeed=speed;
 speed=0;
 refreshSpeed();
 openStationDialogue(app,lang,scene,route=>{
  if(game!==session||leaving)return;
  speed=previousSpeed;
  refreshSpeed();
  if(route)openStationTask(route);
 });
}

function updateStationDialogue(){
 stationDialogues.observe(state);
 if(timeGoal||tool!=='select'||app.querySelector('dialog[open],.rail-panel,.architecture-editor,#build-tray.open'))return;
 const scene=stationDialogues.next();
 if(scene)playStationDialogue(scene);
}
function persist(quiet=false){const target=state,currentSlot=slot,account=owner;const task=async()=>{if(target!==state||currentSlot!==slot||account!==owner)return false;try{const snapshot=structuredClone(target);await save(currentSlot,snapshot,account,cloudRevision);if(!quiet)status(tr('Tersimpan di perangkat.','Saved on device.'));if(account&&cloud&&(!quiet||performance.now()-lastCloud>120000)){cloudBusy=true;lastCloud=performance.now();try{if(cloudRevision===undefined){const existing=await remote(currentSlot,account);if(existing)throw Error('Cloud conflict');cloudRevision=null;}const revision=await push(currentSlot,account,snapshot,cloudRevision);cloudRevision=revision;await save(currentSlot,snapshot,account,revision);status(tr('Lokal dan cloud tersimpan.','Local and cloud saved.'));}catch{status(tr('Save lokal aman; cloud belum tersinkron. Periksa koneksi atau pulihkan cloud dari menu.','Local save safe; cloud not synced. Check connection or restore cloud from menu.'));}finally{cloudBusy=false;}}return true;}catch{status(tr('Penyimpanan gagal.','Save failed.'));return false;}};return saveQueue.enqueue(target,quiet,task);}


function changed(){
 checkLetters(state);
 syncCampaignProgress(state);
 campaignHudAt=0;
 recordCash(state,state.money-cashCheckpoint);
 const amount=awardStationGrants(state);
 if(amount)(game?.scene.getScene('station') as Station|undefined)?.showIncome({kind:'grant',amount});
 cashCheckpoint=state.money;
 journal.update(true);
 hud();void persist(true);
}
let constructionUndo:ConstructionUndo|undefined,areaMode=false,areaStart:{x:number,y:number}|undefined,snapHalf=true;
function rememberConstruction(before:State){changed();constructionUndo={before,after:JSON.stringify(state)};}
let pendingWalk='';
function choose(t:typeof tool){pendingWalk='';tool=t;areaStart=undefined;if(t!=='select'){speed=0;refreshSpeed();}document.querySelectorAll<HTMLButtonElement>('[data-tool]').forEach(b=>{const active=b.dataset.tool===t;b.classList.toggle('active',active);b.setAttribute('aria-pressed',String(active));});status(t==='move'?tr('Pilih fasilitas, lalu ketuk lokasi baru.','Select facility, then destination.'):t==='remove'?tr('Ketuk fasilitas untuk menghapus tanpa pengembalian uang.','Tap a facility to demolish without refund.'):t==='duplicate'?tr('Ketuk fasilitas yang ingin digandakan.','Tap a facility to duplicate.'):t==='rotate'?tr('Ketuk dinding atau sekat untuk memutar.','Tap a wall or partition to rotate.'):t==='extend'?tr('Ketuk toko untuk menambah modul di kanan (150).','Tap a shop to add a right-side module (150).'):t==='ticketGate'?tr('Pasang di pintu peron utama, di tengah sisi rel.','Place at the main platform entrance, at the centre on the track side.'):t==='select'?'':isFloor(t)&&areaMode?tr('Ketuk dua sudut area lantai.','Tap two floor area corners.'):tr('Ketuk petak untuk membangun.','Tap a tile to build.'));document.querySelector('#construction-actions')?.classList.toggle('open',t!=='select');if(t!=='move')selected=0;const tray=document.querySelector('#build-tray');if(tray&&t==='select')tray.classList.remove('open');}
class Station extends Phaser.Scene {
 private graphicsTheme!:GraphicsTheme;
 private chatter!:ReturnType<typeof stationChatter>;
 private income!:ReturnType<typeof stationIncomeLayer>;
 public showIncome(event:StationIncome){this.income?.show(event);}
 private shellSprites:Phaser.GameObjects.Image[]=[];private customShell!:Phaser.GameObjects.Graphics;private warehouseSign!:Phaser.GameObjects.Image;private staticTheme:{image:Phaser.GameObjects.Image,key:string}[]=[];private sideWalls:{x:number,y:number,image:Phaser.GameObjects.Image}[]=[];private annex!:Phaser.GameObjects.Group;private canopy!:Phaser.GameObjects.Group;private roofs=false;private exterior=false;private buildingRoof!:Phaser.GameObjects.Graphics;private buildingRoofAlpha=0;private shownLevel=0;private shownLand='!';private landLayer!:Phaser.GameObjects.Graphics;private visuals!:WorldVisuals;private worldAudio!:WorldAudio;
 private themed(x:number,y:number,key:string){const image=this.stationImage(x,y,key);this.staticTheme.push({image,key});return image;}
 private drawLand(){const signature=state.progress.level+':'+state.progress.land.join(',')+':'+JSON.stringify(state.progress.architecture);if(signature===this.shownLand)return;this.shownLand=signature;for(const w of this.sideWalls)w.image.setVisible(!sideDoor(state.progress,w.x,w.y));this.landLayer.clear();this.annex.clear(true,true);for(const i of state.progress.land){const a=parcels[i];if(!a)continue;for(let y=a.y;y<a.y+a.h;y++)for(let x=a.x;x<a.x+a.w;x++){const edge=y===a.y||y===a.y+a.h-1||x===a.x||x===a.x+a.w-1;const k=i>=4?'paving':edge?'borderFloor':(y===14||y===15)?'altFloor':'floorA';this.annex.add(this.stationImage(x*TILE,y*TILE,k).setOrigin(0).setDepth(-.4));}this.landLayer.lineStyle(1,0xe2cf9a,.8).strokeRect(a.x*TILE,a.y*TILE,a.w*TILE,a.h*TILE);}this.drawBuildingRoof();this.drawCustomShell();this.visuals.updateShelter(state);}

 public refreshArchitecture(){this.shownLand='!';this.redraw();this.drawLand();}
 private drawCustomShell(){const g=this.customShell;if(!g)return;g.clear();const active=!!Object.keys(state.progress.architecture?.shell??{}).length;this.customWalls=active;for(const i of this.shellSprites)i.setVisible(!active);if(!active){for(const w of this.sideWalls)w.image.setVisible(!sideDoor(state.progress,w.x,w.y));return;}const c=this.refinedHall?hallPalette(state.progress.level):roofPalette(state.progress.level);for(let y=7;y<=21;y++)for(let x=0;x<WIDTH;x++){const k=shellCell(state.progress,x,y);if(!k||k==='open')continue;const px=x*TILE,py=y*TILE;if(k==='wall'){const wall=(a:number,b:number)=>shellCell(state.progress,a,b)==='wall';g.fillStyle(c.edge).fillRect(px+4,py+3,8,13);g.fillStyle(c.front).fillRect(px+5,py+4,6,10);g.fillStyle(c.top).fillRect(px+5,py+2,6,5);for(const [dx,dy] of [[-1,0],[1,0],[0,-1],[0,1]])if(wall(x+dx,y+dy)){const sx=dx<0?px:dx>0?px+8:px+5,sy=dy<0?py:dy>0?py+8:py+4;g.fillStyle(c.front).fillRect(sx,sy,dx?8:6,dy?8:8);g.fillStyle(c.highlight).fillRect(sx,sy,dx?8:6,2);}}else {g.fillStyle(k==='public'?0x8eafa2:0x8d91b4,.9).fillRect(px+2,py+3,12,10);g.lineStyle(1,c.edge).strokeRect(px+2,py+3,12,10);}}}
 private drawBuildingRoof(){const g=this.buildingRoof;if(!g)return;g.clear();this.gableKey=undefined;const colors=roofPalette(state.progress.level);for(const a of (state.progress.architecture&&Object.keys(state.progress.architecture.roof).length?shapedRoof(state.progress).map(a=>({...a,main:false})):roofSections(state.progress.land))){const x=a.x*TILE-3,y=a.y*TILE-10,w=a.w*TILE+6,h=a.h*TILE+12,ridge=y+Math.floor(h*.46);
 if(this.refinedHall){
  refinedRoof(g,x,y,w,h,!!a.main,state.progress.level);
  if(a.main)this.gableKey=this.graphicsTheme.key('theme'+state.progress.level+'_roofClock');
  continue;
 }
 g.fillStyle(0x1f3025,.28).fillRect(x+5,y+8,w,h);g.fillStyle(colors.edge).fillRect(x,y,w,h);g.fillStyle(colors.top).fillRect(x+2,y+2,w-4,ridge-y-2);g.fillStyle(colors.front).fillRect(x+2,ridge,w-4,y+h-ridge-5);for(let py=y+4;py<y+h-5;py+=8){g.fillStyle(colors.edge,.35).fillRect(x+2,py,w-4,1);for(let px=x+2+(Math.floor((py-y)/8)%2)*8;px<x+w-2;px+=16)g.fillStyle(colors.edge,.23).fillRect(px,py,1,7);}g.fillStyle(colors.highlight).fillRect(x+1,ridge-2,w-2,3);g.fillStyle(colors.trim).fillRect(x,y+h-5,w,4);g.fillStyle(colors.edge).fillRect(x,y+h-1,w,3);if(a.main){const sx=40*TILE,sy=y+h-4;g.fillStyle(colors.edge).fillRect(sx-10,sy,52,12);g.fillStyle(colors.trim).fillRect(sx-8,sy+1,48,4);}}
 this.stationBoard.setDepth(this.gableKey?1602:9*TILE+.8);
 this.stationName.setDepth(this.gableKey?1603:9*TILE+.9);
 }
 private clocks!:StationClocks;
 private stationName!:Phaser.GameObjects.Text;
 private stationBoard!:Phaser.GameObjects.Image;
 private gableKey?:string;
 private customWalls=false;
 private scenic?:ReturnType<typeof scenicView>;
 private refinedHall=false;
 private refinedLandscape=false;
 private scenery?:Phaser.GameObjects.Group;
 private forest:{image:Phaser.GameObjects.Image,key:string}[]=[];
 private stationRevision=-1;
 private shownFixtures=false;
 private shownShared=false;
 private updateTheme(){
  if(this.scenic?.active()&&(preferences.graphics!=='refined'||tool!=='select'||app.querySelector('dialog[open],.rail-panel,#build-tray.open,.architecture-editor')))this.scenic.exit();
  this.graphicsTheme.sync(preferences.graphics,state.progress.level);
  const landscape=this.graphicsTheme.active('landscape');
  if(landscape!==this.refinedLandscape){
   this.refinedLandscape=landscape;
   if(landscape&&!this.scenery)this.scenery=createLandscape(this,this.graphicsTheme);
   this.scenery?.setVisible(landscape);
   for(const {image,key} of this.forest){
    this.graphicsTheme.apply(image,key);
    // The district gardens and southern groves replace the four isolated
    // trees that otherwise cover the footpaths or poke through track three.
    image.setVisible(!landscape||image.y<4*TILE);
   }
   this.depotSignature='';
  }
  const levelChanged=this.shownLevel!==state.progress.level;
  if(this.stationRevision===this.graphicsTheme.stationRevision)return;
  this.stationRevision=this.graphicsTheme.stationRevision;
  const hall=state.progress.level===1?'hall':'level'+state.progress.level;
  const shellChanged=this.refinedHall!==this.graphicsTheme.active(hall)
   ||this.shownFixtures!==this.graphicsTheme.active('furniture')
   ||this.shownShared!==this.graphicsTheme.active('shared');
  if(levelChanged||shellChanged){
   this.refinedHall=this.graphicsTheme.active(hall);
   this.depotSignature='';
   this.shownShared=this.graphicsTheme.active('shared');
   this.shownFixtures=this.graphicsTheme.active('furniture');
   this.graphicsTheme.apply(this.warehouseSign,'warehouse_sign');
   this.shownLand='!';
   this.railSignature='';
   for(const {image,key} of this.staticTheme){
    this.graphicsTheme.apply(image,themeKey(key));
    if(key==='departureBoard')image.setDisplaySize(64,23);
   }
  }
  this.shownLevel=state.progress.level;
  this.redraw();
  if(levelChanged&&preferences.graphics==='refined'&&preferences.motion&&!reducedMotion.matches)this.cameras.main.fadeIn(450,230,218,182);
 }
 private motionSpeed=1;private boardingEvents=new Map<number,BoardingEvent>();private boardingSprites=new Map<number,Phaser.GameObjects.Sprite>();private zoomTarget=1;private zoomAnchor?:{x:number,y:number};private centerTarget=false;private roofAlpha=0;private streetTime=0;private trafficSprites:Phaser.GameObjects.Image[]=[];private streetPeople:Phaser.GameObjects.Sprite[]=[];private serviceIcons=new Map<number,Phaser.GameObjects.Image>();private serviceIconKeys=new Map<number,string>();
 private roadClock=0;
 private streetLayer!:Phaser.GameObjects.Graphics;
 private drawStreet(delta:number,runningSpeed:number){if(runningSpeed>0&&preferences.motion)this.streetTime+=Math.min(delta,100);const country=this.graphicsTheme.active('country')&&!!state.rail.depot;
 const w=(country?depotWidth:WIDTH)*TILE;
 const traffic=country?8:4;
 this.streetLayer.clear();
 if(runningSpeed>0&&preferences.motion&&!reducedMotion.matches)this.roadClock+=Math.min(delta,100)*roadRate(state);
 if(this.refinedHall&&preferences.motion&&!reducedMotion.matches)streetTransport(this.streetLayer,this.roadClock,w,preferences.weather&&((state.minute%1440)<340||state.minute%1440>=1100)?1:0);
 for(let i=traffic;i<this.trafficSprites.length;i++)this.trafficSprites[i].setVisible(false);
 for(let i=0;i<traffic;i++){let car=this.trafficSprites[i];if(!car){car=this.add.image(0,0,`road_car_${i%3}`).setOrigin(.5,1);this.trafficSprites.push(car);}this.graphicsTheme.apply(car,`road_car_${i%3}`);const p=trafficPose(this.roadClock,i,w);
 const modern=car.texture.key.startsWith('refined:');
 const laneY=p.lane*TILE+(modern?5:0);
 if(modern){
  const bus=i%3===2;
  car.setDisplaySize(bus?41:34,bus?19:17);
  if(preferences.motion&&!reducedMotion.matches)this.streetLayer.fillStyle(0x24253b,.42).fillEllipse(p.x+2,laneY,car.displayWidth,6);
 }
 car.setPosition(p.x,laneY).setFlipX(!p.east).setDepth(p.lane*TILE).setVisible(preferences.motion&&(!country||!reducedMotion.matches));}for(let i=0;i<4;i++){const east=i%2===0,x=((this.streetTime*(east?.009:-.009)+i*293)%(w+40)+(w+40))%(w+40)-20;const key=`p_${['casual_man','casual_woman'][i%2]}_walk_${east?'east':'west'}_${Math.floor(this.streetTime/150+i)%4}`;let sprite=this.streetPeople[i];if(!sprite){sprite=this.actorSprite(0,0,this.actorTexture(key)?key:'p_casual_man_walk_east_0');this.streetPeople.push(sprite);}this.updateActor(sprite,this.actorTexture(key)?key:'p_casual_man_walk_east_0');sprite.setPosition(x,(i<2?3.8:7.8)*TILE).setDepth((i<2?3.8:7.8)*TILE).setVisible(preferences.motion&&(!country||!reducedMotion.matches));}}
 private drawServiceDetails(){const seen=new Set<number>();for(const p of state.passengers.people){const o=this.people.get(p.id);if(!o||!preferences.motion)continue;const v=p.visit;const key=p.phase==='facility'&&v&&isLocker(v.kind)&&v.progress>0?'activity_bag':p.phase==='dining'&&p.seated?'activity_food':p.phase==='shop'&&(p.shopProgress??0)>0?'activity_shop':undefined;if(!key)continue;const texture=this.graphicsTheme.key(key);seen.add(p.id);let icon=this.serviceIcons.get(p.id);if(!icon){icon=this.add.image(0,0,key).setDisplaySize(10,10);this.serviceIcons.set(p.id,icon);}if(this.serviceIconKeys.get(p.id)!==texture){icon.setTexture(texture).setDisplaySize(10,10);this.serviceIconKeys.set(p.id,texture);}const bob=Math.sin(state.minute*3+p.id)*1.2;icon.setPosition(o.sprite.x+6,o.sprite.y-10+bob).setDepth(o.sprite.depth+.3).setAlpha(.9*o.sprite.alpha);}
 for(const [id,o] of this.serviceIcons)if(!seen.has(id)){o.destroy();this.serviceIcons.delete(id);this.serviceIconKeys.delete(id);}}
 
 private aimZoom(value:number,x?:number,y?:number){const cam=this.cameras.main;this.zoomTarget=Phaser.Math.Clamp(value,.5,4);this.zoomAnchor={x:x??cam.width/2,y:y??cam.height/2};this.centerTarget=false;if(!preferences.motion||tool!=='select')this.updateCamera(10000);}
 private updateCamera(delta:number){const cam=this.cameras.main;if(this.zoomAnchor){const z=preferences.motion&&tool==='select'?damp(cam.zoom,this.zoomTarget,delta):this.zoomTarget;const x=zoomScroll(cam.scrollX,this.zoomAnchor.x,cam.width,cam.zoom,z),y=zoomScroll(cam.scrollY,this.zoomAnchor.y,cam.height,cam.zoom,z);cam.setZoom(z).setScroll(x,y);if(z===this.zoomTarget)this.zoomAnchor=undefined;}if(this.centerTarget){const x=42*TILE-cam.width/2,y=17.5*TILE-cam.height/2;cam.setScroll(preferences.motion?damp(cam.scrollX,x,delta,120):x,preferences.motion?damp(cam.scrollY,y,delta,120):y);if(Math.abs(cam.scrollX-x)<.01&&Math.abs(cam.scrollY-y)<.01)this.centerTarget=false;}const buildingTarget=Number(this.exterior&&tool==='select'&&!document.querySelector('#build-tray.open'));this.buildingRoofAlpha=preferences.motion?damp(this.buildingRoofAlpha,buildingTarget,delta,100):buildingTarget;this.buildingRoof.setAlpha(this.buildingRoofAlpha).setVisible(this.buildingRoofAlpha>.005);const target=Number(this.roofs);this.roofAlpha=preferences.motion?damp(this.roofAlpha,target,delta,90):target;for(const r of this.canopy?.getChildren()??[])(r as Phaser.GameObjects.Image).setAlpha(this.roofAlpha).setVisible(this.roofAlpha>.005);}
 private hallBoardTexts:Phaser.GameObjects.Text[]=[];
 private platformNoticesAt=0;
 private gateSprite?:{item:Item;image:Phaser.GameObjects.Image};
 private standingLamps=new Map<number,Phaser.GameObjects.Image>();
 private captureBoarding(e:BoardingEvent){if(preferences.motion)this.boardingEvents.set(e.id,e);}
 private boardTexture(e:BoardingEvent,p:ReturnType<typeof sampleBoarding>){const key=`p_${e.appearance}_walk_${p.dir}_${p.frame}`;return this.actorTexture(key)?key:`p_casual_man_walk_${p.dir}_${p.frame}`;}
 private drawBoarding(){for(const [id,e] of this.boardingEvents){if(!preferences.motion||state.minute-e.at>=1||!state.rail.trips.some(t=>t.id===e.tripId&&t.phase==='stopped')){this.boardingSprites.get(id)?.destroy();this.boardingSprites.delete(id);this.boardingEvents.delete(id);continue;}if(e.kind==='alight')continue;const p=sampleBoarding(e,state.minute),key=this.boardTexture(e,p);let sprite=this.boardingSprites.get(id);if(!sprite){sprite=this.actorSprite(0,0,key);this.boardingSprites.set(id,sprite);}this.updateActor(sprite,key);const y=(p.y+.9)*TILE;sprite.setPosition((p.x+.5)*TILE,y).setDepth(p.nearTrain&&e.north?(e.door.y+.9)*TILE-.1:y+1).setAlpha(p.alpha);}}
 private retiringPeople=new Map<number,{sprite:Phaser.GameObjects.Sprite,until:number}>();private passengerMotion=new ActorMotion();private staffMotion=new ActorMotion();private staffSprites=new Map<number,{image:Phaser.GameObjects.Sprite}>();private passengerOverlay:PassengerOverlay='normal';private passengerLayer!:Phaser.GameObjects.Graphics;private litterLayer!:Phaser.GameObjects.Graphics;private taskLayer!:Phaser.GameObjects.Graphics;private warehouseLayer!:Phaser.GameObjects.Graphics;private warehouseLabel!:Phaser.GameObjects.Text;private shopSigns=new Map<number,{image:Phaser.GameObjects.Image,bubble:Phaser.GameObjects.Image}>();  private moduleSigns=new Map<number,{image:Phaser.GameObjects.Image,parent:number,texture:string}>(); private placed!:Phaser.GameObjects.Group; private preview!:Phaser.GameObjects.Graphics;private buildGrid!:Phaser.GameObjects.Graphics;private railLayer!:Phaser.GameObjects.Group; private trainSprites=new Map<number,Phaser.GameObjects.Image[]>(); private railSignature="";private platformBoards=new Map<number,Phaser.GameObjects.Text>();private junction!:JunctionArt;private forecourt!:Forecourt;private people=new Map<number,{sprite:Phaser.GameObjects.Sprite,bubble:Phaser.GameObjects.Image}>();private drag?:{x:number,y:number,sx:number,sy:number};private dragging=false;private pinch=0;private pinchZoom=1;
 constructor(){super('station');}
 preload(){
  const meter=app.querySelector<HTMLProgressElement>('.station-loading progress');
  if(meter){
   this.load.on('progress',(fraction:number)=>{
    const percent=Math.round(fraction*100);
    if(meter.value!==percent)meter.value=percent;
   });
  }
  preloadDepotArt(this);
  for(const [key,path] of Object.entries(assets)){
   if(!Object.hasOwn(actorAtlases,key))this.load.image(key,path);
  }
  for(const group of new Set(Object.values(actorAtlases))){
   this.load.atlas(group,`./assets/Rail_U_RC9_3/actors/${group}.png`,`./assets/Rail_U_RC9_3/actors/${group}.json`);
  }
 }
 private actorTexture(key:string){return (actorAtlases as Record<string,string>)[key];}
 private actorSprite(x:number,y:number,key:string){
  const group=this.actorTexture(key);
  const texture=group?this.graphicsTheme.actor(group):key;
  return this.add.sprite(x,y,texture,group?key:undefined).setOrigin(.5,1).setScale(group&&texture!==group ? .5 : 1);
 }
 private updateActor(sprite:Phaser.GameObjects.Sprite,key:string,id?:number,actor?:Passenger|Employee){
  const watching=actor&&!('role' in actor)&&actor.id%3!==0&&key.includes('_idle_')&&(actor.phase==='platform'||actor.phase==='wait')&&
   preferences.motion&&!reducedMotion.matches&&state.rail.traffic?.active.some(t=>
    Math.abs(t.through.at-state.minute)<4&&Math.abs(actor.pos.y-(state.rail.lanes.find(l=>l.id===t.lane)?.row??0))<=4);
  if(watching)key=key.replace(/_idle_\w+_0$/,'_idle_south_0');
  const group=this.actorTexture(key);
  if(group){
   const texture=this.graphicsTheme.actor(group);
   if(id!==undefined&&texture!==group&&preferences.motion&&!reducedMotion.matches){
    const reaction=actor&&!('role' in actor)?reactionFrame(key,actor,state.minute,this.streetTime):undefined;
    if(reaction)key=reaction;
    else if(watching&&id%2)key=key.replace('_idle_south_0','_photo_south_'+(this.streetTime%1800<850?1:2));
    else if(actor&&'role' in actor)key=staffGesture(key,actor,this.streetTime);
    else if(actor&&key.includes('_idle_')){
     const trip=state.rail.trips.find(t=>t.service.id===actor.serviceId&&t.scheduled===actor.scheduled);
     const farewell=!!actor.companion?.met&&actor.phase==='platform'&&this.streetTime%6800<1700||actor.kind==='arrival'&&actor.pos.y>=22&&trip?.phase==='leaving';
     const late=state.minute>actor.scheduled&&(trip?.phase==='waiting'||trip?.phase==='entering');
     const {phase,appearance,visit,shopProgress,serviceProgress}=actor;
     key=gestureFrame(key,id,this.streetTime,{phase,appearance,visit,shopProgress,serviceProgress,late,farewell});
    }else key=gestureFrame(key,id,this.streetTime,actor);
   }
   if(sprite.texture.key!==texture||sprite.frame.name!==key)sprite.setTexture(texture,key).setScale(texture===group?1:.5);
  }else if(sprite.texture.key!==key)sprite.setTexture(key).setScale(1);
 }
 create(){
  this.graphicsTheme=new GraphicsTheme(this);
  this.graphicsTheme.sync(preferences.graphics,state.progress.level);
  configureEventClock();
  for(const [selector,label,route] of [
   ['.hud-money',tr('Buku kas','Cashbook'),'commerce:finance'],
   ['.hud-reputation',tr('Suara warga','Passenger voices'),'voices'],
   ['.station-identity',tr('Identitas & album','Identity & album'),'studio']
  ]){
   const stat=app.querySelector<HTMLElement>(selector)!;
   stat.setAttribute('role','button');stat.tabIndex=0;stat.title=label;
   stat.onclick=()=>openStationTask(route);
   stat.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();stat.click();}};
  }
  const world=app.querySelector<HTMLElement>('#world')!;
  this.throughNotice=trafficNotice(world,tr,()=>void openDestination('rail:traffic','rail'));
  this.forecourt=new Forecourt(this,this.graphicsTheme);
  this.junction=new JunctionArt(this,this.graphicsTheme);
  app.classList.toggle('animate-panels',preferences.motion);
  this.streetLayer=this.add.graphics().setDepth(101);
  this.hallProps=this.add.graphics().setDepth(1198);
  this.staffSignals=this.add.graphics().setDepth(1199);
  this.chatter=stationChatter(world,tr);
  this.income=stationIncomeLayer(world,tr);
  const cam=this.cameras.main;
  cam.setRoundPixels(false);
  cam.setBounds(0,0,depotWidth*TILE,depotHeight(state.rail)*TILE);
  cam.setBackgroundColor('#7f9d60');
  // Keep the entrance and platform legible even on tall, narrow screens.
  const fitHall=Math.max(this.scale.width/790,this.scale.height/(28*TILE));
  cam.setZoom(Phaser.Math.Clamp(fitHall,.65,2.5));
  cam.centerOn(42*TILE,17.5*TILE);
  this.zoomTarget=cam.zoom;
  const ground=this.add.graphics();
  drawGrass(ground,WIDTH,HEIGHT);
 // Formal garden beds in the permanent northern verge.
 for(const bed of gardenBeds){const x=bed.x*TILE,y=bed.y*TILE,w=bed.w*TILE,h=bed.h*TILE;ground.fillStyle(0x536d45).fillRect(x,y,w,h).fillStyle(0x9e9170).fillRect(x+1,y+1,w-2,h-2).fillStyle(0x657e4c).fillRect(x+3,y+3,w-6,h-6);for(let i=5;i<w-5;i+=6){const v=terrainHash(bed.x+i,bed.y);ground.fillStyle(0x4c6e3d).fillRect(x+i,y+9,4,10);ground.fillStyle(v>.7?0xd8bc76:v>.4?0xb28a83:0x9eae65).fillRect(x+i+1,y+7+Math.floor(v*7),2,2);}}

 ground.fillStyle(0x66746b).fillRect(0,4*TILE,WIDTH*TILE,3*TILE);ground.fillStyle(0xb5b49b).fillRect(0,4*TILE,WIDTH*TILE,2).fillRect(0,7*TILE-2,WIDTH*TILE,2);ground.fillStyle(0xa39f85).fillRect(0,7*TILE,WIDTH*TILE,3);ground.lineStyle(1,0xe5d9ae,.7);for(let x=0;x<WIDTH;x+=3)ground.lineBetween(x*TILE,5.5*TILE,(x+1)*TILE,5.5*TILE);
 // Road texture, curb stones and a pedestrian crossing at the entrance.
 for(let x=0;x<WIDTH;x++){const px=x*TILE;ground.fillStyle(x%2?0xb0ad96:0x969682,.85).fillRect(px,7*TILE,15,3);if(terrainHash(x,5)>.4)ground.fillStyle(0x52615a,.35).fillRect(px+3,4*TILE+7+Math.floor(terrainHash(x,4)*31),3,1);}
 ground.fillStyle(0x69766d).fillRect(39*TILE,4*TILE+3,4*TILE,3*TILE-6);for(let y=4*TILE+5;y<7*TILE-3;y+=7)ground.fillStyle(0xd5d1b7,.9).fillRect(39*TILE+8,y,3*TILE,4);

 // Architectural ground plane and paved links between road, concourse and platform.
 for(let y=7;y<9;y++)for(let x=36;x<46;x++)this.themed(x*TILE,y*TILE,'paving').setOrigin(0).setDepth(-.5);
 for(let y=9;y<21;y++)for(let x=18;x<66;x++){const aisle=x>=39&&x<=42;const edge=y===9||y===20||x===18||x===65;this.themed(x*TILE,y*TILE,edge?'borderFloor':aisle?'floorB':x<=36&&y>=14?'floorA':'floor').setOrigin(0).setDepth(0);}
 for(let x=18;x<66;x++)this.themed(x*TILE,21*TILE,'paving').setOrigin(0).setDepth(-.5);
 for(const y of [8,20,21])for(const x of [40,41])this.themed(x*TILE,y*TILE,y===20?'mat':'threshold').setOrigin(0).setDepth(.15);
 for(const x of [40,41])this.themed(x*TILE,10*TILE,'hallRug').setOrigin(0).setDepth(.15);
 // Permanent garden border; no decoration placed in expansion plots or on tracks.
 for(let x=0;x<WIDTH;x++){for(const y of [0,1,37]){if((x*7+y*11)%5===0)ground.fillStyle(0x688d4c,.7).fillRect(x*TILE,y*TILE+3,13,8);if((x+y)%7===0)ground.fillStyle(0xe0c682,.9).fillRect(x*TILE+3,y*TILE+5,2,2);}}
 for(let x=35;x<47;x++)for(const y of [7,8])if(x===35||x===46)this.themed(x*TILE,y*TILE,'borderFloor').setOrigin(0).setDepth(-.35);
 // Preserve open construction parcels; trees are only on the permanent scenery strip.
 for(const [x,y] of [[5,3],[12,3],[22,3],[32,3],[51,3],[63,3],[74,3],[80,3],[3,19],[77,19],[4,36],[75,36]]){
  const key=`tree${(x+y)%3}`;
  const image=this.add.image(x*TILE,y*TILE,key).setOrigin(.5,1).setDepth(y*TILE);
  this.forest.push({image,key});
 }
 const shellStart=this.staticTheme.length;
 for(const x of windowColumns){this.themed((x+2.5)*TILE,9*TILE,`windowAlt${1+Math.floor(x/6)%3}`).setOrigin(.5,1).setDepth(9*TILE+.3);}
 for(const x of [18,30,48,65])this.themed((x+.5)*TILE,9*TILE,'column').setOrigin(.5,1).setDepth(9*TILE+.2);
 for(let x=18;x<66;x++){if(x!==40&&x!==41)this.themed(x*TILE,9*TILE,'wall').setOrigin(0,1).setDepth(9*TILE);if(x!==40&&x!==41)this.themed(x*TILE,21*TILE,'front').setOrigin(0,1).setDepth(21*TILE);}
 for(const [x,y,k] of [[18,9,'facadeCornerL'],[65,9,'facadeCornerR'],[18,21,'facadeFrontL'],[65,21,'facadeFrontR']] as const)this.themed(x*TILE,y*TILE,k).setOrigin(0,1).setDepth(y*TILE+.5);
 for(let y=9;y<21;y++){for(const [x,k] of [[18,'sideL'],[65,'sideR']] as const){const image=this.themed(x*TILE,y*TILE,k).setOrigin(0).setDepth((y+1)*TILE);image.setVisible(!sideDoor(state.progress,x,y));this.sideWalls.push({x,y,image});}}
 for(const [x,y,k] of [[18,9,'cornerBL'],[65,9,'cornerBR'],[18,21,'cornerFL'],[65,21,'cornerFR']] as const)this.themed(x*TILE,y*TILE,k).setOrigin(0,1).setDepth(y*TILE+.5);
 this.themed(40*TILE,9*TILE,'door').setOrigin(0,1).setDepth(9*TILE);this.themed(40*TILE,21*TILE,'door').setOrigin(0,1).setDepth(21*TILE);
 for(const f of wallFixtures)if(f.key!=='wallLantern')this.themed((f.x+.5)*TILE,9*TILE-4,f.key).setOrigin(.5,1).setDepth(9*TILE+.7);
 this.shellSprites=this.staticTheme.slice(shellStart).map(a=>a.image);
 // Sign over the entrance; name remains a live label, not baked into the asset.
 this.stationBoard=this.themed(41*TILE,7.65*TILE,'departureBoard').setOrigin(.5,1).setDepth(9*TILE+.8).setDisplaySize(64,23);
 this.stationName=this.add.text(41*TILE,7.65*TILE-11,(state.name.length>15?state.name.slice(0,14)+'…':state.name),{fontSize:'8px',fontStyle:'bold',color:'#f6e7bb',align:'center',resolution:3}).setOrigin(.5).setDepth(9*TILE+.9);
 this.stationName.setScale(Math.min(1,54/this.stationName.width));

 this.town=communityWorld(this);
 this.customShell=this.add.graphics().setDepth(340);this.landLayer=this.add.graphics().setDepth(-1);this.annex=this.add.group();this.canopy=this.add.group();this.clocks=new StationClocks(this);this.buildingRoof=this.add.graphics().setDepth(1600).setAlpha(0).setVisible(false);ground.setDepth(-2);this.visuals=new WorldVisuals(this,this.graphicsTheme);this.worldAudio=new WorldAudio();const stopAudio=()=>this.worldAudio.stop();const visibility=()=>{if(document.hidden)stopAudio();};document.addEventListener('visibilitychange',visibility);this.events.once('shutdown',()=>{stopAudio();document.removeEventListener('visibilitychange',visibility);});this.events.once('destroy',()=>{stopAudio();document.removeEventListener('visibilitychange',visibility);});this.railLayer=this.add.group();this.drawRail();
 this.passengerLayer=this.add.graphics().setDepth(1190);this.litterLayer=this.add.graphics().setDepth(2);this.taskLayer=this.add.graphics().setDepth(1150);
 this.warehouseLayer=this.add.graphics().setDepth(164);this.warehouseSign=this.add.image(63*TILE,10*TILE,'warehouse_sign').setOrigin(.5,1).setDepth(165);this.warehouseLabel=this.add.text(63*TILE,8.4*TILE,'',{fontSize:'9px',color:'#f5e1b6',backgroundColor:'#364c3e'}).setOrigin(.5).setDepth(166);this.placed=this.add.group();this.buildGrid=this.add.graphics().setDepth(1.5).setVisible(false);this.buildGrid.lineStyle(1,0xf6e6b6,.18);for(let x=0;x<=WIDTH;x++)this.buildGrid.lineBetween(x*TILE,7*TILE,x*TILE,25*TILE);for(let y=7;y<=25;y++)this.buildGrid.lineBetween(0,y*TILE,WIDTH*TILE,y*TILE);this.buildGrid.lineStyle(.5,0xf6e6b6,.07);for(let x=.5;x<WIDTH;x++)this.buildGrid.lineBetween(x*TILE,7*TILE,x*TILE,25*TILE);for(let y=7.5;y<25;y++)this.buildGrid.lineBetween(0,y*TILE,WIDTH*TILE,y*TILE);this.preview=this.add.graphics().setDepth(10000);this.redraw();
 this.input.addPointer(1);this.input.on('pointerdown',(p:Phaser.Input.Pointer)=>{this.cameras.main.panEffect.reset();this.zoomAnchor=undefined;this.zoomTarget=cam.zoom;this.centerTarget=false;if(this.input.pointer1.isDown&&this.input.pointer2.isDown){this.dragging=true;this.pinch=Phaser.Math.Distance.Between(this.input.pointer1.x,this.input.pointer1.y,this.input.pointer2.x,this.input.pointer2.y);this.pinchZoom=cam.zoom;return;}this.drag={x:p.x,y:p.y,sx:cam.scrollX,sy:cam.scrollY};this.dragging=false;});
 const tip=this.add.text(0,0,'',{fontSize:'13px',fontStyle:'bold',backgroundColor:'#154942',color:'#fff3cc',padding:{x:8,y:5}}).setDepth(12000).setOrigin(.5,1).setVisible(false);
 this.input.on('gameout',()=>tip.setVisible(false));
 this.input.on('pointermove',(p:Phaser.Input.Pointer)=>{
  tip.setVisible(false);
  if(p.isDown||p.wasTouch||tool!=='select'||this.scenic?.active()||this.exterior||app.querySelector('.rail-panel:not(.folded),dialog[open]'))return;
  const pos=this.point(p);
  const site=state.items.find(i=>!isFloor(i.kind)&&pos.x>=i.x&&pos.y>=i.y&&pos.x<i.x+catalog[i.kind].w&&pos.y<i.y+catalog[i.kind].h);
  if(!site)return;
  const n=state.passengers.people.filter(q=>q.counter===site.id||q.shopId===site.id).length;
  tip.setText(facilityName(site.kind)+(n?' · '+n+tr(' mengantre',' waiting'):'')).setScale(1/cam.zoom).setPosition(pos.x*TILE,pos.y*TILE-16/cam.zoom).setVisible(true);
 });
 this.input.on('pointerdown',()=>tip.setVisible(false));
 this.input.on('pointermove',(p:Phaser.Input.Pointer)=>{if(this.input.pointer1.isDown&&this.input.pointer2.isDown&&this.pinch>0){this.aimZoom(this.pinchZoom*Phaser.Math.Distance.Between(this.input.pointer1.x,this.input.pointer1.y,this.input.pointer2.x,this.input.pointer2.y)/this.pinch,(this.input.pointer1.x+this.input.pointer2.x)/2,(this.input.pointer1.y+this.input.pointer2.y)/2);return;}if(p.isDown&&this.drag&&!this.pinch){const dx=p.x-this.drag.x,dy=p.y-this.drag.y;if(Math.hypot(dx,dy)>5)this.dragging=true;if(this.dragging)cam.setScroll(this.drag.sx-dx/cam.zoom,this.drag.sy-dy/cam.zoom);}this.drawPreview(p);});
 this.input.on('pointerup',(p:Phaser.Input.Pointer)=>{if(this.pinch){if(!this.input.pointer1.isDown&&!this.input.pointer2.isDown)this.pinch=0;this.drag=undefined;return;}if(this.drag&&!this.dragging)this.tap(p);this.drag=undefined;});this.input.on('wheel',(_p:Phaser.Input.Pointer,_o:unknown,_dx:number,dy:number)=>this.aimZoom(this.zoomTarget*Math.exp(-dy*.001),_p.x,_p.y));
 this.input.keyboard?.on('keydown-SPACE',(e:KeyboardEvent)=>{if(leaving||scheduleEditing()||editing()||!preferences.keyboard||app.querySelector('.experience-dialog,.journal[open]'))return;e.preventDefault();openingFastForward=false;if(!speed&&tool!=='select')choose('select');speed=speed?0:1;refreshSpeed();});this.input.keyboard?.on('keydown-ESC',()=>{if(!leaving&&!editing()&&preferences.keyboard&&!app.querySelector('.experience-dialog,.journal[open]')){if(closeWorkspaces())choose('select');}});
 const controls=document.querySelector('#camera-controls');if(controls){controls.replaceChildren(iconButton(tr('Perbesar','Zoom in'),'zoom_in',()=>this.aimZoom(this.zoomTarget*1.2)),iconButton(tr('Perkecil','Zoom out'),'zoom_out',()=>this.aimZoom(this.zoomTarget/1.2)),iconButton(tr('Pusatkan','Center'),'map',()=>{this.zoomAnchor=undefined;this.zoomTarget=cam.zoom;this.centerTarget=true;}),iconButton(tr('Atap stasiun','Station roof'),'layers',()=>{if(tool!=='select')choose('select');this.exterior=!this.exterior;status(this.exterior?tr('Tampilan eksterior','Exterior view'):tr('Tampilan interior','Interior view'));}),iconButton(tr('Atap peron','Platform canopy'),'eye',()=>{this.roofs=!this.roofs;status(this.roofs?tr('Atap peron ditampilkan.','Canopies visible.'):tr('Atap peron disembunyikan.','Canopies hidden.'));}));}

  if(controls){
   this.scenic=scenicView(app,controls,tr);
   const fold=document.createElement('button');
   fold.className='camera-fold';
   fold.type='button';
   const expand=(yes:boolean)=>{
    controls.classList.toggle('compact',!yes);
    fold.textContent=yes?'−':'•••';
    fold.title=yes?tr('Ringkas kamera','Fold camera tools'):tr('Alat kamera','Camera tools');
    fold.setAttribute('aria-label',fold.title);
    fold.setAttribute('aria-expanded',String(yes));
   };
   fold.onclick=()=>expand(controls.classList.contains('compact'));
   controls.prepend(fold);
   expand(!matchMedia('(max-width:740px), (max-height:500px)').matches);
   this.input.keyboard?.on('keydown-ESC',()=>{if(this.scenic?.active())this.scenic.exit();});
  }
  app.querySelector('.station-loading')?.remove();
  if(needsOpeningBriefing){
   needsOpeningBriefing=false;
   playStationDialogue(firstTrainBriefing);
  }
 }
 private depotArt?:DepotArt;private depotSignature='';private depotSprites=new Map<number,Phaser.GameObjects.Image>();private routeLayer?:Phaser.GameObjects.Graphics;private routeChoice?:{id:number,direction:'east'|'west',mode:'entry'|'exit'};
 focusOpeningPlatform(id:number){
  const lane=state.rail.lanes.find(l=>l.id===id);
  if(!lane)return;
  this.zoomAnchor=undefined;
  this.centerTarget=false;
  this.cameras.main.centerOn(42*TILE,(lane.row-3)*TILE);
 }
 private platformHighlight?:Phaser.GameObjects.Graphics;
 private platformHighlightTimeout?:Phaser.Time.TimerEvent;
 highlightPlatform(id:number,access=false){
  const lane=state.rail.lanes.find(item=>item.id===id);
  if(!lane?.platform)return;
  this.focusOpeningPlatform(id);
  const g=this.platformHighlight??=this.add.graphics().setDepth(35);
  g.clear();
  this.platformHighlightTimeout?.remove();
  const row=lane.row-2, start=platformStart(lane);
  g.fillStyle(0x65d8ff,.2).fillRoundedRect(start*TILE,row*TILE,lane.platform*TILE,TILE,4);
  g.lineStyle(2,0x91ebff,1).strokeRoundedRect(start*TILE,row*TILE,lane.platform*TILE,TILE,4);
  if(access){
   const nav=topology(state,'passenger');
   const ticketGate=state.items.find(a=>a.kind==='ticketGate');
   const gate=ticketGate?{x:ticketGate.x,y:ticketGate.y-1}:{x:40,y:19};
   const goals=[42,41,43].map(x=>({x,y:row}));
   const path=goals.map(goal=>findPath(nav,gate,goal)).find(Boolean);
   if(path){
    g.lineStyle(3,0xffda77,.9);
    g.strokePoints([gate,...path].map(cell=>new Phaser.Math.Vector2((cell.x+.5)*TILE,(cell.y+.5)*TILE)));
   }else{
    g.lineStyle(3,0xff8d71,1).strokeRect(40*TILE,19*TILE,2*TILE,3*TILE);
   }
   status(path?tr('Akses publik dari aula ke peron disorot.','The public route from the hall is highlighted.'):tr('Akses publik dari aula ke peron terhalang.','The public route from the hall is blocked.'));
  }
  this.platformHighlightTimeout=this.time.delayedCall(9000,()=>g.clear());
 }
 focusTicketCounter(id:number){
  const counter=state.items.find(item=>item.id===id&&(item.kind==='ticket'||item.kind==='ticketMachine'));
  if(!counter)return;
  this.zoomAnchor=undefined;
  this.centerTarget=false;
  this.cameras.main.centerOn((counter.x+1)*TILE,(counter.y+2)*TILE);
  this.inspectItem(id);
 }
 public focusCrossing(station=false){
  if(!closeWorkspaces())return;
  this.routeChoice=undefined;
  this.zoomAnchor=undefined;
  this.centerTarget=false;
  const cam=this.cameras.main;
  this.zoomTarget=Phaser.Math.Clamp(Math.min(cam.width/(46*TILE),cam.height/(27*TILE)),.65,1.65);
  cam.setZoom(this.zoomTarget);
  cam.centerOn((station?42:crossingX+6)*TILE,(state.rail.lanes.at(-1)!.row+(station?21:16))*TILE/2);
 }
 public focusDepot(){
  railUI?.panel.remove();
  this.routeChoice=undefined;
  this.zoomAnchor=undefined;
  this.centerTarget=false;
  const camera=this.cameras.main;
  const left=depotStart-12,top=preferences.graphics==='refined'&&state.rail.lanes.length>=3?10:24;
  const yard=state.rail.depot;
  const move=yard?.transfer;
  const coupling=yard?.job?.coupling;
  if(coupling){
   const berth=layoutDepot(state.rail).berths.find(b=>b.fleetId===yard!.job!.fleetId);
   if(berth){
    this.trackedUnit=coupling.unit;
    const pose=couplingPoses(state.rail,berth,state.minute).get(coupling.unit)!;
    this.zoomTarget=Phaser.Math.Clamp(camera.width/860,.55,1);
    camera.setZoom(this.zoomTarget).centerOn(pose.x*TILE,pose.y*TILE);
    return;
   }
  }
  if(move&&yard){
   const berth=layoutDepot(state.rail).berths.find(b=>b.fleetId===move.fleetId);
   this.trackedUnit=berth?.ids.at(-1);
   const home=depotTrackRow(yard.storage+move.from-1);
   this.zoomTarget=Phaser.Math.Clamp(Math.min(camera.width/580,camera.height/820),.6,1);
   camera.setZoom(this.zoomTarget);
   camera.centerOn((depotStart+(berth?.length??0))*TILE,(home+1)*TILE);
   return;
  }
  const bottom=Math.min(depotHeight(state.rail),depotTrackRow(5)+6);
  const fit=Math.min(camera.width/((depotWidth-left)*TILE),camera.height/((bottom-top)*TILE));
  this.zoomTarget=Phaser.Math.Clamp(fit,.5,1.2);
  camera.setZoom(this.zoomTarget);
  const visibleWidth=camera.width/this.zoomTarget;
  const centerX=Math.min((left+depotWidth)/2*TILE,left*TILE+visibleWidth/2);
  camera.centerOn(centerX,(top+bottom)/2*TILE);
 }
 public showRailRoute(id:number,direction:'east'|'west',mode:'entry'|'exit'){
  this.routeChoice={id,direction,mode};
  railUI?.panel.remove();
  this.cameras.main.centerOn(42*TILE,(state.rail.lanes.find(l=>l.id===id)?.row??25)*TILE);
  status(tr('Rute ditampilkan. Ketuk lahan kosong untuk menutup.','Route shown. Tap empty ground to clear.'));
 }
 private trackedUnit?:number;
 private drawDepot(){
  const r=state.rail,d=r.depot;
  if(!d)return;
  const sig=`${d.storage}:${d.parking}:${state.progress.level}:${r.lanes.length}:${this.graphicsTheme.active('landscape')}:${this.graphicsTheme.key('yard_workshop')}:${this.graphicsTheme.key('country_0')}:${this.graphicsTheme.key('town_0')}`;
  if(sig!==this.depotSignature){
   this.depotSignature=sig;
   this.cameras.main.setBounds(0,0,depotWidth*TILE,depotHeight(r)*TILE);
   this.depotArt?.group.destroy(true);
   this.depotArt=drawDepotArt(this,state,themeKey,tr,this.graphicsTheme);
  }
  if(this.depotArt)updateDepotArt(this.depotArt,state.minute,this.buildingRoofAlpha,preferences.weather,themeKey,this.graphicsTheme,d.job,this.streetTime,preferences.motion&&!reducedMotion.matches,state.progress.weather);
  const visible=new Set<number>(),job=d.job;
  const drawUnit=(id:number,pose:{x:number;y:number;angle:number;span?:number})=>{
   const unit=r.units?.find(u=>u.id===id);
   if(!unit)return;
   const classic=rollingTexture(unit.kind==='loco'?'loco':unit.car,unit.livery,unit.kind==='loco'?unit.model:undefined,false,0,assets);
   const texture=this.graphicsTheme.key(classic);
   let image=this.depotSprites.get(id);
   if(!image){image=this.add.image(0,0,texture).setOrigin(.5,1);this.depotSprites.set(id,image);}
   if(image.texture.key!==texture)image.setTexture(texture);
   const y=(pose.y+1+Math.cos(pose.angle))*TILE;
   const x=(pose.x-Math.sin(pose.angle))*TILE;
   image.setDisplaySize((pose.span??unitLength(unit))*TILE,image.height*this.graphicsTheme.scale(texture)).setPosition(x,y).setRotation(pose.angle).setDepth(y);
   if(this.refinedHall){
    const dirt=100-(unit.condition?.clean??100);
    image.setTint(dirt>=60?0xc7b29b:dirt>=30?0xe5d8c7:0xffffff);
   }else if(image.isTinted)image.clearTint();
   visible.add(id);
  };
  for(const berth of layoutDepot(r).berths){
   if(!deliveryVisible(r,berth,state.minute))continue;
   const id=berth.fleetId;
   if(job?.coupling&&id===job.fleetId){
    for(const [unitId,pose] of couplingPoses(r,berth,state.minute))drawUnit(unitId,pose);
    continue;
   }
   if(id!==undefined&&!parkedFleet(r,id)&&!r.trips.some(t=>t.service.fleetId===id&&t.shuntFrom!==undefined&&state.minute<t.since))continue;
   let offset=0;
   for(const unitId of berth.ids){
    const unit=r.units?.find(u=>u.id===unitId);
    if(!unit)continue;
    const width=unitLength(unit);
    if(unitId===job?.coupling?.shunter||unitId===job?.exchange?.id){offset+=width;continue;}
    if(!job?.ids.includes(unitId))drawUnit(unitId,berthPosition(r,berth,state.minute,offset+width/2,width));
    offset+=width;
   }
  }
  if(job?.exchange){
   const pose=retiringEngine(r,state.minute);
   if(pose)drawUnit(job.exchange.id,pose);
  }
  if(job&&!job.coupling)for(const [index,id] of job.ids.entries()){
   const pose=workshopUnitPosition(r,id,index,state.minute);
   if(pose)drawUnit(id,pose);
  }
  for(const [id,img] of this.depotSprites)if(!visible.has(id)){img.destroy();this.depotSprites.delete(id);}
  if(this.trackedUnit!==undefined){
   const image=this.depotSprites.get(this.trackedUnit);
   const cam=this.cameras.main;
   if(!image||this.dragging||this.centerTarget||this.zoomAnchor||!preferences.motion||reducedMotion.matches||
    app.querySelector('.rail-panel,dialog[open]')||tool!=='select'||this.scenic?.active())this.trackedUnit=undefined;
   else{
    cam.centerOn(image.x,image.y-TILE);
    if(!d.transfer&&!job?.coupling)this.trackedUnit=undefined;
   }
  }
  this.routeLayer??=this.add.graphics().setDepth(1800);
  this.routeLayer.clear();
  const choice=this.routeChoice,lane=r.lanes.find(l=>l.id===choice?.id);
  if(choice&&lane){
   const edge=choice.direction===(choice.mode==='entry'?'east':'west')?0:depotWidth;
   this.routeLayer.lineStyle(4,choice.mode==='entry'?0x85e6a0:0x88c8ff,.85)
    .lineBetween(42*TILE,(lane.row+1)*TILE,edge*TILE,(lane.row+1)*TILE);
  }
 }
 private stationImage(x:number,y:number,name:string){
  const key=this.graphicsTheme.key(themeKey(name));
  return this.add.image(x,y,key).setScale(this.graphicsTheme.scale(key));
 }
 private drawRail(){
 const track=this.graphicsTheme.key(themeKey('railfield1'));
 const railWidth=this.refinedLandscape?Math.max(depotWidth*TILE,this.scale.width*2):depotWidth*TILE;
 const key=JSON.stringify([state.rail.lanes,state.progress.level,track,this.refinedLandscape,railWidth,this.graphicsTheme.key(themeKey('southM'))]);if(key===this.railSignature)return;this.railSignature=key;this.railLayer.clear(true,true);this.canopy.clear(true,true);this.platformBoards.clear();
 for(const lane of state.rail.lanes){
 if(this.refinedLandscape){
  const edge=this.graphicsTheme.key('ballastEdge');
  this.railLayer.add(this.add.tileSprite(0,lane.row*TILE-10,railWidth,52,edge)
   .setOrigin(0).setTilePosition(lane.id*113,0).setDepth(-.48));
 }
 this.railLayer.add(this.add.tileSprite(0,lane.row*TILE,railWidth,2*TILE,track).setTileScale(this.graphicsTheme.scale(track)).setOrigin(0).setDepth(0));if(!lane.platform)continue;const start=platformStart(lane);const end=start+lane.platform;
 for(let x=start+2;x<end-2;x++){if(x===bridgeX)continue;const k=x===start+2?'canopyL':x===end-3?'canopyR':'canopyM';this.canopy.add(this.stationImage(x*TILE,(lane.row-3)*TILE-10,k).setOrigin(0).setDepth(800).setAlpha(this.roofAlpha).setVisible(this.roofAlpha>.005));}
 for(let x=start;x<end;x++){const k=(lane.id===1?'south':'islandFit')+(x===start?'L':x===end-1?'R':'M');this.railLayer.add(this.stationImage(x*TILE,(lane.row-3)*TILE,k).setOrigin(0).setDepth(-.1));}
 // Narrow paved access links short platforms to the shared crossing.
 if(lane.id>1)for(let x=end;x<=bridgeX;x++)this.railLayer.add(this.stationImage(x*TILE,(lane.row-2)*TILE,'paving').setOrigin(0).setDepth(0));
 for(const x of [start+2,end-3]){if(x===bridgeX||x<start||x>=end)continue;this.railLayer.add(this.stationImage((x+.5)*TILE,(lane.row-2)*TILE,'railMarker').setOrigin(.5,1).setDepth(5));}this.railLayer.add(this.stationImage((start+3.5)*TILE,(lane.row-2)*TILE,'railSign').setOrigin(.5,1).setDepth(5));const board=this.add.text((start+3.5)*TILE,(lane.row-2)*TILE-24,'',{fontSize:'6px',color:'#f6e6c3',backgroundColor:'#314d40'}).setOrigin(.5).setDepth(6);this.platformBoards.set(lane.id,board);this.railLayer.add(board);this.railLayer.add(this.stationImage((42+(lane.offset??0))*TILE,(lane.row-2.5)*TILE,'platform_number_blank').setOrigin(.5).setDepth(4));this.railLayer.add(this.add.text((42+(lane.offset??0))*TILE,(lane.row-2.5)*TILE,`P${lane.id}${platformUsage(lane)==='cargo'?' B':''}`,{fontSize:'10px',color:'#37453a',backgroundColor:'#e1d5ab'}).setOrigin(.5).setDepth(5));}
 const max=Math.max(23,...state.rail.lanes.filter(l=>l.platform).map(l=>l.row-2));if(max>23){for(let y=24;y<=max;y++){this.railLayer.add(this.stationImage(bridgeX*TILE,y*TILE,'bridge').setOrigin(0).setDisplaySize(TILE,TILE).setDepth(700));}}
 }
 private drawPlatformInformation(){
  const now=performance.now();
  if(this.platformNoticesAt>now)return;
  this.platformNoticesAt=now+250;
  const style=state.studio;
  const sign=signText(state);
  if(this.stationName.text!==sign){
   this.stationName.setText(sign).setScale(Math.min(1,54/this.stationName.width));
  }
  if(style)this.stationName.setBackgroundColor(colors[style.color]);
  const rows=platformNotices(state.rail,state.minute);
  const runs=visibleTrips(state.rail);
  const next=rows[preferences.motion&&!reducedMotion.matches?Math.floor(state.minute/5)%Math.min(3,rows.length||1):0];
  const summary=next?`${platformNoticeTime(next.arrival,state.minute)}  ${next.destination.slice(0,10)}
${next.platform?tr('PERON ','PLATFORM ')+next.platform:'—'}`:tr('JADWAL KERETA','TRAIN TIMES');
  for(const text of this.hallBoardTexts)if(text.text!==summary)text.setText(summary);
  for(const [lane,text] of this.platformBoards){
   const row=rows.find(r=>r.platform===lane);
   const run=runs.find(t=>t.lane===lane&&t.phase!=='waiting');
   const cue=run&&platformCue(run,state.minute,state.name);
   const label=run?.through?tr('LANGSUNG','NONSTOP')+(run.service.direction==='east'?' →':' ←'):
    run?.meeting&&run.phase==='stopped'&&run.meeting.until>state.minute?(run.meeting.kind==='pass'?tr('DISUSUL','PASS'):tr('SILANG','MEET')):
    cue&&Math.floor(state.minute*2)%3!==0?tr(cue[0],cue[1]).toUpperCase():
    row?row.destination.slice(0,9):`P${lane}`;
   const name=style?.lanes[lane];
   const copy=name&&(!run||Math.floor(state.minute)%4===0)?lane+' · '+name:label;
   if(text.text!==copy)text.setText(copy);
   if(style)text.setBackgroundColor(colors[style.color]);
  }
  const panel=app.querySelector<HTMLElement>('.platform-info-records');
  if(panel)drawPlatformNotices(panel,rows,state.minute,lang);
 }
 private town!:ReturnType<typeof communityWorld>;
 private tracking?:number;
 followTrain(id:number){
  if(!this.trainSprites.has(id)){
   status(tr('Kereta sudah keluar stasiun.','The train has left.'));
   return;
  }
  if(!closeWorkspaces())return;
  this.zoomAnchor=undefined;
  this.centerTarget=false;
  this.tracking=id;
  this.scenic?.enter();
 }
 private actorTarget?:{staff:boolean;id:number};
 private followActor(staff:boolean,id:number){
  this.tracking=undefined;this.centerTarget=false;this.zoomAnchor=undefined;
  this.actorTarget={staff,id};this.scenic?.enter();
 }
 private followMotion(delta:number){
  if(this.actorTarget){
   const {staff,id}=this.actorTarget;
   const image=staff?this.staffSprites.get(id)?.image:this.people.get(id)?.sprite;
   if(!image?.visible||!this.scenic?.active()||!preferences.motion||this.dragging||reducedMotion.matches){
    this.actorTarget=undefined;this.scenic?.exit();return;
   }
   const cam=this.cameras.main;
   cam.centerOn(damp(cam.midPoint.x,image.x,delta,160),damp(cam.midPoint.y,image.y-18,delta,160));
   return;
  }
  if(this.tracking===undefined)return;
  const parts=this.trainSprites.get(this.tracking);
  const run=visibleTrips(state.rail).find(t=>t.id===this.tracking);
  if(!parts?.length||!run||!this.scenic?.active()||!preferences.motion||reducedMotion.matches){
   this.tracking=undefined;
   this.scenic?.exit();
   return;
  }
  if(this.dragging){this.tracking=undefined;return;}
  const lead=parts[run.service.direction==='east'?parts.length-1:0];
  const cam=this.cameras.main;
  const x=lead.x+(run.service.direction==='east'?-1:1)*Math.min(cam.width/cam.zoom*.23,lead.displayWidth);
  cam.centerOn(damp(cam.midPoint.x,x,delta,160),damp(cam.midPoint.y,lead.y-38,delta,160));
 }
 private departureSeen=false;
 private throughNotice!:ReturnType<typeof trafficNotice>;
 private hallProps!:Phaser.GameObjects.Graphics;
 private footprint?:Phaser.GameObjects.Image;
 private staffSignals!:Phaser.GameObjects.Graphics;
 private drawTrains(){
  this.town.draw(state,tool==='select'&&!this.exterior&&!Object.keys(state.progress.architecture?.shell??{}).length,preferences.motion);
  this.town.clearEmblem();
  const unit=state.progress.book?.community?.specialUnit;
  this.drawPlatformInformation();
  this.forecourt.update(state,this.streetTime,tool==='select'&&preferences.motion&&!reducedMotion.matches);
  this.junction.update(state,preferences.motion&&!reducedMotion.matches);
  const active=visibleTrips(state.rail).filter(t=>t.phase!=='waiting'&&!(t.phase==='entering'&&state.minute<t.since)),ids=new Set(active.map(t=>t.id));for(const [id,parts] of this.trainSprites)if(!ids.has(id)){parts.forEach(p=>p.destroy());this.trainSprites.delete(id);}
  for(const t of active){const lane=state.rail.lanes.find(l=>l.id===t.lane);if(!lane)continue;const v=t.service,east=v.direction==='east';const ordered=orderedCars(v.cars,east);const cars:(Car|'loco')[]=east?[...ordered,'loco']:['loco',...ordered];let parts=this.trainSprites.get(t.id);if(!parts){parts=cars.map(()=>this.add.image(0,0,'car').setOrigin(.5,1));this.trainSprites.set(t.id,parts);}
   const center=trainMotion(t,state.minute,depotWidth).center;
   let cursor=center-length(v.cars)/2;
   if(!this.departureSeen&&t.phase==='leaving'&&v.contractId!==undefined&&state.regional.contracts.some(c=>c.id===v.contractId&&c.category!=='freight')&&!v.pass&&!firstContractTripCompleted(state)){
    this.departureSeen=true;
    if(!tripBell(state.rail,t,'trainDeparture'))stationCue('departure');
    const cam=this.cameras.main;
    if(preferences.motion&&tool==='select'&&!this.exterior&&!this.input.activePointer.isDown&&!matchMedia('(prefers-reduced-motion: reduce)').matches&&
       cam.worldView.contains(center*TILE,lane.row*TILE)&&!app.querySelector('.rail-panel,dialog[open]')){
     const shift=Math.min(6*TILE,cam.worldView.width*.16)*(east?1:-1);
     cam.pan(cam.midPoint.x+shift,cam.midPoint.y,1600,'Sine.easeInOut');
     journal.wave();
    }
   }
   for(let i=0;i<cars.length;i++){const c=cars[i],w=c==='loco'?8:12,pose=junctionPose(t,lane,cursor+w/2,w),paint=v.carLiveries?.[carIndex(i,v.cars.length,east)]??v.livery;
    const classic=rollingTexture(c,c==='loco'?v.livery:paint,v.locoModel,east,doorFrame(t,state.minute),assets);
    const tex=this.graphicsTheme.key(classic);
    const p=parts[i],y=pose.y*TILE;if(p.texture.key!==tex)p.setTexture(tex);p.setDisplaySize(pose.span*TILE,p.height*this.graphicsTheme.scale(tex)).setPosition(pose.x*TILE,y).setRotation(pose.angle).setDepth(y);cursor+=w;
    if(c==='loco'&&unit!==undefined&&state.rail.fleet.find(f=>f.id===v.fleetId)?.unitIds?.includes(unit)){
     this.town.emblem(p.x,p.y,pose.angle,east);
    }
   }
  }
 }
 private captureMotion(s:State,staffPaths:ReadonlyMap<number,readonly Cell[]>){
  const passengerIds=new Set<number>();for(const p of s.passengers.people){passengerIds.add(p.id);this.passengerMotion.record(p.id,p.pos,p.dir,p.seated,p.sprintVia?[p.sprintVia]:[],p.walked?p.prev:undefined);}this.passengerMotion.retain(passengerIds);
  const staffIds=new Set<number>();for(const e of s.staff.employees){if((e.drivingUntil??0)>s.minute)continue;staffIds.add(e.id);this.staffMotion.record(e.id,e.pos,undefined,false,staffPaths.get(e.id));}this.staffMotion.retain(staffIds);
  if(!timeGoal||speed!==eventSpeed)return;
  const result=timeGoalResult(s,timeGoal);
  if(!result)return;
  const goal=timeGoal;
  cancelTimeGoal();
  if(result==='operator'){
   this.time.delayedCall(0,()=>openStationTask('rail:traffic'));
   return false;
  }
  if(result==='watch'&&goal.kind==='watch'){
   this.time.delayedCall(0,()=>openOperations(goal.serviceId+':'+goal.scheduled));
   return false;
  }
  if(result==='occasion'){
   this.zoomAnchor=undefined;
   this.centerTarget=true;
  }
  this.time.delayedCall(0,()=>status(result==='departure'
   ?tr('Kereta telah berangkat. Waktu dijeda.','The train departed. Time is paused.')
   :result==='wave'?tr('Menjelang arus penumpang. Waktu dijeda.','Passenger arrival window. Time paused.')
   :result==='occasion'?tr('Acara dimulai. Waktu dijeda.','The event has started. Time is paused.')
   :result==='renewal'
    ?tr('Perpanjangan siap ditinjau. Ketuk jam untuk membukanya.','A renewal offer is ready. Tap the clock to open it.')
    :tr('Kejadian belum tercapai. Periksa jadwal atau kontrak.','The event hasn’t occurred. Check the timetable or contracts.')));
  return false;
 }
 private ensureMotion(){for(const p of state.passengers.people)this.passengerMotion.ensure(p.id,p.pos,p.dir,p.seated);for(const e of state.staff.employees)if((e.drivingUntil??0)<=state.minute)this.staffMotion.ensure(e.id,e.pos);}
 setPassengerOverlay(mode:PassengerOverlay){this.passengerOverlay=mode;}
 focusPassenger(p:{x:number,y:number}){this.cameras.main.centerOn((p.x+.5)*TILE,(p.y+.5)*TILE);}
 private drawPassengerOverlay(){const g=this.passengerLayer;g.clear();if(this.passengerOverlay==='normal'||tool!=='select'||this.exterior)return;if(this.passengerOverlay==='service'){for(const a of state.items.filter(a=>a.kind==='ticket'||Object.hasOwn(state.commerce.shops,a.id))){const n=state.passengers.people.filter(p=>p.phase==='ticket'&&p.counter===a.id||p.phase==='shop'&&p.shopId===a.id).length;const f=catalog[a.kind];g.fillStyle(n>=5?0xc45c40:n>=2?0xe4b052:0x6dba7a,.38).fillRect(a.x*TILE,a.y*TILE,f.w*TILE,f.h*TILE);g.lineStyle(1,n>=5?0xc45c40:n>=2?0xe4b052:0x6dba7a,.9).strokeRect(a.x*TILE,a.y*TILE,f.w*TILE,f.h*TILE);}return;}for(const r of passengerDensity(state.passengers.people)){const c=this.passengerOverlay==='density'?(r.count>=5?0xd95945:r.count>=3?0xe3ab4d:0x7ab66e):(r.satisfaction/r.count<45?0xd95945:r.satisfaction/r.count<75?0xe3ab4d:0x7ab66e);g.fillStyle(c,.45).fillRect(r.x*TILE,r.y*TILE,TILE,TILE);}}
 private drawPeople(){const active=new Set(state.passengers.people.map(p=>p.id));for(const [id,obj] of this.people)if(!active.has(id)){obj.bubble.destroy();this.people.delete(id);this.passengerMotion.forget(id);if(this.boardingEvents.get(id)?.kind==='board')obj.sprite.destroy();else if(preferences.motion)this.retiringPeople.set(id,{sprite:obj.sprite,until:state.minute+.85});else obj.sprite.destroy();}
  for(const [id,o] of this.retiringPeople){const a=(o.until-state.minute)/.85;if(a<=0||!preferences.motion||active.has(id)){o.sprite.destroy();this.retiringPeople.delete(id);}else o.sprite.setAlpha(a);}
  const shown:{x:number;y:number}[]=[];
  const f=state.minute-Math.floor(state.minute);for(const p of state.passengers.people){const hurry=preferences.motion&&!reducedMotion.matches&&p.phase==='platform'&&state.rail.trips.some(t=>t.service.id===p.serviceId&&t.scheduled===p.scheduled&&t.phase==='stopped'&&Math.max(t.since+t.service.dwell,t.meeting?.until??0)-state.minute<7);
  const pose=this.passengerMotion.sample(p.id,f,hurry?.65:Math.max(1,this.motionSpeed/2))!;const event=this.boardingEvents.get(p.id);const alight=preferences.motion&&event?.kind==='alight'&&state.minute-event.at<1?sampleBoarding(event,state.minute,pose):undefined;const x=((alight?.x??pose.x)+.5)*TILE,y=((alight?.y??pose.y)+.9)*TILE-pose.seatBlend*TILE*.65-(hurry&&pose.walking?Math.abs(Math.sin(f*Math.PI*2))*2:0);const base=`p_${p.appearance}`;const anim=passengerPose(p.appearance,p.kind,pose.walking,pose.seated,p.phase,p.id);const candidate=`${base}_${anim}_${pose.dir}_${pose.walking?pose.frame:0}`;const texture=alight&&event?this.boardTexture(event,alight):this.actorTexture(candidate)?candidate:`p_casual_man_${pose.walking?'walk':'idle'}_${pose.dir}_${pose.walking?pose.frame:0}`;let obj=this.people.get(p.id);if(!obj){obj={sprite:this.actorSprite(x,y,texture),bubble:this.add.image(x,y-25,`bubble_${p.emotion}`).setOrigin(.5,1).setDisplaySize(14,14)};this.people.set(p.id,obj);}const bridge=Math.abs(pose.x-bridgeX)<.35&&pose.y>=24;obj.sprite.setPosition(x,y).setDepth(alight?.nearTrain&&event?.north?(event.door.y+.9)*TILE-.1:bridge?710:y+1).setAlpha(alight?alight.alpha:preferences.motion?actorFade(state.minute,p.spawned):1);this.updateActor(obj.sprite,texture,p.id,alight?undefined:p);const bubble=this.graphicsTheme.key(`bubble_${p.emotion}`);if(obj.bubble.texture.key!==bubble)obj.bubble.setTexture(bubble).setDisplaySize(14,14);const bob=preferences.motion&&!reducedMotion.matches?Math.sin(this.streetTime*.004+p.id)*1.5:0;
  // Keep neighbouring reactions readable when a whole train leaves at once.
  const show=!this.scenic?.active()&&(p.emotion==='angry'||(p.id%3===0&&p.emotion!=='waiting'))
   &&!shown.some(q=>Math.abs(q.x-x)<26&&Math.abs(q.y-y)<22);
  if(show)shown.push({x,y});
  obj.bubble.setPosition(x,y-23+bob).setDepth(1200).setAlpha(obj.sprite.alpha).setVisible(show);
 }}

 private point(p:Phaser.Input.Pointer){const a=this.cameras.main.getWorldPoint(p.x,p.y);return {x:a.x/TILE,y:a.y/TILE};}
 private tile(p:Phaser.Input.Pointer,k?:Kind){
  const a=this.point(p),n=k&&isSubgrid(k)&&snapHalf?2:1;
  const tile={x:Math.floor(a.x*n)/n,y:Math.floor(a.y*n)/n};
  if(k==='ticketGate'&&tile.y===mainGateSite.y&&tile.x===mainGateSite.x+1)return {...mainGateSite};
  return tile;
 }
 public undoLast(){if(!undoConstruction(state,constructionUndo)){status(tr('Undo tidak tersedia setelah simulasi atau perubahan lain.','Undo unavailable after simulation or other changes.'));return;}constructionUndo=undefined;cashCheckpoint=state.money;this.refreshArchitecture();hud();void persist(true);status(tr('Konstruksi terakhir dibatalkan.','Last construction undone.'));}
 private redraw(){this.placed.clear(true,true);this.hallBoardTexts=[];this.platformNoticesAt=0;this.gateSprite=undefined;this.standingLamps.clear();this.shopSigns.clear();this.moduleSigns.clear();for(const i of state.items){const a=catalog[i.kind];let texture:string=variantKey(i.kind,i.variant);if(i.kind==='shopModule'){const parent=state.items.find(a=>a.id===i.parent);if(parent){const modules=state.items.filter(a=>a.parent===parent.id).sort((a,b)=>a.x-b.x);texture='module_'+parent.kind+'_'+moduleSide(modules.findIndex(a=>a.id===i.id),modules.length);}}if(i.kind==='partitionH'||i.kind==='glassH'){const adjacent=(dx:number)=>state.items.some(o=>o.kind===i.kind&&o.x===i.x+dx&&o.y===i.y);if(adjacent(1)&&!adjacent(-1))texture+='_left';else if(adjacent(-1)&&!adjacent(1))texture+='_right';}const p=this.stationImage(i.x*TILE+a.w*TILE/2,(i.y+a.h)*TILE,texture).setOrigin(.5,1).setDepth(isFloor(i.kind)?1:(i.y+a.h)*TILE);this.placed.add(p);if(i.kind==='platformBoard'){
 const board=this.add.text(p.x,p.y-15,'',{fontSize:'6px',color:'#fff2bf',backgroundColor:'#294738',align:'center'}).setOrigin(.5).setDepth(p.depth+.1);
 this.placed.add(board);this.hallBoardTexts.push(board);
 }if(i.kind==='ticketGate')this.gateSprite={item:i,image:p};if(i.kind==='lamp')this.standingLamps.set(i.id,p);if(i.kind==='shopModule'&&i.parent)this.moduleSigns.set(i.id,{image:p,parent:i.parent,texture});if(isShop(i.kind)){const bubble=this.add.image(p.x,p.y-30,'bubble_sold_out').setDisplaySize(14,14).setDepth(1200);this.placed.add(bubble);this.shopSigns.set(i.id,{image:p,bubble});}}}
 private drawTicketGate(){
  if(!this.gateSprite)return;
  const {item,image}=this.gateSprite;
  const open=ticketGateOpen(item,state.passengers.people)||
  state.staff.employees.some(e=>onShift(e,state.minute)&&gateTile(item,e.pos));
  const texture=open?'ticketGateOpen':'ticketGate';
  this.graphicsTheme.apply(image,texture);
 }
 private openShops=new Set<number>();
 private drawCommerce(){
  this.openShops.clear();
  for(const [id,sign] of this.shopSigns){
   const shop=state.commerce.shops[id];
   if(!shop)continue;
   const withinHours=isOpen(shop,state.minute);
   const open=withinHours&&staffedShop(state,id,state.minute);
   if(open)this.openShops.add(id);
   const texture=shop.kind==='vendingDecor'
    ?variantKey(shop.kind,state.items.find(item=>item.id===id)?.variant)
    :open?shop.kind:`${shop.kind}_closed`;
   const original=themeKey(texture);
   this.graphicsTheme.apply(sign.image,original);
   // Keep the enamel shop badge visible even on the narrowest kiosk.
   const badge=shop.kind!=='vendingDecor'&&sign.image.texture.key!==original;
   sign.bubble.setPosition(sign.image.x+(badge?sign.image.displayWidth/2-4:0),sign.image.y-(badge?34:30));
   const status=this.graphicsTheme.key('bubble_sold_out');
   if(sign.bubble.texture.key!==status)sign.bubble.setTexture(status).setDisplaySize(14,14);
   sign.bubble.setVisible(withinHours&&shopOutOfStock(shop).length>0);
  }
  for(const sign of this.moduleSigns.values()){
   if(!state.commerce.shops[sign.parent])continue;
   const key=themeKey(this.openShops.has(sign.parent)?sign.texture:sign.texture+'_closed');
   this.graphicsTheme.apply(sign.image,key);
  }
 }
 private drawStaff(){const staff=state.staff.employees.filter(e=>e.activity!=='off'&&(e.drivingUntil??0)<=state.minute),active=new Set(staff.map(e=>e.id));for(const [id,o] of this.staffSprites)if(!active.has(id)){o.image.destroy();this.staffSprites.delete(id);this.staffMotion.forget(id);}const f=state.minute-Math.floor(state.minute);for(const e of staff){const pose=this.staffMotion.sample(e.id,f,Math.max(1,this.motionSpeed/2))!;const anim=staffPose(e.activity,pose.walking,e.resting,pose.frame,state.minute,e.id,preferences.motion);const seated=!pose.walking&&e.activity==='rest'&&state.items.some(i=>(i.kind==='staffRest'||i.kind==='bench')&&Math.abs(i.x-pose.x)<=1.5&&Math.abs(i.y+1-pose.y)<.6);const x=(pose.x+.5)*TILE,y=(pose.y+.9)*TILE-(seated?TILE*.45:0);const usesTrolley=e.role==='porter'&&anim.pose==='carry'&&porterUsesTrolley(state.commerce,e.id);
 const peer=e.exchange&&(e.exchange.kind==='guide'?state.passengers.people:state.staff.employees).find(p=>p.id===e.exchange!.partner);
 const facing=peer&&!pose.walking&&preferences.motion&&!reducedMotion.matches&&Math.abs(peer.pos.x-e.pos.x)<4?(peer.pos.x>e.pos.x?'east':'west'):pose.dir;
 const texture=staffTaskTexture(e.role,e.appearance,seated?'sit':anim.pose,facing,seated?0:anim.frame,preferences.motion,usesTrolley);let o=this.staffSprites.get(e.id);if(!o){o={image:this.actorSprite(x,y,texture)};this.staffSprites.set(e.id,o);}this.updateActor(o.image,texture,e.id,e);o.image.setPosition(x,y).setDepth(Math.abs(pose.x-bridgeX)<.35&&pose.y>=24?710:y+1);}this.litterLayer.clear();this.taskLayer.clear();for(const e of staff){if(!e.resting||!onShift(e,state.minute))continue;const p=this.staffMotion.sample(e.id,f,Math.max(1,this.motionSpeed/2))!;this.taskLayer.fillStyle(0xc58d54).fillCircle((p.x+.5)*TILE,(p.y-.5)*TILE,2);}const c=state.commerce;this.warehouseLayer.clear();const width=Math.min(60,40+Math.floor((c.capacity-300)/100)*4);const wp=warehousePoint(state.progress),wx=wp.x*TILE-width/2,wy=(wp.y-1.3)*TILE;this.warehouseSign.setPosition(wp.x*TILE,wp.y*TILE).setDepth(wp.y*TILE+5);this.warehouseLabel.setPosition(wp.x*TILE,(wp.y-1.6)*TILE).setDepth(wp.y*TILE+6);this.warehouseLayer.setDepth(wp.y*TILE+4);this.warehouseLayer.fillStyle(0x655740).fillRect(wx,wy,width,20);this.warehouseLayer.fillStyle(0xa58b62).fillRect(wx+2,wy+2,width-4,16);this.warehouseLayer.fillStyle(0x786548).fillRect(wx-2,wy-5,width+4,7);for(let n=0;n<Math.min(6,Math.ceil(Object.values(c.warehouse).reduce((a,b)=>a+b,0)/50));n++){this.warehouseLayer.fillStyle(0xc2a373).fillRect(wx+3+n%3*8,wy+4+Math.floor(n/3)*7,7,6);}if(customWarehouse(state.progress)){this.warehouseLayer.clear();const racks=warehouseCells(state.progress,c.capacity);for(const r of racks){const x=r.x*TILE,y=r.y*TILE;this.warehouseLayer.fillStyle(0x655740).fillRect(x+1,y+1,14,14);this.warehouseLayer.fillStyle(0xa58b62).fillRect(x+2,y+2,12,11);this.warehouseLayer.fillStyle(0xc2a373).fillRect(x+4,y+4,8,6);}this.warehouseSign.setPosition(wp.x*TILE,wp.y*TILE);this.warehouseLabel.setPosition(wp.x*TILE,(wp.y-.8)*TILE);}this.warehouseLabel.setText(lang==='id'?'GUDANG':'WAREHOUSE');for(const d of c.unloads??[]){if(d.picked)continue;const x=d.source.x*TILE+2+(d.id%3)*5,y=d.source.y*TILE+2+(Math.floor(d.id/3)%2)*6;this.taskLayer.fillStyle(0x765739).fillRect(x,y,7,6);this.taskLayer.fillStyle(0xc8a572).fillRect(x+1,y+1,5,4);}for(const l of state.rail.lanes.filter(l=>l.freight&&l.platform)){this.taskLayer.fillStyle(0xa98d59).fillRect(44*TILE,(l.row-2)*TILE,14,4);}for(const a of state.items.filter(a=>binCapacity(a.kind)>0&&(state.staff.bins?.[a.id]??0)>=binCapacity(a.kind))){this.taskLayer.fillStyle(0xc66d42).fillRect(a.x*TILE+4,a.y*TILE+1,8,3);}for(const p of state.staff.litter){this.litterLayer.fillStyle(0x807762).fillRect(p.x*TILE+5,p.y*TILE+8,7,4);this.litterLayer.fillStyle(0xe8ddc4).fillRect(p.x*TILE+5,p.y*TILE+7,5,3);}}
 private walkHint?:Phaser.GameObjects.Text;
 private walkCache?:{key:string;study:ReturnType<typeof studyWalk>;before?:number};
 private drawPreview(p:Phaser.Input.Pointer){this.preview.clear();this.walkHint?.setVisible(false);this.footprint?.setVisible(false);const k=tool==='move'?state.items.find(i=>i.id===selected)?.kind:tool in catalog?tool as Kind:undefined;if(!k)return;const {x,y}=this.tile(p,k),a=catalog[k];let px=x,py=y,w=a.w,h=a.h;
 if(k==='ticketGate'){px=mainGateSite.x;py=mainGateSite.y;}
 let ok=k==='doorway'&&tool!=='move'?canPlaceDoor(state,x,y):valid(state,k,px,py,tool==='move'?selected:0)&&(tool==='move'||state.money>=a.cost);if(isFloor(k)&&areaMode&&areaStart&&tool!=='move'){px=Math.min(x,areaStart.x);py=Math.min(y,areaStart.y);w=Math.abs(x-areaStart.x)+1;h=Math.abs(y-areaStart.y)+1;ok=w*h<=512;let cost=0;for(let j=py;j<py+h&&ok;j++)for(let i=px;i<px+w&&ok;i++){if(state.items.some(o=>o.kind===k&&o.x===i&&o.y===j))continue;ok=valid(state,k,i,j);cost+=a.cost;}ok=ok&&cost<=state.money;}const c=ok?0x7bcf8f:0xe46b5d;this.preview.fillStyle(c,.3).fillRect(px*TILE,py*TILE,w*TILE,h*TILE);this.preview.lineStyle(2,c,.9).strokeRect(px*TILE,py*TILE,w*TILE,h*TILE);
  if(ok&&(k==='ticket'||k==='ticketMachine')){
   const original=tool==='move'?state.items.find(i=>i.id===selected):undefined;
   const key=[state.minute,state.nextId,original?.id,k,x,y].join('/');
   if(this.walkCache?.key!==key)this.walkCache={key,study:studyWalk(state,{kind:k,x,y,id:original?.id??-1}),
    before:original?studyWalk(state,original)?.minutes:undefined};
   const {study,before}=this.walkCache;
   let label=tr('Rute terhalang','Route blocked');
   if(study){
    for(const steps of [study.approach,study.onward])for(const cell of steps){
     const busy=study.crowded(cell);
     this.preview.fillStyle(0x142939,.92).fillCircle((cell.x+.5)*TILE,(cell.y+.5)*TILE,4);
     this.preview.fillStyle(busy?0xff573f:steps===study.approach?0xffd56d:0x64f3e1)
      .fillCircle((cell.x+.5)*TILE,(cell.y+.5)*TILE,3);
    }
    const delta=before===undefined?'':' ('+(study.minutes>before?'+':'')+(study.minutes-before)+')';
    label=tr('Jalan ke J','Walk to T')+study.track+' · ~'+study.minutes+' min'+delta+
      (study.hot?tr(' · Padat ',' · Busy ')+study.hot:'');
   }
   this.walkHint??=this.add.text(0,0,'',{fontSize:'10px',color:'#fff3cf',backgroundColor:'#12383c',padding:{x:4,y:3}}).setOrigin(.5,1).setDepth(1902);
   const cam=this.cameras.main;
   this.walkHint.setText(label).setVisible(true);
   const margin=this.walkHint.width/2+5;
   this.walkHint.setPosition(Phaser.Math.Clamp((px+w/2)*TILE,cam.worldView.left+margin,cam.worldView.right-margin),py*TILE-12);
  }
  const texture=this.graphicsTheme.key(themeKey(k));
  if(!isFloor(k)&&this.textures.exists(texture)){
   this.footprint??=this.add.image(0,0,texture).setOrigin(.5,1).setDepth(1899);
   this.footprint.setTexture(texture).setScale(this.graphicsTheme.scale(texture)).setAlpha(.6)
    .setPosition((px+w/2)*TILE,(py+h)*TILE).setVisible(true);
   for(const rider of state.passengers.people){
    if(!rider.path.some(cell=>cell.x>=px&&cell.x<px+w&&cell.y>=py&&cell.y<py+h))continue;
    for(const cell of rider.path)this.preview.fillStyle(0xffba49,.78).fillCircle((cell.x+.5)*TILE,(cell.y+.5)*TILE,2);
   }
  }
 }
 private chooseAppearance(id:number,onChange:()=>void){if(app.querySelector('.appearance-dialog'))return;const item=state.items.find(i=>i.id===id);if(!item)return;const kind=item.kind,vs=variants[kind];if(!vs)return;const was=speed;speed=0;refreshSpeed();const d=document.createElement('dialog');d.className='experience-dialog appearance-dialog';const title=document.createElement('h2');title.textContent=tr('Pilih tampilan','Choose appearance');const body=document.createElement('div');body.className='appearance-options';for(let i=0;i<=vs.length;i++){const b=document.createElement('button'),img=document.createElement('img'),span=document.createElement('span');assetPreview(img,themeKey(variantKey(kind,i)));img.alt='';const look=isDecoration(kind)?decorations[kind].looks[i]:isWaitingSeat(kind)?waitingSeatLooks[i]:undefined;
 span.textContent=look?tr(look[0],look[1]):i===0?tr('Bawaan','Default'):vs[i-1].replaceAll('_',' ');b.append(img,span);const active=(item.variant??0)===i;b.classList.toggle('active',active);b.setAttribute('aria-pressed',String(active));b.onclick=()=>{const current=state.items.find(a=>a.id===id);if(current){current.variant=i;this.redraw();changed();onChange();}d.close();};body.append(b);}const close=document.createElement('button');close.textContent=tr('Tutup','Close');close.onclick=()=>d.close();d.append(title,body,close);app.append(d);d.addEventListener('close',()=>{d.remove();speed=was;refreshSpeed();});d.showModal();}
 private inspectItem(id:number){const item=state.items.find(i=>i.id===id);if(!item||!closeWorkspaces())return;const panel=document.createElement('section');panel.className='rail-panel task-hub facility-inspector';panel.dataset.hub='station';const head=document.createElement('div');head.className='rail-head';const title=document.createElement('h2');title.textContent=facilityName(item.kind);head.append(title,iconButton(tr('Tutup','Close'),'close',()=>panel.remove()));const preview=document.createElement('div');preview.className='facility-preview';const img=document.createElement('img');assetPreview(img,themeKey(variantKey(item.kind,item.variant)));img.alt='';const meta=document.createElement('span');meta.textContent=`#${item.id} · ${catalog[item.kind].w} × ${catalog[item.kind].h}`;preview.append(img,meta);const tasks=document.createElement('div');tasks.className='task-list';const action=(idLabel:string,enLabel:string,icon:string,fn:()=>void)=>{const b=iconButton(tr(idLabel,enLabel),icon,fn);const arrow=document.createElement('span');arrow.className='task-arrow';arrow.textContent='›';b.append(arrow);tasks.append(b);};const apply=(fn:()=>boolean,undo=true)=>{speed=0;refreshSpeed();const before=structuredClone(state);if(!fn()){status(tr('Tindakan tidak tersedia; periksa akses, kapasitas dan dana.','Action unavailable; check access, capacity and funds.'));return;}this.redraw();if(undo)rememberConstruction(before);else{constructionUndo=undefined;changed();}panel.remove();status(tr('Perubahan diterapkan.','Change applied.'));};if(isShop(item.kind)||item.kind==='shopModule'){action('Kelola toko','Manage shop','shop',()=>openCommerce(item.parent??item.id));if(item.kind!=='vendingDecor')action('Perpanjang toko · 150','Extend shop · 150','plus',()=>apply(()=>extendShop(state,item.parent??item.id)));}else if(['atm','prayerRoom','lockerDecor','clinic','lounge','toilet','bin','recyclingDecor','infoDesk','securityPost','dispatchDesk','workshopDesk','staffRest','planter'].includes(item.kind))action('Kelola pelayanan','Manage services','staff',()=>openStationTask(`staff:2:${item.id}`));else if(item.kind==='ticket'||item.kind==='ticketMachine')action('Tambah mesin tiket · 450','Add ticket machine · 450','plus',()=>{panel.remove();choose('ticketMachine');});
 if(item.kind==='ticket')action('Kelola petugas loket','Manage ticket staff','staff',()=>this.openWorkforce(item.id));if(variants[item.kind])action('Ganti tampilan','Change appearance','layers',()=>this.chooseAppearance(id,()=>{assetPreview(img,themeKey(variantKey(item.kind,item.variant)));}));if(item.kind!=='shopModule'&&item.kind!=='ticketGate'){action('Pindahkan','Move','wrench',()=>{panel.remove();choose('move');selected=id;status(tr('Pilih lokasi tujuan.','Select destination.'));});action('Bangun lagi','Build another','build',()=>{panel.remove();choose(item.kind);});}if(['partitionH','partitionV','glassH','glassV','wallH','wallV'].includes(item.kind))action('Putar arah','Rotate','undo',()=>apply(()=>rotate(state,id)));action('Hancurkan','Demolish','demolish',()=>{if(confirm(tr('Hancurkan fasilitas ini tanpa pengembalian uang?','Demolish this facility without refund?')))apply(()=>remove(state,id),false);});panel.append(head);
 if(item.kind!=='platformBoard')panel.append(preview);
 if(item.kind==='bench'||item.kind==='premiumBench'||isWaitingSeat(item.kind)){
  const seated=state.passengers.people.filter(p=>p.seated&&p.pos.y===Math.ceil(item.y+1)&&p.pos.x>=Math.floor(item.x)&&p.pos.x<Math.floor(item.x)+catalog[item.kind].w);
  meta.textContent=tr('Terisi ','Occupied ')+seated.length+'/'+catalog[item.kind].w;
  for(const p of seated)action('Penumpang #'+p.id+' · '+p.destination,'Rider #'+p.id+' · '+p.destination,'ticket',()=>openPassengers(p.id));
 }
 if(isStationService(item.kind)||item.kind==='toilet'){
  const wait=state.passengers.people.filter(p=>p.visit?.id===id||p.toiletId===id);
  const fee=item.kind==='toilet'?state.staff.toiletFees[id]??0:serviceFee(state,id,item.kind);
  const dirty=item.kind==='toilet'&&(state.staff.washrooms?.[id]??0)>=4;
  meta.textContent=tr('Pengguna ','Visitors ')+wait.length+' · '+(fee?fee+' ◉':tr('Gratis','Free'))+(dirty?tr(' · Perlu dibersihkan',' · Needs cleaning'):'');
 }
 const shop=state.commerce.shops[item.parent??id];
 if(shop){
  const queue=state.passengers.people.filter(p=>p.shopId===shop.id).length;
  meta.textContent=tr('Antrean ','Queue ')+queue+' · '+tr('Stok ','Stock ')+Object.values(shop.stock).reduce((a,b)=>a+b,0)+'/'+shop.capacity;
  action('Pasok barang','Restock','shop',()=>openCommerce(undefined,'stock'));
 }
 if(item.kind==='platformBoard'||item.kind==='informationKiosk'){
  const board=document.createElement('div');board.className='platform-info-records';
  drawPlatformNotices(board,platformNotices(state.rail,state.minute),state.minute,lang);panel.append(board);
 }
 const fid=item.parent??item.id;const sh=state.commerce.shops[fid];const metrics=document.createElement('p');metrics.className='rail-note';if(sh){metrics.textContent=`${isOpen(sh,state.minute)?tr('Jam buka','Open hours'):tr('Di luar jam buka','Outside opening hours')} · ${tr('Penjualan','Sales')} ${sh.sales} · ${tr('Pendapatan','Revenue')} ${sh.revenue} · ${tr('Stok','Stock')} ${Object.values(sh.stock).reduce((n,v)=>n+v,0)}/${sh.capacity}`;}else if(item.kind==='ticketGate'){metrics.textContent=tr('Memeriksa tiket di pintu peron. Penumpang yang turun dapat langsung keluar.','Checks tickets at the platform entrance. Arriving passengers can exit directly.');}else if(isLocker(item.kind)){metrics.textContent=tr(`Terpakai ${serviceOccupancy(state.passengers.people,item.id)}/${serviceSpecs[item.kind].capacity} · Tarif simpan ${serviceFee(state,item.id,item.kind)}`,`In use ${serviceOccupancy(state.passengers.people,item.id)}/${serviceSpecs[item.kind].capacity} · Storage fee ${serviceFee(state,item.id,item.kind)}`);}else if(item.kind==='ticket'||item.kind==='ticketMachine'){
  const walk=studyWalk(state,item);
  const journey=document.createElement('p');
  journey.className='walk-study';
  journey.textContent=walk?tr('Masuk → loket → J','Entrance → tickets → T')+walk.track+' · '+walk.approach.length+' + '+walk.onward.length+
   tr(' menit jalan kaki, di luar antrean',' walking minutes, excluding queue'):tr('Periksa akses ke peron','Check access to the platform');
  panel.append(journey);
  const refreshQueue=()=>{
   const count=state.passengers.people.filter(p=>p.counter===fid&&p.phase==='ticket').length;
   const rate=item.kind==='ticketMachine'?machineTicketRate:presentWorker(state,'ticket',state.minute,fid)?
    productivity(state,'ticket',state.minute,fid)*(state.progress.research.includes('ticket')?1.25:1):0;
   const minutes=Math.ceil(3/(rate*ticketBoost(state,state.minute,count,item.kind==='ticketMachine')));
   const label=rate>0?tr(`±${minutes} menit per tiket`,`~${minutes} min per ticket`):tr('Menunggu petugas','Waiting for clerk');
   metrics.textContent=tr(`${count} mengantre`,`${count} queued`)+' · '+label;
  };
  refreshQueue();
  const timer=this.time.addEvent({delay:500,loop:true,callback:()=>panel.isConnected?refreshQueue():timer.remove()});
  action('Lihat keberangkatan','View departures','schedule',()=>openOperations());
 }else if(item.kind==='staffRest'){metrics.textContent=tr('Dua tempat istirahat per modul.','Two rest places per module.');}if(metrics.textContent)panel.append(metrics);const roles=facilityRoles(state,fid);if(roles.length){const info=document.createElement('div');info.className='workforce-unit';const heading=document.createElement('strong');heading.textContent=tr('Staff ditugaskan','Assigned staff');info.append(heading);for(const r of roles){const es=state.staff.employees.filter(e=>e.role===r&&(e.facility===fid||effectiveFacility(e)===fid));const row=document.createElement('small');row.textContent=`${roleLabel(r,lang)} · ${es.filter(e=>onShift(e,state.minute)&&!e.resting&&e.ready).length}/${jobSlots(state,fid,r)} ${tr('siap','ready')}`;info.append(row);for(const e of es){const b=document.createElement('button');b.textContent=staffName(e)+' · '+(e.resting?tr('Istirahat','Resting'):e.ready?tr('Bekerja','Working'):tr('Siaga / di luar shift','Available / off shift'));b.onclick=()=>this.openWorkforce(fid,e.id);info.append(b);}}const assign=document.createElement('button');assign.textContent=tr('Kelola staff unit','Manage unit staff');assign.onclick=()=>this.openWorkforce(fid);info.append(assign);panel.append(info);}panel.append(tasks);collapsible(panel,tr);app.append(panel);}
 openWorkforce(facility?:number,employee?:number,page:'list'|'recruit'|'assign'|'shifts'='list',back?:()=>void,train?:number){if(!closeWorkspaces())return;const panel=document.createElement('section');panel.className='rail-panel management-skin';const head=document.createElement('div');head.className='rail-head';const h=document.createElement('h2');h.textContent=tr('Kepegawaian','Workforce');head.append(h,iconButton(tr('Tutup','Close'),'close',()=>panel.remove()));const body=document.createElement('div');panel.append(head,body);workforceView(state,lang,body,changed,{facility,employee,page,back,train,focus:e=>{panel.remove();this.cameras.main.centerOn((e.pos.x+.5)*TILE,(e.pos.y+.5)*TILE);},manage:facility===warehouseFacility?()=>openCommerce(undefined,'stock'):facility&&state.items.some(i=>i.id===facility)?()=>this.inspectItem(facility):undefined});mountWorkspace(panel,'station','staff:0');}

 private constructionFeedback(point:{x:number,y:number},ok:boolean,cost:number){
  const label=ok?(cost>0?'−'+cost.toLocaleString(lang==='id'?'id-ID':'en-US'):'✓'):'×';
  const marker=this.add.text(point.x*TILE,point.y*TILE-12,label,{
   fontFamily:'system-ui',fontSize:'13px',fontStyle:'bold',padding:{x:5,y:2},
   backgroundColor:ok?'#13584a':'#922e34',color:ok?'#fff2a6':'#ffffff',
  }).setResolution(2).setDepth(9100).setOrigin(.5,1);
  if(!preferences.motion||reducedMotion.matches){
   this.time.delayedCall(700,()=>marker.destroy());
   return;
  }
  if(ok&&this.refinedHall){
   for(let n=0;n<8;n++){
    const angle=n*Math.PI/4;
    const spark=this.add.rectangle(point.x*TILE,point.y*TILE,3,3,n%2?0xffefb8:0xffbc49).setDepth(9099);
    this.tweens.add({targets:spark,x:spark.x+Math.cos(angle)*22,y:spark.y+Math.sin(angle)*16-6,
     alpha:0,duration:480,ease:'Cubic.easeOut',onComplete:()=>spark.destroy()});
   }
  }
  this.tweens.add({
   targets:marker,y:marker.y-18,duration:850,ease:'Cubic.easeOut',
   alpha:{from:1,to:0,delay:500,duration:350},
   onComplete:()=>marker.destroy(),
  });
 }
 private tap(p:Phaser.Input.Pointer){app.querySelector('.map-actions')?.remove();if(leaving)return;if(this.scenic?.active()){this.scenic.exit();return;}const point=this.point(p),{x,y}=this.tile(p);const item=[...state.items].reverse().sort((a,b)=>Number(isFloor(a.kind))-Number(isFloor(b.kind))).find(i=>{const a=catalog[i.kind];return point.x>=i.x&&point.y>=i.y&&point.x<i.x+a.w&&point.y<i.y+a.h;});if(tool==='select'){
  if(!item&&state.progress.level>=2&&state.progress.book?.city&&preferences.graphics==='refined'){
   const plot=neighbourhood(state.progress.level,state.progress.land).find(h=>
    Math.abs(point.x-h.x)<h.size*.45&&point.y<=h.y&&point.y>Math.max(8,h.y-h.size));
   if(plot&&closeWorkspaces()){
    cancelTimeGoal();
    journal.open('story',plotDistrict(plot.x));
    return;
   }
  }
  if(state.rail.traffic?.active.some(t=>this.trainSprites.get(t.id)?.some(img=>img.getBounds().contains(point.x*TILE,point.y*TILE)))){
   void openDestination('rail:traffic','rail');return;
  }
  if((Math.abs(x-crossingX)<3&&y>=22&&y<38)||(y>=20&&y<=23&&(Math.abs(x-77)<2||Math.abs(x-8)<2))){
   void openDestination('rail:traffic','rail');return;
  }
  if(x>=84){const parked=[...this.depotSprites.entries()].find(([,img])=>Math.abs(point.x*TILE-img.x)<=img.displayWidth/2&&point.y*TILE<=img.y&&point.y*TILE>=img.y-img.displayHeight);const f=parked&&state.rail.fleet.find(f=>f.unitIds?.includes(parked[0]));
   void openDestination(y<10?'rail:assemble':f?`rail:fleet-${f.id}`:'rail:inventory','rail').then(()=>{
    if(y<10||!parked||!f||f.unitIds?.[0]===parked[0]||state.rail.depot?.job)return;
    const panel=app.querySelector<HTMLDetailsElement>('.rail-panel .coupler');
    if(!panel)return;
    panel.dataset.unit=String(parked[0]);
    panel.open=true;
    panel.scrollIntoView({block:'start'});
   });
   return;
  }
  if(this.exterior&&this.buildingRoofAlpha>.005){this.exterior=false;status(tr('Tampilan interior. Ketuk fasilitas untuk mengelola.','Interior view. Tap a facility to manage.'));return;}const who=state.passengers.people.find(q=>q.pos.x===x&&(q.pos.y===y||q.pos.y===y+1));if([...this.shopSigns.values()].some(o=>o.bubble.visible&&Math.abs(point.x*TILE-o.bubble.x)<9&&Math.abs(point.y*TILE-o.bubble.y)<9)){void openDestination(Object.keys(purchaseNeeds(state.commerce,state.regional.cargoOrders)).length?'commerce:needs':'commerce:stock','business');return;}if(customWarehouse(state.progress)?[warehousePoint(state.progress),...warehouseCells(state.progress,state.commerce.capacity)].some(q=>q.x===x&&q.y===y):point.x>=61&&point.x<65&&point.y>=8&&point.y<10){openCommerce(undefined,'stock');return;}const employee=state.staff.employees.find(e=>(e.drivingUntil??0)<=state.minute&&e.pos.x===x&&(e.pos.y===y||e.pos.y===y+1));if(item&&!isFloor(item.kind)){this.inspectItem(item.id);return;}const popup=(title:string,detail:string,choices:MapChoice[],follow?:()=>void)=>{
  if(!closeWorkspaces())return;
  if(follow&&this.refinedHall&&preferences.motion&&!reducedMotion.matches)choices.push([tr('Ikuti','Follow'),follow]);
  const rect=this.game.canvas.getBoundingClientRect();
  mapActions(app,rect.left+p.x*rect.width/this.scale.width,rect.top+p.y*rect.height/this.scale.height,title,detail,choices,tr('Tutup','Close'));
 };
 if(employee&&employee.activity!=='off'){
  const chat=employee.exchange;
  const context=!chat?'':chat.kind==='train'?tr(' · Belajar',' · Training'):chat.kind==='break'?tr(' · Mengobrol',' · Chatting'):tr(' · Membantu #',' · Helping #')+chat.partner;
  popup(staffName(employee),roleLabel(employee.role,lang)+context+' · '+Math.round(employee.energy)+'%',
   [[tr('Tugaskan','Assign'),()=>this.openWorkforce(undefined,employee.id)],[tr('Sif','Shifts'),()=>this.openWorkforce(undefined,undefined,'shifts')]],
   ()=>this.followActor(true,employee.id));return;
 }
 if(who){
  const job=routine(who,state.minute);
  popup(tr('Penumpang','Passenger')+' #'+who.id+' → '+who.destination,(job?tr(job[0],job[1])+' · ':'')+'♥ '+Math.round(who.satisfaction)+'%',
   [[tr('Perjalanan','Journey'),()=>openPassengers(who.id)]],()=>this.followActor(false,who.id));return;
 }if(item&&!isFloor(item.kind)){this.inspectItem(item.id);return;}const train=visibleTrips(state.rail).find(t=>t.phase!=='waiting'&&this.trainSprites.get(t.id)?.some(img=>Math.abs(point.x*TILE-img.x)<=img.displayWidth/2&&point.y*TILE<=img.y&&point.y*TILE>=img.y-img.displayHeight));if(train){
  const cue=platformCue(train,state.minute,state.name);
  const extra:MapChoice[]=[];
  if(!train.held&&!train.through&&train.phase==='stopped'&&!train.service.pass&&passengerService(train.service))
   extra.push([tr('Tunda 3 min','Hold 3 min'),()=>{
    if(holdConnection(state.rail,train.id)){changed();status(tr('Ditunda 3 menit · perjalanan bisa terlambat','Held 3 minutes · possible delay'));}
   }]);
  popup(train.service.name,tr('Jalur ','Track ')+train.lane+' · '+(cue?tr(cue[0],cue[1]):train.service.to),
   [[tr('Operasi','Operations'),()=>train.through?openStationTask('rail:traffic'):openOperations(undefined,undefined,train.id)],...extra],
   ()=>this.followTrain(train.id));return;
 }const lane=state.rail.lanes.find(l=>l.platform&&y===l.row-2&&x>=platformStart(l)&&x<platformStart(l)+l.platform);if(lane){
  popup(tr('Peron ','Platform ')+lane.id+' '+(state.studio?.lanes[lane.id]??''),tr('Panjang ','Length ')+lane.platform+tr(' petak',' tiles'),
   [[tr('Kelola','Manage'),()=>openStationTask('rail:platform-'+lane.id)],[tr('Bel','Bells'),()=>openStationTask('bells:'+lane.id)],
   [tr('Petugas','Staff'),()=>this.openWorkforce(platformFacility(lane.id),undefined,'assign')]]);return;
 }if(item){this.inspectItem(item.id);return;}this.routeChoice=undefined;closeWorkspaces();return;}
 if(tool==='duplicate'){if(item&&item.kind!=='shopModule')choose(item.kind);return;}
 const before=structuredClone(state);let ok=false;
 if(tool==='remove'){if(!item||!confirm(tr('Hancurkan fasilitas ini tanpa pengembalian uang?','Demolish this facility without refund?')))return;ok=remove(state,item.id);if(ok){constructionUndo=undefined;this.redraw();changed();return;}}
 else if(tool==='rotate'){if(item)ok=rotate(state,item.id);}
 else if(tool==='extend'){if(item)ok=extendShop(state,item.parent??item.id);}
 else if(tool==='move'){if(!selected){if(item){selected=item.id;status(tr('Pilih lokasi tujuan.','Select destination.'));}return;}const k=state.items.find(i=>i.id===selected)?.kind;const pos=this.tile(p,k);
 if(p.wasTouch&&(k==='ticket'||k==='ticketMachine')){
  const key=[selected,pos.x,pos.y].join('/');
  if(pendingWalk!==key){pendingWalk=key;this.drawPreview(p);status(tr('Ketuk lagi untuk memindahkan. Merah berarti padat.','Tap again to move. Red means crowded.'));return;}
  pendingWalk='';
 }
 ok=move(state,selected,pos.x,pos.y);if(ok)selected=0;}
 else {const k=tool as Kind;const pos=this.tile(p,k);if(isFloor(k)&&areaMode){if(!areaStart){areaStart=pos;status(tr('Ketuk sudut akhir area lantai.','Tap final floor area corner.'));return;}ok=buildArea(state,k,areaStart.x,areaStart.y,pos.x,pos.y);if(ok)areaStart=undefined;}else ok=build(state,k,pos.x,pos.y);}
 this.constructionFeedback(point,ok,before.money-state.money);
 if(!ok){status(tr('Lokasi atau tindakan tidak valid; periksa akses, dana, modul dan stok.','Invalid action; check access, funds, modules and stock.'));return;}this.redraw();rememberConstruction(before);status(tr('Konstruksi berhasil. Undo tersedia sebelum perubahan lain.','Construction complete. Undo available until another change.'));}
 private lastHud=0;
 private schedulePaused=false;
 update(_time:number,delta:number){if(document.hidden||leaving)return;if(app.querySelector('.architecture-editor')&&speed!==0){speed=0;refreshSpeed();}const paused=scheduleEditing()||journal.dialog.open;if(paused!==this.schedulePaused){this.schedulePaused=paused;refreshSpeed();}const runningSpeed=paused?0:speed;if(runningSpeed>0)this.motionSpeed=runningSpeed;this.buildGrid.setVisible(tool!=='select');if(tool==='select'){this.walkHint?.setVisible(false);this.preview.clear();this.footprint?.setVisible(false);}this.ensureMotion();
  let grant=0;
  advance(state,Math.min(delta,100)/1000,runningSpeed,(s,paths)=>this.captureMotion(s,paths),e=>this.captureBoarding(e),event=>{
   if(event.kind==='grant')grant+=event.amount;
   else this.showIncome(event);
  });
  if(timeGoal){
   if(speed!==eventSpeed)cancelTimeGoal(speed);
   else if(tool!=='select'||app.querySelector('.rail-panel,dialog[open],#build-tray.open'))cancelTimeGoal();
  }
  this.updateCamera(delta);
  if(grant){this.showIncome({kind:'grant',amount:grant});void persist(true);}
  this.income.draw(state,this.cameras.main,preferences.motion);
  this.ensureMotion();cashCheckpoint=state.money;this.updateTheme();this.drawLand();
  this.clocks.update(state.minute,this.refinedHall&&!this.customWalls,this.gableKey,this.buildingRoofAlpha);
  this.drawRail();this.drawTrains();this.followMotion(delta);this.drawDepot();if(railUI?.panel.isConnected&&performance.now()-railRefresh>800){railRefresh=performance.now();railUI.refresh();}this.drawPeople();this.drawPassengerOverlay();this.drawBoarding();this.drawTicketGate();this.drawCommerce();this.drawStaff();this.drawStreet(delta,runningSpeed);this.drawServiceDetails();this.visuals.update(state,delta,runningSpeed,this.people,this.staffSprites,this.trainSprites,this.roofs,this.standingLamps,this.openShops,{opacity:this.buildingRoofAlpha,gable:!!this.gableKey,cars:this.trafficSprites,walkers:this.streetPeople});
  this.hallProps.clear();
  if(this.refinedHall&&tool==='select')drawTruck(this.hallProps,state,preferences.motion&&!reducedMotion.matches);
  const coupling=state.rail.depot?.job?.coupling;
  if(this.refinedHall&&coupling){
   const car=this.depotSprites.get(coupling.unit);
   if(car){
    const x=car.x,y=car.y-car.displayHeight-8;
    this.hallProps.fillStyle(0x302335).fillRoundedRect(x-12,y-7,24,14,4);
    for(const d of [-1,1]){
     this.hallProps.fillStyle(0xffc65e).fillRect(x+d*5-3,y-4,6,8);
     this.hallProps.fillStyle(0xfff6cb).fillRect(x-2,y-1,4,2);
    }
   }
  }
  if(preferences.weather&&this.refinedHall)streetWeather(this.hallProps,state,this.roadClock,this.streetPeople,this.trafficSprites);
  if(this.refinedHall&&!this.exterior&&tool==='select')riderDetails(this.hallProps,state,this.people,preferences.motion&&!reducedMotion.matches?this.streetTime:0);
  if(this.refinedHall&&!this.exterior&&tool==='select')counterLife(this.hallProps,state,preferences.motion&&!reducedMotion.matches?this.streetTime:0);
  if(this.refinedHall&&!this.exterior&&tool==='select')hallLife(this.hallProps,state,this.staffSprites,this.streetTime,preferences.motion&&!reducedMotion.matches);
  const showChatter=!this.scenic?.active()&&runningSpeed>0&&preferences.motion&&tool==='select'&&!this.exterior&&this.passengerOverlay==='normal';
  journal.placeMarker(this.cameras.main,tool==='select'&&!this.exterior&&this.passengerOverlay==='normal',this.people,this.staffSprites);
  this.chatter(state,this.cameras.main,this.streetTime,showChatter,this.people,this.staffSprites);
  if(preferences.motion&&!reducedMotion.matches)signalStaff(this.staffSignals,state,this.staffSprites);
  else this.staffSignals.clear();
  this.worldAudio.update(state,runningSpeed,(41*TILE-this.cameras.main.midPoint.x)/this.cameras.main.width);if(progressUI?.panel.isConnected&&!progressUI.panel.contains(document.activeElement)&&performance.now()-progressRefresh>1500){progressRefresh=performance.now();progressUI.refresh();}if(managementUI?.panel.isConnected&&performance.now()-managementRefresh>1000){managementRefresh=performance.now();managementUI.refresh();}if(commerceUI?.panel.isConnected&&performance.now()-commerceRefresh>1000){commerceRefresh=performance.now();commerceUI.refresh();}if(passengerUI?.panel.isConnected&&!passengerUI.panel.contains(document.activeElement)&&performance.now()-passRefresh>1000){passRefresh=performance.now();passengerUI.refresh();}if(_time-this.lastHud>200){this.lastHud=_time;
  if(openingFastForward){
   const mission=openingMission(state);
   if(mission?.step!=='run'||mission.phase!=='upcoming'){
    openingFastForward=false;
    speed=1;
    refreshSpeed();
   }
  }
  this.throughNotice(state,tool==='select'&&!this.scenic?.active()&&!app.querySelector('.rail-panel,dialog[open]'));
  hud();missionHud.update(state,runningSpeed,journal.update());operations.update(state);
  app.querySelector('.operations-panel,.network-panel')?.dispatchEvent(new Event('station-refresh'));
  updateStationDialogue();}if(performance.now()-lastSave>30000){lastSave=performance.now();void persist(true);}}
}
let passRefresh=0;
let contractList:ContractListPosition={view:'catalog',filter:'all',scroll:0};
let architectureWorkspace:ReturnType<typeof architectureEditor>|undefined;

function closeWorkspaces(){
 app.querySelector('.map-actions')?.remove();
 if(architectureWorkspace?.panel.isConnected&&!architectureWorkspace.canClose())return false;
 architectureWorkspace=undefined;
 (game?.scene.getScene('station') as Station|undefined)?.setPassengerOverlay('normal');
 app.querySelectorAll('.rail-panel').forEach(p=>p.remove());
 document.querySelector('#build-tray')?.classList.remove('open');
 return true;
}
function mountWorkspace(panel:HTMLElement,hub:Hub,route:string){
 panel.dataset.hub=hub;
 panel.dataset.workspaceRoute=route;
 const head=panel.querySelector('.rail-head');
 if(head){
  const close=head.querySelector<HTMLButtonElement>('button:last-child');
  close?.setAttribute('aria-label',tr('Tutup','Close'));
  const sections=workspaceSections[hub];
  if(sections){
   const nav=document.createElement('nav');
   nav.className='workspace-sections';
   nav.setAttribute('aria-label',hubs[hub].name[lang==='id'?0:1]);
   let current=route.startsWith('staff:2')?'services':route.split(':')[0];
   if(hub==='office'&&current==='region')current=route==='region:0'?'cities':'contracts';
   if(hub==='business')current=route.startsWith('commerce:finance')?'finance':route==='commerce:shops'?'shops':'supplies';
   for(const section of sections){
    const b=document.createElement('button');
    b.type='button';
    b.dataset.section=section.key;
    b.textContent=tr(...section.label);
    if(section.key===current)b.setAttribute('aria-current','page');
    b.onclick=()=>{if(section.key!==current)void openDestination(section.route,hub);};
    nav.append(b);
   }
   head.after(nav);
  }
 }
 collapsible(panel,tr);
 app.append(panel);
}

function openHub(hub:Hub){
 const existing=app.querySelector<HTMLElement>('.rail-panel');
 const toggle=existing?.dataset.hub===hub&&(hub==='menu'||existing.dataset.workspaceRoute!==undefined);
 if(!closeWorkspaces())return;
 if(tool!=='select')choose('select');
 if(hub==='office'){openStationTask('book:story');return;}
 if(toggle)return;
 if(hub!=='menu'){
  void openDestination(workspaceLanding[hub],hub);
  return;
 }
 const panel=document.createElement('section');
 panel.className='rail-panel task-hub';
 panel.dataset.hub=hub;
 const head=document.createElement('div');
 head.className='rail-head';
 const title=document.createElement('h2');
 title.textContent=tr('Menu permainan','Game menu');
 head.append(title,iconButton(tr('Tutup','Close'),'close',()=>panel.remove()));
 const tasks=document.createElement('div');
 tasks.className='task-list';
 tasks.append(iconButton(tr('Suara warga','Passenger voices'),'journal',()=>openStationTask('voices')));
 tasks.append(iconButton(tr('Jaringan antarkota','Rail network'),'map',()=>openStationTask('network')));
 tasks.append(iconButton(tr('Bel peron','Platform bells'),'bell',()=>openStationTask('bells:1')));
 tasks.append(iconButton(tr('Identitas & album','Identity & album'),'upgrade',()=>openStationTask('studio')));
 for(const task of hubs.menu.tasks){
  tasks.append(iconButton(tr(task.idName,task.enName),task.icon,()=>void openDestination(task.id,hub)));
 }
 panel.append(head,tasks);
 app.append(panel);
}
async function openDestination(route:string,hub:Hub){
 cancelTimeGoal();
 if(route==='save'){await persist();return;}
 if(route==='settings'||route==='tutorial'){showExperience(route);return;}
 if(route==='exit'){
  if(leaving||!confirm(tr('Simpan dan kembali ke judul?','Save and return to title?')))return;
  if(architectureWorkspace?.panel.isConnected&&!architectureWorkspace.canClose())return;
  leaving=true;
  const previousSpeed=speed;
  speed=0;
  refreshSpeed();
  const unlock=lockControls(Array.from(app.querySelectorAll<HTMLButtonElement|HTMLInputElement|HTMLSelectElement|HTMLTextAreaElement>('button,input,select,textarea')));
  try{
   if(!await persist()){
    alert(tr('Save lokal gagal. Permainan tetap terbuka agar progres tidak hilang.','Local save failed. The game remains open to protect your progress.'));speed=previousSpeed;refreshSpeed();return;
   }
   game?.destroy(true);game=undefined;menu();
  }finally{unlock();leaving=false;}
  return;
 }
 if(!closeWorkspaces())return;
 if(route.startsWith('rail:contract:'))route=route.replace('rail:','region:');
 if(route==='region:2')route='commerce:cargo';
 if(route==='progress:4')route='commerce:finance:bank';
 const [kind,...parts]=route.split(':');
 const tab=parts.join(':');
 const scene=game?.scene.getScene('station') as Station|undefined;
 let panel:HTMLElement|undefined;
 if(route==='region:1'||route.startsWith('region:1:')||route.startsWith('region:contract:')||route.startsWith('region:offer:')){
  hub='office';
  const opening=route===openingCatalogRoute||parts.includes('opening');
  if(opening){openingFastForward=false;speed=0;refreshSpeed();}
  if(tab==='1:commuter')refreshOffers(state);
  const commuter=tab==='1:commuter'?state.regional.offers.find(o=>o.operatorId==='local_network'):undefined;
  panel=contractPanel(state,lang,changed,()=>panel?.remove(),openStationTask,contractList,{
   opening,id:parts[0]==='contract'?Number(parts[1]):undefined,
   offer:parts[0]==='offer'?Number(parts[1]):commuter?.id,
   daily:tab==='1:daily'||tab==='1:commuter',active:tab==='1:active',
   window:parts[2]==='renewal'?undefined:parts[2],renewal:parts[2]==='renewal',
  });
 }else if(kind==='rail'){
  railUI=railwayPanel(state,lang,changed,tab,openStationTask,{
   follow:preferences.graphics==='refined'&&preferences.motion&&!reducedMotion.matches?id=>scene?.followTrain(id):undefined,
   focusDepot:()=>scene?.focusDepot(),
   focusCrossing:station=>scene?.focusCrossing(station),
   route:(id,direction,mode)=>scene?.showRailRoute(id,direction,mode),
   staff:id=>scene?.openWorkforce(id,undefined,'assign',()=>openStationTask(id===warehouseFacility?'commerce:stock':`rail:platform-${-100-id}`)),
   crew:id=>scene?.openWorkforce(undefined,undefined,'list',()=>openStationTask(`rail:fleet-${id}`),id),
  });
  panel=railUI.panel;
 }else if(kind==='staff'&&parts[0]!=='2'&&scene){
  scene.openWorkforce(undefined,undefined,tab==='1'?'recruit':'list');
  return;
 }else if(kind==='staff'||kind==='region'){
  managementUI=managementPanel(state,lang,kind,changed,()=>managementUI?.panel.remove(),Number(parts[0]),openStationTask,parts[1]?Number(parts[1]):undefined);
  panel=managementUI.panel;
 }else if(kind==='commerce'){
  hub='business';
  commerceUI=commercialPanel(state,lang,changed,()=>commerceUI?.panel.remove(),undefined,tab,
   id=>openBusinessStaff(id),openStationTask);
  panel=commerceUI.panel;
 }else if(kind==='progress'){
  progressUI=progressionPanel(state,lang,changed,()=>progressUI?.panel.remove(),Number(tab),openStationTask);
  panel=progressUI.panel;
 }else if(kind==='passenger'){
  openPassengers();
  return;
 }
 if(panel)mountWorkspace(panel,hub,route);
}
function openArchitecture(){
 if(!closeWorkspaces())return;
 choose('select');
 speed=0;
 refreshSpeed();
 const scene=game?.scene.getScene('station') as Station|undefined;
 const editor=architectureEditor(state,lang,before=>{
  scene?.refreshArchitecture();rememberConstruction(before);status(tr('Denah diterapkan.','Layout applied.'));
 },()=>{editor.panel.remove();architectureWorkspace=undefined;});
 architectureWorkspace=editor;
 app.append(editor.panel);
}
function openBusinessStaff(id?:number){
 const scene=game?.scene.getScene('station') as Station|undefined;
 scene?.openWorkforce(id??warehouseFacility,undefined,'assign',()=>openCommerce(id,id===undefined?'stock':'shops'));
}
function openCommerce(id?:number,tab='shops'){
 if(!closeWorkspaces())return;
 commerceUI=commercialPanel(state,lang,changed,()=>commerceUI?.panel.remove(),id,tab,openBusinessStaff,openStationTask);
 mountWorkspace(commerceUI.panel,'business',`commerce:${tab}`);
}
function openPassengers(id?:number){if(!closeWorkspaces())return;passengerUI=passengerPanel(state,lang,()=>passengerUI?.panel.remove(),p=>{const sc=game?.scene.getScene('station') as Station|undefined;sc?.focusPassenger(p);passengerUI?.panel.remove();},mode=>{const sc=game?.scene.getScene('station') as Station|undefined;sc?.setPassengerOverlay(mode);},playStationDialogue,id=>openStationTask(`queue:${id}`),openStationTask);mountWorkspace(passengerUI.panel,'station','passenger:0');if(id!==undefined)passengerUI.select(id);}
function refreshSpeed(){const locked=scheduleEditing()||!!journal?.dialog.open;document.querySelectorAll<HTMLButtonElement>('[data-speed]').forEach(b=>{b.disabled=locked;const active=Number(b.dataset.speed)===(locked?0:speed);b.classList.toggle('active',active);b.setAttribute('aria-pressed',String(active));});}
function start(s:State,newGame=false){state=s;contractList={view:'catalog',filter:'all',scroll:0};architectureWorkspace=undefined;needsOpeningBriefing=newGame;openingFastForward=false;syncCampaignProgress(state);stationDialogues=stationDialogueQueue(s);campaignHud=campaignStatus(state);campaignHudAt=performance.now();campaignHudStage=campaignHud.completedStages;activateDepot(state.rail);lastCloud=performance.now();constructionUndo=undefined;areaMode=false;areaStart=undefined;snapHalf=true;cashCheckpoint=s.money;progressUI=undefined;managementUI=undefined;railUI=undefined;passengerUI=undefined;commerceUI=undefined;speed=1;tool='select';selected=0;app.replaceChildren();app.className='playing';delete app.dataset.workspace;const h=document.createElement('header');h.innerHTML='<div class="hud-topline"><div class="station-identity"><img class="brand-icon" src="'+uiBase+'icon_train.png" alt=""><div><strong>RAIL U</strong><span id="station-name"></span></div></div><div class="hud-actions"></div></div><div class="hud-bottomline"><div class="hud-metrics"><span class="hud-stat hud-money"><img src="'+uiBase+'icon_money.png" alt=""><b id="money"></b></span><span class="hud-stat hud-reputation"><b id="rep"></b></span><span class="hud-stat hud-clock"><img id="weather-icon" alt=""><b id="time"></b></span></div><div class="time-controls"></div></div>';h.querySelectorAll<HTMLImageElement>('img[src]').forEach(markIcon);h.querySelector('#station-name')!.textContent=state.name;const timeControls=h.querySelector<HTMLElement>('.time-controls')!;timeControls.setAttribute('role','group');timeControls.setAttribute('aria-label',tr('Kecepatan waktu permainan','Game speed controls'));const hudActions=h.querySelector<HTMLElement>('.hud-actions')!;for(const n of [0,1,2,3,5]){const b=document.createElement('button');b.type='button';b.dataset.speed=String(n);b.textContent=n===0?'':`${n}×`;b.onclick=()=>{openingFastForward=false;if(n>0&&tool!=='select')choose('select');speed=n;refreshSpeed();};b.setAttribute('aria-label',n===0?tr('Jeda','Pause'):n+'×');timeControls.append(b);}const campaignButton=iconButton(tr('Kampanye','Campaign'),'star',()=>openStationTask('book:story'));campaignButton.id='campaign-hud';campaignButton.classList.add('hud-action','campaign-hud');campaignButton.dataset.hub='office';const campaignBadge=document.createElement('small');campaignBadge.id='campaign-count';campaignButton.append(campaignBadge);hudActions.append(campaignButton);const bell=iconButton(tr('Informasi','Information'),'bell',()=>showExperience('alerts'));bell.classList.add('hud-action');const badge=document.createElement('small');badge.id='alert-count';bell.append(badge);hudActions.append(bell);const w=document.createElement('div');w.id='world';w.setAttribute('aria-label',tr('Peta stasiun yang dapat digeser dan diperbesar','Station map; drag to pan and pinch or scroll to zoom'));const msg=document.createElement('div');msg.id='status';msg.setAttribute('role','status');const f=document.createElement('footer');f.setAttribute('aria-label',tr('Navigasi utama','Main navigation'));const tray=document.createElement('section');tray.id='build-tray';tray.dataset.hub='build';tray.setAttribute('aria-label',tr('Katalog konstruksi','Construction catalog'));const trayHeader=document.createElement('div');trayHeader.className='tray-header';const trayTitle=document.createElement('strong');trayTitle.textContent=tr('Konstruksi','Construction');trayHeader.append(trayTitle,iconButton(tr('Tutup','Close'),'close',()=>{tray.classList.remove('open');choose('select');}));tray.append(trayHeader,iconButton(tr('Editor denah & ruangan','Layout & room planner'),'map',openArchitecture));const tools=document.createElement('div');tools.className='build-tools';for(const [t,label,icon] of [['select',tr('Pilih','Select'),'eye'],['move',tr('Pindah','Move'),'wrench'],['remove',tr('Hancurkan','Demolish'),'demolish'],['duplicate',tr('Gandakan','Duplicate'),'build'],['rotate',tr('Putar','Rotate'),'wrench'],['extend',tr('Perpanjang toko','Extend shop'),'shop']] as const){const b=iconButton(label,icon,()=>{choose(t);tray.classList.remove('open');});b.dataset.tool=t;tools.append(b);}tools.append(iconButton(tr('Undo','Undo'),'wrench',()=>{const scene=game?.scene.getScene('station') as Station|undefined;scene?.undoLast();}));const editTools=document.createElement('details');editTools.className='construction-edit';const editSummary=document.createElement('summary');editSummary.textContent=tr('Alat penyuntingan','Editing tools');editTools.append(editSummary,tools);tray.append(editTools);const search=document.createElement('input');search.type='search';search.className='catalog-search';search.placeholder=tr('Cari fasilitas…','Search facilities…');search.setAttribute('aria-label',search.placeholder);tray.append(search);
 const shortcuts=document.createElement('details');
 shortcuts.className='construction-edit';
 const pins=new Set<Kind>(),recent:Kind[]=[];
 try{
  const saved=JSON.parse(localStorage.getItem('rail-u-tools')??'{}');
  for(const k of saved.pins??[])if(Object.hasOwn(catalog,k))pins.add(k);
  for(const k of saved.recent??[])if(Object.hasOwn(catalog,k))recent.push(k);
 }catch{}
 function drawShortcuts(){
  const title=document.createElement('summary');
  title.textContent=tr('★ Favorit & terakhir dipilih','★ Favourites & recent');
  shortcuts.replaceChildren(title);
  if(!recent.length&&!pins.size)shortcuts.append(tr('Pilih fasilitas di katalog dahulu.','Pick a facility in the catalog first.'));
  for(const k of new Set([...pins,...recent])){
   const entry=document.createElement('div'),pin=document.createElement('button'),use=document.createElement('button');
   pin.textContent=pins.has(k)?'★':'☆';
   pin.setAttribute('aria-label',tr('Favorit ','Favourite ')+facilityName(k));
   pin.setAttribute('aria-pressed',String(pins.has(k)));
   pin.onclick=()=>{if(pins.has(k))pins.delete(k);else pins.add(k);saveShortcuts();};
   use.textContent=facilityName(k);
   use.onclick=()=>{choose(k);tray.classList.remove('open');};
   entry.append(pin,use);shortcuts.append(entry);
  }
 }
 function saveShortcuts(){
  try{localStorage.setItem('rail-u-tools',JSON.stringify({pins:[...pins],recent}));}catch{}
  drawShortcuts();
 }
 drawShortcuts();tray.append(shortcuts);
 let category='service';const filters=document.createElement('div');filters.className='build-filters';const list=document.createElement('div');list.className='build-list';const empty=document.createElement('p');empty.className='catalog-empty';empty.textContent=tr('Tidak ada aset yang cocok.','No matching assets.');empty.hidden=true;const filterList=()=>{let count=0;for(const el of Array.from(list.querySelectorAll<HTMLButtonElement>('button'))){el.hidden=!catalogMatches(el.dataset.name??'',el.dataset.category??'',search.value,category);if(!el.hidden)count++;}empty.hidden=count>0;};search.oninput=()=>{if(search.value.trim()){category='all';for(const [i,b] of Array.from(filters.children).entries()){b.classList.toggle('active',i===0);b.setAttribute('aria-pressed',String(i===0));}}filterList();};const group=(k:Kind)=>constructionGroup(k);for(const [g,label] of [['all',tr('Semua','All')],['architecture',tr('Arsitektur','Architecture')],['service',tr('Pelayanan','Services')],['furniture',tr('Furnitur','Furniture')],['decorations',tr('Dekorasi','Decorations')],['shops',tr('Pertokoan','Shops')]]){const b=document.createElement('button');b.textContent=label;b.classList.toggle('active',g===category);b.setAttribute('aria-pressed',String(g===category));b.onclick=()=>{for(const child of Array.from(filters.children)){child.classList.toggle('active',child===b);child.setAttribute('aria-pressed',String(child===b));}category=g;filterList();};filters.append(b);}tray.append(filters);for(const k of Object.keys(catalog) as Kind[]){if(k==='shopModule')continue;const b=document.createElement('button');b.dataset.tool=k;b.dataset.category=group(k);b.dataset.name=facilityName(k);const im=document.createElement('img');assetPreview(im,themeKey(k));im.alt='';const label=document.createElement('span');label.textContent=facilityName(k);const cost=document.createElement('small');cost.textContent='◉ '+catalog[k].cost+' · '+catalog[k].w+'×'+catalog[k].h;b.append(im,label,cost);b.onclick=()=>{
  if(recent.includes(k))recent.splice(recent.indexOf(k),1);
  recent.unshift(k);recent.splice(5);saveShortcuts();
  choose(k);tray.classList.remove('open');
 };list.append(b);}tray.append(list,empty);filterList();const buildButton=iconButton(tr('Bangun','Build'),'build',()=>{const open=tray.classList.contains('open');if(!closeWorkspaces())return;if(tool!=='select')choose('select');if(open)return;for(const b of Array.from(list.querySelectorAll<HTMLButtonElement>('button'))){const im=b.querySelector('img');if(im&&b.dataset.tool)assetPreview(im,themeKey(b.dataset.tool));}tray.classList.add('open');});buildButton.dataset.hub='build';f.append(buildButton);for(const [hub,icon] of [['rail','train'],['station','staff'],['business','shop'],['office','journal'],['menu','menu']] as const){const b=iconButton(hub==='office'?tr('Tugas','Tasks'):hub==='menu'?tr('Menu','Menu'):hubs[hub].name[lang==='id'?0:1],icon,()=>openHub(hub));b.dataset.hub=hub;if(hub==='menu'){b.classList.add('hud-action','game-menu-action');hudActions.append(b);}else f.append(b);}const cameraControls=document.createElement('div');cameraControls.id='camera-controls';const actions=document.createElement('div');actions.id='construction-actions';const area=iconButton(tr('Area lantai: mati','Floor area: off'),'build',()=>{areaMode=!areaMode;areaStart=undefined;area.querySelector('span')!.textContent=areaMode?tr('Area lantai: aktif','Floor area: on'):tr('Area lantai: mati','Floor area: off');area.classList.toggle('active',areaMode);status(areaMode?tr('Pilih material lantai lalu dua sudut.','Choose a floor material then two corners.'):tr('Mode satu petak.','Single tile mode.'));});const snap=iconButton(tr('Grid 8 px','8 px grid'),'map',()=>{snapHalf=!snapHalf;snap.querySelector('span')!.textContent=snapHalf?tr('Grid 8 px','8 px grid'):tr('Grid 16 px','16 px grid');});actions.append(area,snap,iconButton('Undo','wrench',()=>{const scene=game?.scene.getScene('station') as Station|undefined;scene?.undoLast();}),iconButton(tr('Selesai','Done'),'close',()=>choose('select')));journal=taskBook(state,lang,changed,openStationTask);
w.append(journal.marker);
missionHud=openingMissionHud(lang,openStationTask,()=>{
 if(tool!=='select')choose('select');
 openingFastForward=true;speed=5;refreshSpeed();
 const mission=openingMission(state);
 if(mission?.step==='run')(game?.scene.getScene('station') as Station|undefined)?.focusOpeningPlatform(mission.lane);
},lane=>(game?.scene.getScene('station') as Station|undefined)?.focusOpeningPlatform(lane));
missionHud.update(state,speed,journal.update());
operations=operationsHud(lang,(platform,key)=>openOperations(key,platform));
operations.update(state);
app.append(h,w,cameraControls,msg,f,tray,actions,missionHud.root,operations.root,journal.shortcuts,journal.dialog);const observer=new MutationObserver(()=>{const panels=Array.from(app.querySelectorAll<HTMLElement>('.rail-panel'));app.classList.toggle('panel-open',panels.length>0);const current=panels.at(-1)?.dataset.hub??(tray.classList.contains('open')||tool!=='select'?'build':'');app.dataset.workspace=current;for(const b of Array.from(app.querySelectorAll<HTMLButtonElement>('button[data-hub]'))){const active=b.dataset.hub===current;b.classList.toggle('active',active);b.setAttribute('aria-expanded',String(active));b.setAttribute('aria-pressed',String(active));}for(const p of panels){p.setAttribute('role','region');if(!p.hasAttribute('aria-label'))p.setAttribute('aria-label',p.querySelector('h2')?.textContent??'Management');}});observer.observe(app,{childList:true});observer.observe(tray,{attributes:true,attributeFilter:['class']});observer.observe(actions,{attributes:true,attributeFilter:['class']});const resizeHUD=new ResizeObserver(()=>{app.style.setProperty('--hud-height',h.getBoundingClientRect().height+'px');app.style.setProperty('--nav-height',(f.getBoundingClientRect().height+msg.getBoundingClientRect().height)+'px');});resizeHUD.observe(h);resizeHUD.observe(f);resizeHUD.observe(msg);hud();refreshSpeed();choose('select');lastSave=performance.now();
const loading=document.createElement('dialog');
loading.className='station-loading';
loading.setAttribute('aria-label',tr('Memuat stasiun','Loading station'));
loading.innerHTML=`<img alt="" src="${uiBase}icon_train.png">
 <label>${tr('Menyiapkan stasiun…','Preparing the station…')}<progress value="0" max="100"></progress></label>`;
loading.querySelectorAll<HTMLImageElement>('img').forEach(markIcon);
loading.oncancel=event=>event.preventDefault();
app.append(loading);
loading.showModal();
game=new Phaser.Game({type:Phaser.AUTO,parent:w,width:w.clientWidth,height:w.clientHeight,pixelArt:false,antialias:false,antialiasGL:false,roundPixels:false,backgroundColor:'#7f9d60',scale:{mode:Phaser.Scale.RESIZE},scene:Station});game.events.once('destroy',()=>{observer.disconnect();resizeHUD.disconnect();});}
function menu(){
 app.className='title-screen';
 delete app.dataset.workspace;
 app.innerHTML=titleScreen(tr,uiBase);
 app.querySelectorAll<HTMLImageElement>('#menu img').forEach(markIcon);
 void titleTrain(preferences.graphics);
 const language=app.querySelector<HTMLSelectElement>('#lang')!;
 language.value=lang;
 language.onchange=()=>{
  lang=language.value;
  localStorage.setItem('rail-u-language',lang);
  document.documentElement.lang=lang;
  menu();
 };
 const slots=app.querySelector<HTMLSelectElement>('#slot')!;
 const summary=app.querySelector<HTMLElement>('#slot-summary')!;
 const resume=app.querySelector<HTMLButtonElement>('#continue')!;
 const newGame=app.querySelector<HTMLDetailsElement>('.new-game')!;
 slots.value=String(slot);
 async function showSlot(){
  const selectedSlot=slot,account=owner;
  const current=()=>summary.isConnected&&slot===selectedSlot&&owner===account;
  summary.textContent=tr('Memeriksa save lokal…','Checking local save…');
  try{
   const data=await load(selectedSlot,account);
   if(!current())return;
   // A signed-in player can still resume a remote save in an empty local slot.
   const empty=!data&&!cloud;
   resume.hidden=empty;
   newGame.open=empty;
   if(data){
    summary.textContent=`${data.name} · Lv.${data.progress.level} · ${tr('Hari','Day')} ${clock(data).day}`;
   }else{
    summary.textContent=cloud
     ?tr('Slot lokal kosong (cloud mungkin tersedia).','Local slot empty (cloud may exist).')
     :tr('Slot kosong','Empty slot');
   }
  }catch{
   if(!current())return;
   resume.hidden=false;
   summary.textContent=tr('Save lokal tidak dapat dibaca.','Could not read local save.');
  }
 }
 slots.onchange=()=>{slot=Number(slots.value);void showSlot();};
 void showSlot();
 document.querySelector<HTMLButtonElement>('#settings-menu')!.onclick=()=>showExperience('settings');document.querySelector<HTMLButtonElement>('#help-menu')!.onclick=()=>showExperience('tutorial');const err=document.querySelector('#error')!;const account=document.querySelector('#account')!;let menuBusy=false;const button=(id:string,fn:()=>Promise<void>)=>{const b=document.querySelector<HTMLButtonElement>('#'+id)!;b.onclick=async()=>{if(cloudBusy||menuBusy)return;menuBusy=true;const unlock=lockControls(Array.from(app.querySelectorAll<HTMLButtonElement|HTMLInputElement|HTMLSelectElement|HTMLTextAreaElement>('button,input,select,textarea')));try{err.textContent='';await fn();}catch(e){err.textContent=e instanceof Error?e.message:tr('Operasi gagal.','Operation failed.');}finally{unlock();menuBusy=false;}};};
const chooseSlot=async(base?:number|null)=>{cloudRevision=undefined;if(!owner)return;try{const r=await remote(slot,owner);if(!r){cloudRevision=null;return;}if(base===r.revision){cloudRevision=base;return;}if(confirm(tr('Slot cloud sudah terisi. Gunakan tombol Pulihkan cloud untuk mengambilnya. Lanjut lokal tanpa menimpa cloud?','Cloud slot exists. Use Restore cloud to retrieve it. Continue locally without overwriting cloud?')))return;throw Error(tr('Dibatalkan.','Cancelled.'));}catch(e){if(e instanceof Error&&e.message===tr('Dibatalkan.','Cancelled.'))throw e;if(confirm(tr('Cloud tidak tersedia. Lanjut secara lokal?','Cloud unavailable. Continue locally?'))){cloudRevision=base;return;}throw e;}};
button('continue',async()=>{const local=await loadRecord(slot,owner),s=local?.state;if(!s){if(owner){const r=await remote(slot,owner);if(r){cloudRevision=r.revision;await save(slot,r.state,owner,r.revision);start(r.state);return;}}throw Error(tr('Slot kosong.','Empty slot.'));}await chooseSlot(local?.baseRevision);start(s);});
button('new',async()=>{if(await load(slot,owner)&&!confirm(tr('Timpa save lokal?','Overwrite local save?')))return;await chooseSlot();const s=freshGame(document.querySelector<HTMLInputElement>('#name')!.value.trim()||'Rail U');await save(slot,s,owner,cloudRevision);start(s,true);});
const accountCloud=cloud;
if(!accountCloud){account.className='local-save';account.textContent=tr('Tersimpan di browser ini','Saved in this browser');return;}
if(!owner){document.querySelector<HTMLButtonElement>('#continue')!.disabled=true;document.querySelector<HTMLButtonElement>('#new')!.disabled=true;account.innerHTML=`<label>Email<input id="email" type="email" autocomplete="email"></label><label>${tr('Sandi','Password')}<input id="password" type="password" autocomplete="current-password"></label><div class="actions"><button id="login">${tr('Masuk','Sign in')}</button><button id="signup">${tr('Daftar','Sign up')}</button></div>`;const auth=async(register:boolean)=>{const email=document.querySelector<HTMLInputElement>('#email')!.value.trim(),password=document.querySelector<HTMLInputElement>('#password')!.value;if(!email||password.length<6)throw Error(tr('Isi email dan sandi minimal 6 karakter.','Enter email and password of at least 6 characters.'));const result=register?await accountCloud.auth.signUp({email,password}):await accountCloud.auth.signInWithPassword({email,password});if(result.error)throw result.error;const u=await identity();if(u){owner=u.id;menu();}else err.textContent=tr('Periksa email konfirmasi, lalu masuk.','Check confirmation email, then sign in.');};button('login',()=>auth(false));button('signup',()=>auth(true));}else{account.innerHTML=`<p>${tr('Akun cloud aktif','Cloud account active')}</p><div class="actions"><button id="restore">${tr('Pulihkan cloud','Restore cloud')}</button><button id="replacecloud">${tr('Unggah lokal ke cloud','Upload local to cloud')}</button><button id="importlocal">${tr('Impor save lama','Import old save')}</button><button id="logout">${tr('Keluar akun','Sign out')}</button></div>`;button('restore',async()=>{const r=await remote(slot,owner);if(!r)throw Error(tr('Cloud kosong.','Cloud empty.'));if(!confirm(tr('Ganti save lokal dengan versi cloud?','Replace local save with cloud version?')))return;cloudRevision=r.revision;await save(slot,r.state,owner,r.revision);start(r.state);});button('replacecloud',async()=>{const s=await load(slot,owner);if(!s)throw Error(tr('Save lokal kosong.','Local save empty.'));const r=await remote(slot,owner);if(r&&!confirm(tr('Ganti versi cloud dengan save lokal?','Replace cloud version with local save?')))return;cloudRevision=await push(slot,owner,s,r?.revision??null);await save(slot,s,owner,cloudRevision);err.textContent=tr('Cloud diperbarui.','Cloud updated.');});button('importlocal',async()=>{const s=await load(slot);if(!s)throw Error(tr('Save lama kosong.','Old save empty.'));if(await load(slot,owner)&&!confirm(tr('Ganti slot lokal akun ini?','Replace this account local slot?')))return;await save(slot,s,owner);err.textContent=tr('Save lama disalin ke akun.','Old save copied to account.');});button('logout',async()=>{const {error}=await accountCloud.auth.signOut();if(error)throw error;owner='';cloudRevision=undefined;menu();});}}
void (async()=>{try{owner=(await identity())?.id??'';}catch{owner='';}finally{menu();}})();

document.addEventListener('visibilitychange',()=>{if(document.hidden&&game&&state&&!leaving)void persist(true);});

if(import.meta.env.PROD&&'serviceWorker' in navigator)window.addEventListener('load',()=>{void navigator.serviceWorker.register('./sw.js').catch(()=>{});});
