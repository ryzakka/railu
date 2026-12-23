import {visibleTrips} from './through-traffic';
import {CounterLife} from './counter-life';
import {windowProjection} from './diorama-layout';
import {StationDiorama} from './station-diorama';
import {RefinedLife} from './refined-life';
import type {GraphicsTheme} from './graphics-theme';
import {standingLampShowsGlow,standingLampTexture} from './facility-lighting.ts';
import {isCargoCar} from './railway';
import type Phaser from 'phaser';
import {trainMotion,carIndex} from './train-motion';
import {streetLamps,wallFixtures,windowColumns} from './scene-detail';
import {showerStrength,lightingAt,frameAt,frameKey,visualBudget,trainVisual} from './atmosphere';
import {TILE,WIDTH,HEIGHT,catalog,type State} from './state';
import {signalAspect} from './junction';
import {platformStart} from './railway';
import {preferences} from './experience';
import {roofAt} from './architecture';
import {isFloor} from './catalog';
import {isShop} from './commercial';
import {depotHeight,depotWidth} from './depot';
const W=WIDTH*TILE,H=HEIGHT*TILE;
type Image=Phaser.GameObjects.Image;
type Actor={image:Phaser.GameObjects.Sprite};
export class WorldVisuals {
 private life?:RefinedLife;
 private diorama?:StationDiorama;
 private counters?:CounterLife;
 private reducedMotion=matchMedia('(prefers-reduced-motion: reduce)');
 private sunlight:Phaser.GameObjects.Graphics;
 private projection='';
 private ambientA:Image; private ambientB:Image; private rain:Phaser.GameObjects.TileSprite; private fog:Phaser.GameObjects.TileSprite;
 private pool=new Map<string,Image>(); private seen=new Set<string>(); private elapsed=0;private rainAlpha=0;private fogAlpha=0;private weatherInit=false;
 constructor(private scene:Phaser.Scene,private graphics:GraphicsTheme){
  const a=scene.add;
  this.sunlight=a.graphics().setDepth(.35);
  this.ambientA=a.image(0,0,'fx_ambient_day').setOrigin(0).setDepth(8990).setDisplaySize(W,H);
  this.ambientB=a.image(0,0,'fx_ambient_day').setOrigin(0).setDepth(8991).setDisplaySize(W,H);
  this.rain=a.tileSprite(0,0,W,H,frameKey('rain_light',0)).setOrigin(0).setDepth(9010).setVisible(false);
  this.fog=a.tileSprite(0,0,W,H,frameKey('fog_low',0)).setOrigin(0).setDepth(9008).setVisible(false).setTileScale(4,3);
 }
 // Draw once per change of sun angle. Retain the short fixed reflection in Classic.
 private projectWindows(minute:number,refined:boolean,animate:boolean){
  const {dx,dy}=refined?windowProjection(minute,animate):{dx:5,dy:16};
  const key=dx+','+dy+','+refined;
  if(this.projection===key)return;
  this.projection=key;
  const g=this.sunlight.clear();
  for(const col of windowColumns){
   const center=(col+2.5)*TILE;
   if(refined&&(center+3*dx-15<19*TILE||center+3*dx+15>65*TILE))continue;
   for(const offset of [-15,1]){
    for(const row of [0,1,2]){
     const x=center+offset+row*dx,y=10*TILE+row*dy;
     g.fillStyle(0xffe9a4,refined?1-row*.2:1)
      .fillPoints([{x,y},{x:x+14,y},{x:x+14+dx,y:y+dy-2},{x:x+dx,y:y+dy-2}],true);
    }
   }
  }
 }
 // Cut away rain over the actual roof footprint while viewing the interior.
 // Rebuild only on construction changes, never on each weather frame.
 private shelterHeight=0;
 private exposed?:Phaser.GameObjects.Graphics;
 private rainMask?:Phaser.Display.Masks.GeometryMask;
 updateShelter(s:State){
  this.shelterHeight=depotHeight(s.rail);
  const area=this.exposed??=this.scene.add.graphics().setVisible(false);
  this.rainMask??=area.createGeometryMask();
  area.clear().fillStyle(0xffffff).fillRect(0,0,W,7*TILE).fillRect(0,22*TILE,W,H-22*TILE);
  // The rain mask covers the full camera bounds, including purchased tracks.
  area.fillRect(W,0,(depotWidth-WIDTH)*TILE,H);
  area.fillRect(0,H,depotWidth*TILE,Math.max(0,depotHeight(s.rail)*TILE-H));
  for(let y=7;y<=21;y++){
   let start=0;
   for(let x=0;x<=WIDTH;x++){
    if(x<WIDTH&&!roofAt(s.progress,x,y))continue;
    if(start<x)area.fillRect(start*TILE,y*TILE,(x-start)*TILE,TILE);
    start=x+1;
   }
  }
 }
 private outdoor(id:string,classic:string,x:number,y:number,depth:number,alpha=1){
  const key=this.graphics.key(classic);
  return this.image(id,key,x,y,depth,alpha).setScale(this.graphics.scale(key));
 }
 private image(id:string,key:string,x:number,y:number,depth:number,alpha=1,w?:number,h?:number){
  let p=this.pool.get(id);if(!p){p=this.scene.add.image(x,y,key);this.pool.set(id,p);}this.seen.add(id);
  if(p.texture.key!==key)p.setTexture(key);p.setVisible(true).setPosition(x,y).setDepth(depth).setAlpha(alpha);if(w!==undefined&&h!==undefined)p.setDisplaySize(w,h);return p;
 }
 update(s:State,delta:number,speed:number,people:Map<number,{sprite:Phaser.GameObjects.Sprite}>,staff:Map<number,Actor>,trains:Map<number,Image[]>,roofs:boolean,standingLamps:ReadonlyMap<number,Image>,openShops:ReadonlySet<number>,exterior:{opacity:number,gable:boolean,cars:Image[],walkers:Phaser.GameObjects.Sprite[]}){
  const roofOpacity=exterior.gable?exterior.opacity:0;
  this.seen.clear();if(speed>0&&preferences.motion)this.elapsed+=Math.min(delta,100);const time=this.elapsed,env=preferences.weather;const light=lightingAt(s.minute);const budget=visualBudget(this.scene.scale.width,this.scene.scale.height);
  this.ambientA.setVisible(env).setAlpha(1-light.mix);this.ambientB.setVisible(env).setAlpha(light.mix);
  const a='fx_ambient_'+light.from,b='fx_ambient_'+light.to;
  if(a===b){this.ambientA.setAlpha(1);this.ambientB.setAlpha(0);}
  if(this.ambientA.texture.key!==a)this.ambientA.setTexture(a);
  if(this.ambientB.texture.key!==b)this.ambientB.setTexture(b);
  const ambientWidth=s.rail.depot?depotWidth*TILE:W;
  const ambientHeight=s.rail.depot?depotHeight(s.rail)*TILE:H;
  for(const image of [this.ambientA,this.ambientB]){
   if(image.displayWidth!==ambientWidth||image.displayHeight!==ambientHeight)image.setDisplaySize(ambientWidth,ambientHeight);
  }
  const refined=this.graphics.active('landscape');
  if(refined&&this.shelterHeight!==depotHeight(s.rail))this.updateShelter(s);
  const weatherWidth=refined?ambientWidth:W,weatherHeight=refined?ambientHeight:H;
  for(const layer of [this.rain,this.fog]){
   if(layer.width!==weatherWidth||layer.height!==weatherHeight)layer.setSize(weatherWidth,weatherHeight);
  }
  const rainy=env&&s.progress.weather==='rain',foggy=env&&s.progress.weather==='fog';
  const blend=Math.min(1,Math.max(0,delta)/650);
  const morningMist=refined&&env&&!rainy ? .24*Math.max(0,1-Math.abs(s.minute%1440-330)/75):0;
  const fogTarget=foggy?1:morningMist;
  const intensity=rainy?(refined?showerStrength(s.minute):1):0;
  if(!this.weatherInit){this.rainAlpha=intensity;this.fogAlpha=fogTarget;this.weatherInit=true;}
  if(speed>0||!preferences.motion){
   this.rainAlpha+=(intensity-this.rainAlpha)*blend;
   this.fogAlpha+=(fogTarget-this.fogAlpha)*blend;
  }
  this.rain.setVisible(env&&this.rainAlpha>.015);
  this.fog.setVisible(env&&this.fogAlpha>.015);
  const weatherTime=refined&&this.reducedMotion.matches?0:time;
  if(env&&this.rainAlpha>.015){
   const key=this.graphics.key(frameKey('rain_light',frameAt(weatherTime,16,85)));
   if(this.rain.texture.key!==key)this.rain.setTexture(key);
   if(refined&&this.rainMask&&roofOpacity<.5)this.rain.setMask(this.rainMask);
   else this.rain.clearMask();
   this.rain.setTileScale(budget.weatherScale*this.graphics.scale(key)).setAlpha(.65*this.rainAlpha);
   this.rain.tilePositionX=-weatherTime*.035;this.rain.tilePositionY=weatherTime*.09;
  }
  if(env&&this.fogAlpha>.015){
   if(refined&&this.rainMask&&roofOpacity<.5)this.fog.setMask(this.rainMask);
   else this.fog.clearMask();
   const key=this.graphics.key(frameKey('fog_low',frameAt(weatherTime,8,220)));
   if(this.fog.texture.key!==key)this.fog.setTexture(key);
   this.fog.setTileScale(4*this.graphics.scale(key),3*this.graphics.scale(key)).setAlpha(.85*this.fogAlpha);
   this.fog.tilePositionX=-weatherTime*.013;
  }
  const originalFacade=!Object.keys(s.progress.architecture?.shell??{}).length;
  if(refined&&env&&this.rainAlpha>.02){
   for(const [i,x] of [12,26,45,59,78,93,115,127,144,163].entries()){
    if(x*TILE>=ambientWidth)break;
    const y=i%2?6.6:4.4;
    this.outdoor('wet'+i,'fx_puddle_'+(i%3+1),x*TILE,y*TILE,-.24,.6*this.rainAlpha);
    this.image('shine'+i,'__WHITE',x*TILE,y*TILE,-.21,this.rainAlpha*(.18+light.night*.12),19,1.5)
     .setTint(i%2?0xffbe7b:0xa5ddff);
   }
  }
  if(!this.diorama&&preferences.graphics==='refined')this.diorama=new StationDiorama(this.scene,this.graphics,this.image.bind(this));
  this.diorama?.update(s,originalFacade,time,preferences.motion&&!this.reducedMotion.matches,env?light.night:0);
  if(!this.counters&&preferences.graphics==='refined')this.counters=new CounterLife(this.scene,this.graphics);
  this.counters?.update(s,openShops,time,preferences.motion&&!this.reducedMotion.matches,preferences.graphics==='refined');
  if(!this.life&&this.graphics.active('verge'))this.life=new RefinedLife(this.scene,this.graphics,this.image.bind(this));
  this.life?.update(s,time,light.night,openShops,exterior.opacity,originalFacade,exterior.gable,trains,exterior.cars,exterior.walkers);
  const sunny=env&&!rainy&&!foggy&&originalFacade&&light.night<.5;
  this.sunlight.setVisible(sunny);
  if(sunny){
   const daylight=1-2*light.night;
   const refined=this.graphics.active(s.progress.level===1?'hall':'level'+s.progress.level);
   const animate=preferences.motion&&(!refined||!this.reducedMotion.matches);
   this.projectWindows(s.minute,refined,animate);
   this.sunlight.setAlpha((refined?.46:.22)*daylight);
   if(animate){
    for(let i=0;i<budget.leaves*2;i++){
     const col=windowColumns[i%windowColumns.length];
     const x=(col+2.5)*TILE+Math.sin(time*.0009+i)*11;
     const y=13*TILE-((time*.008+i*17)%48);
     const glint=.5+.5*Math.sin(time*.002+i*4);
     this.image('mote'+i,'__WHITE',x,y,.4,daylight*glint*.85,2,2).setTint(0xffefaf);
    }
   }
  }
  // Shadows follow sprite feet, not heads; keep all FX non-interactive.
  for(const [id,o] of people){const p=o.sprite;this.image('person'+id,'fx_shadow_person',p.x,p.y-1,p.depth-.15,.7*p.alpha);}
  for(const [id,o] of staff){const p=o.image;this.image('staff'+id,'fx_shadow_person',p.x,p.y-1,p.depth-.15,.7*p.alpha);}
  const standingLampsOn=standingLampShowsGlow(light.night,env);
  for(const item of s.items){if(isFloor(item.kind))continue;const k=item.kind,c=catalog[k],x=(item.x+c.w/2)*TILE,y=(item.y+c.h)*TILE;
   const shadow=k==='lamp'?'lamp':k==='pillar'?'column':isShop(k)||k==='ticket'||k==='infoDesk'||k==='shopModule'?'kiosk':['bench','premiumBench','staffRest','diningTable'].includes(k)?'bench':null;
   if(shadow)this.image('item'+item.id,'fx_shadow_'+shadow,x,y-2,y-.2,.7,c.w*TILE+4,Math.min(14,c.h*TILE));
   if(env&&openShops.has(item.id)){
    this.image('shopLight'+item.id,'fx_interior_warm',x,y-12,y+1,.42+light.night*.3,c.w*TILE,28);
    if(preferences.motion&&(k==='cafe'||k==='bakery'||k==='restaurant')){
     const frame=frameAt(time,8,180,item.id);
     this.image('shopSteam'+item.id,frameKey('steam',frame),x+10,y-30-frame,y+2,.7,22,22);
    }
   }
   if(k==='lamp'){
    const lamp=standingLamps.get(item.id);
    const key=standingLampTexture(s.progress.level,item.variant,standingLampsOn);
    if(lamp)this.graphics.apply(lamp,key);
    if(standingLampsOn)this.image('lamp'+item.id,s.progress.level>=5?'fx_lamp_cool_large':'fx_lamp_warm_large',x,y-10,9000,light.night*.9);
   }
  }
  if(env&&light.night>.04){for(const x of windowColumns){this.image('window'+x,s.progress.level>=5?'fx_window_cool':'fx_window_warm',(x+2.5)*TILE,9*TILE-8,8999,light.night*.75*(1-roofOpacity));}
   for(const lane of s.rail.lanes)for(const x of [15,69]){
    const aspect=signalAspect(s.rail,lane,x===69);
    if(aspect!=='amber')this.image(`signal${lane.id}:${x}`,aspect==='green'?'fx_signal_green':'fx_signal_red',x*TILE,(lane.row+2)*TILE-(aspect==='green'?11:25),9000,light.night*.85);
   }
  }
  for(const trip of visibleTrips(s.rail)){const parts=trains.get(trip.id);if(!parts?.length)continue;const east=trip.service.direction==='east',loco=parts[east?parts.length-1:0];const fx=trainVisual(trip.phase,trip.service.pass,light.night),motion=trainMotion(trip,s.minute);
   for(let i=0;i<parts.length;i++){const p=parts[i];if(p.x<-p.displayWidth||p.x>W+p.displayWidth)continue;this.image(`train${trip.id}:${i}`,p===loco?'fx_shadow_locomotive':'fx_shadow_train',p.x,p.y-1,p.depth-.1,.75,p.displayWidth,12).setRotation(p.rotation);if(env&&light.night>.15&&p!==loco&&!(this.graphics.active('verge')&&p.texture.key.startsWith('refined:'))&&!isCargoCar(trip.service.cars[carIndex(i,trip.service.cars.length,east)]))this.image(`windowTrain${trip.id}:${i}`,'fx_train_window',p.x,p.y-p.displayHeight*.43,9000,light.night*.5,p.displayWidth*.8,12).setRotation(p.rotation);
    if(env&&fx.doors&&(trip.phase==='stopped'||motion.departing)&&p!==loco&&!isCargoCar(trip.service.cars[carIndex(i,trip.service.cars.length,east)]))this.image(`door${trip.id}:${i}`,frameKey('door_status_'+fx.doors,frameAt(time,6,130)),p.x,p.y-p.displayHeight*.7,9002,.85,24,12);
   }
   if(env&&fx.headlight){const offset=loco.displayWidth*.5;this.image('head'+trip.id,east?'fx_headlight_right':'fx_headlight_left',loco.x+(east?offset+38:-offset-38),loco.y-12,9000,light.night*.8);}
   if(env&&preferences.motion&&trip.through&&trip.through.speed>=10){
    const tail=parts[east?0:parts.length-1];
    this.image('slipstream'+trip.id,frameKey('brake_dust',frameAt(time,8,85)),tail.x+(east?-1:1)*tail.displayWidth*.5,tail.y-2,tail.depth+.1,.36);
   }
   if(env&&preferences.motion&&motion.braking&&loco.x>0&&loco.x<W)this.image('brake'+trip.id,frameKey('brake_dust',frameAt(time,8,95)),loco.x,loco.y-2,loco.depth+.1,.25+.15*Math.sin(motion.progress*Math.PI));
   if(env&&preferences.motion&&motion.departing&&!['electric','commuter_cab','highspeed_cab','airport_cab','intercity_cab','metro_cab'].includes(trip.service.locoModel??'')&&loco.x>0&&loco.x<W){const f=motion.progress/.23;this.image('diesel'+trip.id,frameKey(trip.service.locoModel==='steam_heritage'?'steam':'smoke',frameAt(time,8,120)),loco.x+(east?-1:1)*f*14,loco.y-loco.displayHeight-7-f*10,loco.depth+.2,.35*(1-f));}

  }
  if(roofs){for(const lane of s.rail.lanes){if(!lane.platform)continue;const start=platformStart(lane),end=start+lane.platform;for(let x=start+2;x<end-2;x+=2)this.image(`shade${lane.id}:${x}`,'fx_shadow_canopy_strip',(x+.5)*TILE,(lane.row-2.2)*TILE,.5,.45,32,32);}}
  for(const [i,x] of [8,16,26,37,46,57,68,77].entries()){const y=2.6*TILE;const size=['small','medium','large'][i%3];const key=`theme${s.progress.level}_garden_${size}`;const plant=this.outdoor('plant'+i,key,x*TILE,y,45,1);plant.setOrigin(.5,1);this.image('plantShadow'+i,'fx_shadow_plant',x*TILE,y-1,44,.65);}
  // Permanent roadside lamps and facade lights follow day/night, without adding simulation facilities.
  for(const x of streetLamps){const px=x*TILE,py=3.9*TILE;const on=env&&light.night>.18;this.outdoor('streetLamp'+x,`theme${s.progress.level}_streetLamp${on?'On':'Off'}`,px,py,py,1).setOrigin(.5,1);this.image('streetShadow'+x,'fx_shadow_lamp',px,py-1,py-.2,.6,18,9);if(on)this.image('streetGlow'+x,s.progress.level>=5?'fx_lamp_cool_small':'fx_lamp_warm_small',px,py-24,9000,light.night*.75);}
  for(const f of wallFixtures){if(f.key!=='wallLantern')continue;const px=(f.x+.5)*TILE,py=9*TILE-4;const on=env&&light.night>.12;const key=this.graphics.key(`theme${s.progress.level}_wallLantern${on?'On':''}`);this.image('wallLamp'+f.x,key,px,py,9*TILE+.75).setOrigin(.5,1).setScale(this.graphics.scale(key));if(on)this.image('wallGlow'+f.x,s.progress.level>=5?'fx_lamp_cool_small':'fx_lamp_warm_small',px,py-8,9000,light.night*.8*(1-roofOpacity));}
  for(let x=19;x<65;x++){if(x===40||x===41)continue;this.image('wallShadow'+x,'fx_shadow_wall_strip',(x+.5)*TILE,9.4*TILE,.11,.33,16,11);}
  if(env&&preferences.motion){for(const e of s.staff.employees){if(!e.active||!e.ready||e.resting)continue;const p=staff.get(e.id)?.image;if(!p)continue;if(e.role==='cook'&&Object.values(s.commerce.shops).some(sh=>sh.id===e.facility&&(sh.production??[]).length>0))this.image(`cookSteam${e.id}`,frameKey('steam',frameAt(time,8,125,e.id)),p.x+8,p.y-22,p.depth+.4,.48,20,20);if(e.role==='gardener'&&s.items.some(a=>a.kind==='planter'&&Math.abs(a.x-e.pos.x)+Math.abs(a.y-e.pos.y)<=4&&s.minute-(s.staff.gardenCare?.[a.id]??-1000)<1))this.image(`gardenSparkle${e.id}`,frameKey('sparkle',frameAt(time,8,95,e.id)),p.x,p.y-8,p.depth+.4,.65,16,16);}
   for(const trip of s.rail.trips){if(trip.phase!=='leaving'||trip.service.pass)continue;const lane=s.rail.lanes.find(l=>l.id===trip.lane);if(lane?.platform)this.image(`departBoard${trip.id}`,frameKey('departure_board_pulse',frameAt(time,6,150)),(platformStart(lane)+3.5)*TILE,(lane.row-2)*TILE-24,8998,.65,24,10);}}
  // Decorative scenery remains in permanent strips; never changes collision or ownership.

  if(env&&this.rainAlpha>.02){for(let i=0;i<9;i++){const x=(6+i*9)*TILE,y=(i%2?6.55:4.45)*TILE;this.outdoor('puddle'+i,'fx_puddle_'+(i%3+1),x,y,-.2,.65*this.rainAlpha);if(preferences.motion)this.outdoor('splash'+i,frameKey('rain_splash',frameAt(time,6,100,i)),x,y,1,.65*this.rainAlpha);}}
  if(env&&preferences.motion&&!rainy&&!foggy&&light.night<.6){for(let i=0;i<budget.birds;i++){const east=i%2===0;const x=(((time*(east?.017:-.014)+i*217)%(W+60))+(W+60))%(W+60)-30;this.outdoor('bird'+i,frameKey(east?'pigeon_right':'pigeon_left',frameAt(time,4,135,i)),x,(i%2?5.3:26.8)*TILE+Math.sin(time*.0018+i)*9,1700,.9);}
   for(let i=0;i<budget.leaves;i++){const x=((i*191+time*.009)%(W+24))-12,y=(i%2?6.5:27.6)*TILE+Math.sin(time*.002+i*2)*9;this.outdoor('leaf'+i,frameKey(i%3===0?'leaf_amber':'leaf_green',frameAt(time,8,160,i)),x,y,651,.65);}}
  // Remove stale objects when entities disappear, keep active object identities across frames.
  for(const [id,obj] of this.pool)if(!this.seen.has(id)){obj.destroy();this.pool.delete(id);}
 }
}
