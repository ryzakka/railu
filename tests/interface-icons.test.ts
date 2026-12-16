import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {markIcon,prepareIcons} from '../src/interface-icons.ts';

function icon(src:string){
 const classes=new Set<string>(),style=new Map<string,string>();
 const image={getAttribute:(key:string)=>key==='src'?src:null,classList:classes,
  style:{setProperty:(key:string,value:string)=>style.set(key,value)}};
 markIcon(image as unknown as HTMLImageElement);
 assert.equal(classes.has('interface-icon'),style.has('--cell'));
 return style.get('--cell');
}

test('Refined HUD, journal and train boards map old names to square icon cells',()=>{
 const sheet=readFileSync(new URL('../public/assets/refined/interface.svg',import.meta.url),'utf8');
 assert.match(sheet,/viewBox="0 0 240 280"/);
 assert.equal(icon('./assets/icon_train.png'),'0% 0%');
 assert.equal(icon('./assets/rc10-logistics/book.png'),'80% 0%');
 assert.equal(icon('./assets/station-mail.svg'),'80% 50%');
 assert.equal(icon('./assets/station-gift.svg'),'100% 50%');
 assert.equal(icon('./assets/icon_rail.png'),icon('./assets/icon_staff.png'));
 assert.equal(icon('./assets/icon_exit.png'),'60% '+(400/6)+'%');
 assert.equal(icon('./assets/icon_play.png'),'100% '+(500/6)+'%');
 assert.equal(icon('./assets/icon_moon.png'),'80% 100%');
 assert.equal(icon('./assets/icon_other.png'),undefined);
 assert.equal(icon('./assets/portraits/ratri.png'),undefined);
});

test('only a complete interface sheet enables icons and a failed decode can retry',async t=>{
 const classes=new Set<string>();
 let loads=0;
 class Sheet{
  naturalWidth=240;
  naturalHeight=280;
  async decode(){
   loads++;
   if(loads===1)throw Error('offline');
   if(loads===2)this.naturalWidth=40;
  }
 }
 const previousDocument=Object.getOwnPropertyDescriptor(globalThis,'document');
 const previousImage=Object.getOwnPropertyDescriptor(globalThis,'Image');
 t.after(()=>{
  for(const [key,descriptor] of [['Image',previousImage],['document',previousDocument]] as const){
   if(descriptor)Object.defineProperty(globalThis,key,descriptor);
   else Reflect.deleteProperty(globalThis,key);
  }
 });
 const classList={contains:(name:string)=>classes.has(name),add:(name:string)=>classes.add(name)};
 Object.assign(globalThis,{document:{documentElement:{classList}},Image:Sheet});
 await Promise.all([prepareIcons(),prepareIcons()]);
 assert.equal(loads,1);
 assert.equal(classes.size,0);
 await prepareIcons();
 assert.equal(classes.size,0);
 await prepareIcons();
 assert.ok(classes.has('interface-ready'));
 await prepareIcons();
 assert.equal(loads,3);
});

test('all workspace and menu destinations have a Refined icon',async()=>{
 const {hubs}=await import('../src/navigation.ts');
 for(const hub of Object.values(hubs))for(const task of hub.tasks)
  assert.ok(icon('./assets/icon_'+task.icon+'.png'),task.id);
 for(const name of ['rain','moon','sun','warning','ticket','seat','play','bag','route'])
  assert.ok(icon('./assets/icon_'+name+'.png'),name);
});
