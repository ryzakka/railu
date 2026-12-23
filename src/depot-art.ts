import {RefinedCountry} from './refined-country';
import {RefinedYard} from './refined-yard';
import type {GraphicsTheme} from './graphics-theme';
import type Phaser from 'phaser';
import {lightingAt} from './atmosphere';
import {
 type DepotJob,depotEnd,depotHeight,depotLeadRow,depotSpine,depotStart,depotTrackCount,
 depotTrackRow,depotWidth,workshopRow,
} from './depot';
import {solarAngle} from './miniature-layout';
import {themes,type Weather} from './progression';
import {HEIGHT,TILE,WIDTH,type State} from './state';
import {grassExtensionTexture,meadowShade,meadowBorder} from './terrain-art';

const folder='./assets/Rail_U_Depot_Kit_V1';
const depotAtlas=(level:number)=>`depot-art-${level}`;

export function preloadDepotArt(scene:Phaser.Scene){
 for(let level=1;level<=themes.length;level++){
  scene.load.atlas(depotAtlas(level),`${folder}/theme-${level}.png`,`${folder}/frames.json`);
 }
}

export type DepotArt={
 group:Phaser.GameObjects.Group;
 yard?:RefinedYard;
 country?:RefinedCountry;
 interior:Phaser.GameObjects.Image;
 roof:Phaser.GameObjects.Image;
 lamps:{sprite:Phaser.GameObjects.Image;glow:Phaser.GameObjects.Image}[];
};

export function drawDepotArt(
 scene:Phaser.Scene,state:State,themeKey:(key:string)=>string,tr:(id:string,en:string)=>string,graphics:GraphicsTheme,
):DepotArt{
 const r=state.rail,depot=r.depot!;
 const height=depotHeight(r);
 const art=depotAtlas(state.progress.level);
 const trackKey=graphics.active('shared')?graphics.key(themeKey('railfield1')):themeKey('track');
 const group=scene.add.group();
 const image=(frame:string,x:number,y:number,depth:number)=>{
  const key='yard_'+frame;
  const item=graphics.active('yard')&&graphics.key(key)!==key
   ?scene.add.image(x*TILE,y*TILE,graphics.key(key)).setScale(.25)
   :scene.add.image(x*TILE,y*TILE,art,frame);
  item.setOrigin(0).setDepth(depth);
  group.add(item);
  return item;
 };
 const tile=(frame:string,x:number,y:number,w:number,h:number,depth:number)=>{
  if(w<=0||h<=0)return;
  const key='yard_'+frame;
  const item=graphics.active('yard')&&graphics.key(key)!==key
   ?scene.add.tileSprite(x*TILE,y*TILE,w*TILE,h*TILE,graphics.key(key)).setTileScale(.25)
   :scene.add.tileSprite(x*TILE,y*TILE,w*TILE,h*TILE,art,frame);
  group.add(item.setOrigin(0).setDepth(depth));
 };
 const label=(text:string,x:number,y:number,background:string)=>{
  group.add(scene.add.text(x*TILE,y*TILE,text,{
   fontFamily:'monospace',fontSize:'11px',fontStyle:'bold',color:'#fff1ce',
   backgroundColor:background,padding:{x:4,y:2},
  }).setDepth(1500));
 };
 const horizontal=(x:number,end:number,row:number)=>{
  group.add(scene.add.tileSprite(x*TILE,row*TILE,(end-x)*TILE,2*TILE,trackKey).setTileScale(graphics.scale(trackKey)).setOrigin(0).setDepth(-.25));
 };

 const yardLeft=depotStart-5,yardTop=depotLeadRow-1;
 const grass=grassExtensionTexture(scene,graphics);
 const east=scene.add.tileSprite(WIDTH*TILE,0,(depotWidth-WIDTH)*TILE,height*TILE,grass);
 const south=scene.add.tileSprite(0,HEIGHT*TILE,WIDTH*TILE,(height-HEIGHT)*TILE,grass);
 group.addMultiple([east.setOrigin(0).setDepth(-.99),south.setOrigin(0).setDepth(-.99)]);
 if(graphics.active('landscape')){
  group.addMultiple([
   meadowShade(scene,WIDTH*TILE,0,(depotWidth-WIDTH)*TILE,height*TILE,-.98),
   meadowShade(scene,0,HEIGHT*TILE,WIDTH*TILE,(height-HEIGHT)*TILE,-.98),
  ]);
  meadowBorder(scene,group,graphics,depotWidth*TILE,height*TILE);
  east.setTilePosition(WIDTH*TILE,0);
  south.setTilePosition(0,HEIGHT*TILE);
 }
 const boundary=scene.add.graphics().setDepth(-.97);
 boundary.fillStyle(0x777761).fillRect(yardLeft*TILE,yardTop*TILE,(depotWidth-yardLeft)*TILE,(height-yardTop-1)*TILE);
 group.add(boundary);
 tile('service_ground',yardLeft+.25,yardTop+.3,depotWidth-yardLeft-.25,height-yardTop-1.55,-.96);
 tile('service_walk',yardLeft+.8,yardTop+2.05,1.6,height-yardTop-3.6,-.94);
 tile('service_walk',yardLeft+.65,yardTop+.55,depotSpine-yardLeft-3,.9,-.94);
 for(const [x,y,variant] of [[yardLeft-2,yardTop+3,1],[yardLeft-4,yardTop+14,2],[yardLeft-2,Math.min(height-2,yardTop+27),0]]){
  const tree=graphics.key('tree'+variant);
  group.add(scene.add.image(x*TILE,y*TILE,tree).setScale(graphics.scale(tree)).setOrigin(.5,1).setDepth(y*TILE));
 }

 for(let x=yardLeft+1;x<depotSpine-4;x++)image('fence',x,yardTop-1.04,-.82);
 image('cabin',depotSpine-4.9,depotLeadRow-3.1,-.53);
 label(tr('DEPO RAIL U','RAIL U DEPOT'),yardLeft+3,yardTop+.8,'#294744');
 label(tr('AKSES LANGSIR','YARD LEAD'),depotSpine+.2,depotLeadRow-.8,'#526048');

 const lamps:DepotArt['lamps']=[];
 const addLamp=(x:number,y:number)=>{
  const sprite=scene.add.image(x*TILE,y*TILE,themeKey('lamp_off')).setOrigin(.5,1).setDepth(y*TILE);
  const glowKey=state.progress.level>=5?'fx_lamp_cool_small':'fx_lamp_warm_small';
  const glow=scene.add.image(x*TILE,y*TILE-20,glowKey).setOrigin(.5)
   .setDepth(8994).setBlendMode('ADD').setVisible(false);
  group.addMultiple([sprite,glow]);
  lamps.push({sprite,glow});
 };
 addLamp(yardLeft+2.1,yardTop+2.3);
 addLamp(depotSpine-1.5,depotLeadRow-.1);

 const markings=graphics.active('yard')?scene.add.graphics().setDepth(-.92):undefined;
 if(markings)group.add(markings);
 const lastRow=depotTrackRow(depotTrackCount(r)-1);
 const spineStart=depotLeadRow+2,spineEnd=lastRow-5+1;
 const spine=scene.add.tileSprite(depotSpine*TILE,(spineStart+spineEnd)/2*TILE,
  (spineEnd-spineStart)*TILE,2*TILE,trackKey).setTileScale(graphics.scale(trackKey)).setRotation(Math.PI/2).setDepth(-.25);
 group.add(spine);
 horizontal(depotSpine+2,depotWidth,depotLeadRow);
 image('lead_turn',depotSpine-1,depotLeadRow,-.22);
 for(let index=-1;index<depotTrackCount(r);index++){
  const row=index===-1?workshopRow:depotTrackRow(index);
  const storage=index>=0&&index<depot.storage;
  if(markings){
   // Recessed drains and painted corners stay on the concrete, behind
   // the walkways, switches and vehicles, even on expanded depot rows.
   const x=depotStart*TILE,y=(row+2)*TILE,width=(depotEnd-depotStart)*TILE;
   markings.fillStyle(0x67594e,.38).fillRect(x-6,y-34,width,37);
   markings.fillStyle(0x62504a,.36).fillRect(x,y,width-18,2);
   for(let u=x+60;u<x+width-46;u+=96){
    const c=storage?0xf9d78d:0xfaf0ce;
    markings.fillStyle(c,.85).fillRect(u,y+5,18,2).fillRect(u,y+6,2,6);
    markings.fillRect(u+62,y+5,18,2).fillRect(u+78,y+6,2,6);
    markings.fillStyle(0x837871,.66).fillRect(u+25,y+8,30,2);
    markings.fillStyle(0x5e5352).fillRect(u+30,y+4,20,5);
    for(let k=0;k<19;k+=3)markings.fillStyle(0xb4a89b).fillRect(u+31+k,y+4,1,4);
   }
   // Oil stains and wheel scuffs fall in the gaps between track markings.
   for(let j=0;j<7;j++){
    const u=x+90+(j*139+row*29)%(width-160);
    markings.fillStyle(0x4e4238,.23).fillEllipse(u,y+10,21+j*2,7).fillEllipse(u+7,y+7,11,6);
    markings.fillStyle(0x474351,.24).fillRect(u-27,y+10,46,1).fillRect(u-26,y+15,49,1);
   }
   const apron=(depotStart-2.8)*TILE;
   markings.fillStyle(0x78695b).fillRect(apron,y-28,19,19);
   markings.fillStyle(0xc3ad88).fillRect(apron+1,y-27,17,17);
   for(let j=0;j<3;j++)markings.fillStyle(0x655c5c).fillRect(apron+4,y-24+j*4,11,2);
  }
  tile('service_walk',depotStart-.3,row-1.12,depotEnd-depotStart+.5,1,-.9);
  horizontal(depotStart,depotEnd,row);
  if(index===-1)tile('inspection_track',depotStart+2,row,19,2,-.21);
  image('buffer',depotStart,row,-.2);
  image(index===depotTrackCount(r)-1?'switch_end':'switch',depotEnd-1,row-6,-.19);
  const title=index===-1?tr('BENGKEL','WORKSHOP'):storage
   ?`S${index+1} · ${tr('PENYIMPANAN','STORAGE')}`
   :`P${index-depot.storage+1} · ${tr('PARKIR','PARKING')}`;
  label(title,index===-1?depotStart+1:depotStart+2,row-(index===-1?3.5:1.7),index===-1?'#705334':storage?'#365858':'#445b42');
  if(storage){
   image('rack',depotStart+16,row-1.9,-.18);
   image('crates',depotStart+22,row-1.55,-.17);
   image('crates',depotStart+32,row-1.55,-.17);
  }
  if(index>=depot.storage){
   image('parking_marker',depotStart+1,row+2.2,-.18);
   image('parking_marker',depotEnd-3,row+2.2,-.18).setFlipX(true);
  }
  if(index>=0&&index<8)addLamp(depotEnd-2,row-1);
 }
 const workshopX=depotStart-.4,workshopY=workshopRow-3.72;
 const interior=image('workshop',workshopX,workshopY,-.35);
 image('cart',depotStart+9.5,workshopRow-1.5,-.12);
 image('cart',depotStart+17.6,workshopRow+1.95,-.12);
 image('crates',depotStart+23.6,workshopRow-1.4,-.14);
 const roof=image('workshop_roof',workshopX,workshopY,800);
 const yard=graphics.active('yard')?new RefinedYard(scene,graphics,group,r.lanes.length):undefined;
 const country=graphics.active('country')?new RefinedCountry(scene,graphics,group,r.lanes.length,state.progress.level):undefined;
 return {group,interior,roof,lamps,yard,country};
}

export function updateDepotArt(depot:DepotArt,minute:number,roof:number,atmosphere:boolean,themeKey:(key:string)=>string,graphics:GraphicsTheme,job:DepotJob|undefined,elapsed:number,animate:boolean,weather:Weather){
 if(depot.yard)depot.interior.setAlpha(1-roof);
 depot.roof.setVisible(roof>.005).setAlpha(roof);
 const dark=atmosphere?lightingAt(minute).night:0;
 const sun=solarAngle(minute);
 if(!atmosphere||weather!=='clear')sun.strength=0;
 depot.country?.update(elapsed,animate,dark,atmosphere&&weather==='rain',sun,minute);
 depot.yard?.update(job,elapsed,animate,dark,roof,sun);
 const texture=themeKey(dark>.33?'lamp':'lamp_off');
 for(const {sprite,glow} of depot.lamps){
  graphics.apply(sprite,texture);
  glow.setVisible(dark>.33).setAlpha(dark*.68);
 }
}
