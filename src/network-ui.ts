import {action,el} from './presentation-ui';
import {linked,invest,officeCost,chooseProgramme,travelPosition} from './network';
import {windowPanel,type Translate} from './station-studio';
import {demand} from './regional';
import {clock} from './state';
import type {State} from './state';

const points=[[65,52],[188,39],[319,55],[347,135],[321,213],[208,243],[72,220],[52,136],[126,100],[265,97],[261,182],[129,185]];
export function networkPanel(s:State,tr:Translate,save:()=>void,go:(route:string)=>void){
 const panel=windowPanel(tr('Jaringan antarkota','Rail network'),tr);
 const cities=s.regional.cities;
 let city=cities.find(c=>linked(s,c.name).some(v=>v.to===c.name))??cities[0];
 const chart=el('div',undefined,'route-atlas');
 const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
 svg.setAttribute('viewBox','0 0 400 280');
 chart.append(svg);
 const path=document.createElementNS(svg.namespaceURI,'path');
 path.setAttribute('d','M20 0 Q105 93 53 140 T93 300 M400 225 Q255 256 337 158 T322 -10');
 path.setAttribute('fill','none');path.setAttribute('stroke','#88c5bf');path.setAttribute('stroke-width','16');
 svg.append(path);
 const info=el('article',undefined,'game-profile'),runs=el('div',undefined,'route-runs');
 const stops=cities.map((c,i)=>{
  const [x,y]=points[i]??[205,137];
  const line=document.createElementNS(svg.namespaceURI,'line');
  line.setAttribute('x1','200');line.setAttribute('y1','140');
  line.setAttribute('x2',String(x));line.setAttribute('y2',String(y));
  svg.append(line);
  const pick=action(c.name,()=>{city=c;draw();});
  pick.style.left=x/4+'%';pick.style.top=y/2.8+'%';
  chart.append(pick);return {pick,line};
 });
 const hub=el('strong','◆','atlas-hub');
 hub.title=s.name;chart.append(hub);
 function draw(){
  const links=linked(s,city.name);
  stops.forEach(({pick,line},i)=>{
   const c=cities[i],active=linked(s,c.name).length>0;
   pick.textContent=(c.outpost?'★ ':'')+c.name;
   pick.classList.toggle('linked',active);
   pick.setAttribute('aria-pressed',String(c===city));
   line.setAttribute('stroke',active?'#145f5f':'#ac9f76');
   line.setAttribute('stroke-dasharray',active?'6 2':'2 5');
   line.setAttribute('stroke-width',active?'4':'1');
  });
  const old=city.outpost?.level??0,cost=officeCost(city);
  info.replaceChildren(el('h3',city.name+' · '+city.population.toLocaleString()+' '+tr('warga','residents')));
  const trait=city.industry>=city.tourism?tr('Industri','Industry'):tr('Wisata','Tourism');
  info.append(el('p',trait+' · '+tr('Permintaan ','Demand ')+Math.round(100*demand(s,city.name))+'%'));
  for(const v of links){
   const c=s.regional.contracts.find(o=>o.id===v.contractId);
   const company=c?.operatorName??(v.owner==='owned'?s.name:tr('Regional','Regional'));
   const trust=c?.operatorId?' · '+tr('Kepercayaan ','Trust ')+(s.regional.operatorTrust[c.operatorId]??50):'';
   info.append(el('p',v.name+' · '+company+trust+' · '+clock({...s,minute:v.minute}).time));
  }
  const office=city.outpost;
  if(office){
   info.append(el('strong',tr('Stasiun mitra · Lv. ','Partner station · Lv. ')+old));
   const choices=el('div',undefined,'studio-options');
   for(const [key,id,en] of [['visitors','Wisata','Tourism'],['connection','Transit','Transfer'],['parcels','Kargo','Freight']] as const){
    const b=action(tr(id,en),()=>{if(chooseProgramme(city,key)){save();draw();}});
    b.setAttribute('aria-pressed',String(office.programme===key));choices.append(b);
   }
   info.append(choices,el('p',office.programme==='visitors'?tr('Permintaan ke kota ini +','Demand to this city +')+old*5+'%':
    office.programme==='connection'?tr('Jeda minimum transit ke sini ','Minimum connection to this city ')+(100-old*15)+' min':
    tr('Pendapatan bongkar kontrak dari kota ini +','Contract unloading income from here +')+old*5+'%'));
  }
  if(!links.length)info.append(el('p',tr('Hubungkan kota ini lewat jadwal atau kontrak.','Connect this city with a service or contract.')));
  else if(s.progress.level<2)info.append(el('p',tr('Stasiun mitra terbuka di level 2','Partner stations unlock at level 2')));
  else if(cost){
   const b=action((old?tr('Tingkatkan','Upgrade'):tr('Buka stasiun mitra','Open partner station'))+' · '+cost+' ◉',()=>{
    if(invest(s,city.name,old)){save();draw();}
   });
   b.disabled=s.money<cost;info.append(b);
  }
  info.append(action(tr('Jadwal','Timetable'),()=>go('rail:schedule')),action(tr('Kontrak','Contracts'),()=>go('region:1')));
 }
 let last=-1;
 function refresh(){
  if(last===Math.floor(s.minute))return;
  last=Math.floor(s.minute);
  chart.querySelectorAll('.atlas-train').forEach(node=>node.remove());
  runs.replaceChildren();
  for(const j of s.rail.enRoute??[]){
   const i=cities.findIndex(c=>c.name===j.to);
   if(i<0||!points[i]||j.until<=s.minute)continue;
   const [x,y]=points[i],f=travelPosition(j,s.minute);
   const dot=el('span',undefined,'atlas-train');dot.title=j.name;
   dot.style.left=(200+(x-200)*f)/4+'%';dot.style.top=(140+(y-140)*f)/2.8+'%';
   chart.append(dot);
   runs.append(action(j.name+' → '+j.to+' · '+Math.ceil(j.until-s.minute)+' min',()=>{city=cities[i];draw();}));
  }
  if(!runs.childElementCount)runs.append(el('p',tr('Belum ada kereta di luar stasiun.','No trains en route.')));
 }
 panel.append(el('p','◆ '+s.name+' · '+tr('Garis tebal menunjukkan layanan aktif','Heavy lines show active services')),chart,runs,info);
 draw();refresh();
 panel.addEventListener('station-refresh',refresh);
 panel.classList.add('network-panel');
 return panel;
}
