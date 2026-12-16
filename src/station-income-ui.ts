import {catalog,TILE,type State} from './state.ts';
import type {StationIncome} from './station-income.ts';

type Notice={event:StationIncome;root:HTMLDivElement;expires:number};
type Camera={x:number;y:number;width:number;height:number;zoom:number;scrollX:number;scrollY:number};

export function stationIncomeLayer(world:HTMLElement,tr:(id:string,en:string)=>string){
 const layer=document.createElement('div');
 layer.className='station-income-layer';
 layer.setAttribute('aria-hidden','true');
 world.append(layer);

 const notices=new Map<string,Notice>();
 const format=new Intl.NumberFormat(tr('id-ID','en-US'));
 const signed=(amount:number)=>`${amount>=0?'+':'−'}${format.format(Math.abs(amount))}`;

 function show(event:StationIncome){
  const key=event.kind==='shop'?`shop-${event.shopId}`:event.kind==='grant'?'grant':`lane-${event.lane}`;
  const existing=notices.get(key);
  const now=performance.now();
  if(event.kind==='shop'&&existing?.event.kind==='shop'&&existing.expires>now){
   event={...event,amount:event.amount+existing.event.amount,margin:event.margin+existing.event.margin};
  }
  const root=existing?.root??document.createElement('div');
  root.className='station-income';
  root.dataset.incomeKind=event.kind;
  const line=document.createElement('strong');
  const labels={
   transit:tr('Hak lintas','Track access'),arrival:tr('Imbalan dasar','Base fee'),contract:tr('Imbalan kereta','Train fee'),
   shop:tr('Penjualan','Sales'),grant:tr('Bantuan renovasi','Renovation grant'),
  };
  line.textContent=`${labels[event.kind]} ${event.kind==='arrival'?format.format(event.amount):signed(event.amount)}`;
  root.replaceChildren(line);
  if(event.kind==='shop'){
   const margin=document.createElement('small');
   margin.textContent=`${tr('Margin barang','Product margin')} ${signed(event.margin)}`;
   root.append(margin);
  }
  if(!existing)layer.append(root);
  notices.set(key,{event,root,expires:now+(event.kind==='grant'?5500:3000)});
 }

 function draw(s:State,cam:Camera,motion:boolean){
  const now=performance.now();
  for(const [key,{event,root,expires}] of notices){
   const left=expires-now;
   if(left<=0){root.remove();notices.delete(key);continue;}
   root.style.opacity=String(motion?Math.min(1,left/420):1);
   if(event.kind==='grant')continue;
   let position:{x:number;y:number}|undefined;
   if(event.kind==='shop'){
    const item=s.items.find(item=>item.id===event.shopId);
    if(item)position={x:(item.x+catalog[item.kind].w/2)*TILE,y:item.y*TILE};
   }else{
    const lane=s.rail.lanes.find(lane=>lane.id===event.lane);
    if(lane)position={x:(42+(lane.offset??0))*TILE,y:(lane.row-2.2)*TILE};
   }
   if(!position){root.hidden=true;continue;}
   const cx=cam.width/2,cy=cam.height/2;
   const x=cam.x+cx+(position.x-cam.scrollX-cx)*cam.zoom;
   const y=cam.y+cy+(position.y-cam.scrollY-cy)*cam.zoom;
   root.hidden=x<0||x>cam.width||y<28||y>cam.height;
   root.style.left=`${x}px`;
   root.style.top=`${y}px`;
  }
 }

 return {show,draw};
}
