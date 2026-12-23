import {preferences} from './experience';
import {entrance,reachable,topology} from './passengers';
import {serviceCell} from './commercial';
import {borrow,loanPlans,repay} from './progression';
import {stationRoute} from './station-board';
import {allowsCargo,platformUsage} from './railway';
import {choiceCard,tile,meter,takeAfter,el,stationPostcard} from './presentation-ui';
import {reportSummary} from './game-flow';
import assets from './assets.json';
import {pagePicker} from './navigation';
import {assetIcon,portraitCard,assetPreview} from './asset-ui';
import {operatingReport,shopReport,cashOverview,demandForecast,businessAdvice,contractReport} from './finance.ts';
import {staffedShop} from './employees.ts';
import {truckLimit,truckMinutes,truckFee,products,assortment,suppliers,quote,warehouseUsed,order,expandWarehouse,shopAccepts,shopUsed,distribute,setPrice,setHours,queueProduction,cookingMinutes,supplierRemaining,availableProduct,isOpen,shopNeeds,shopOutOfStock,stockTargets,purchaseNeeds,orderBasket,sum,productCost,recommendedPrice,type Shop} from './commercial.ts';
import {cargoOrder,cancelCargo} from './regional.ts';
import {isCargoCar} from './railway.ts';
import type {State} from './state.ts';
export function commercialPanel(s:State,lang:string,onChange:()=>void,onClose:()=>void,initialShop?:number,initialTab='shops',staffAction?:(id?:number)=>void,navigate?:(route:string)=>void){
 const tr=(id:string,en:string)=>lang==='id'?id:en, pn=(sku:string)=>products[sku]?.name[lang==='id'?0:1]??sku, fmt=(n:number)=>n.toLocaleString(lang==='id'?'id-ID':'en-US');
 const kind:Record<string,[string,string]>={cafe:['Kafe','Cafe'],market:['Minimarket','Market'],restaurant:['Restoran','Restaurant'],bakery:['Toko roti','Bakery'],flower:['Toko bunga','Flower shop'],souvenir:['Suvenir','Souvenir shop'],news:['Kios koran','Newsstand'],vendingDecor:['Mesin otomatis','Vending machine']};
 const shopName=(sh:Shop)=>`${kind[sh.kind][lang==='id'?0:1]} #${sh.id}`;
 const panel=document.createElement('aside');panel.className='rail-panel commerce-panel';const head=document.createElement('div');head.className='rail-head';const title=document.createElement('h2');title.textContent=tr('Bisnis & logistik','Business & logistics');const close=document.createElement('button');close.textContent='✕';close.onclick=onClose;head.append(title,close);const tabs=document.createElement('nav');tabs.className='rail-tabs';const summary=document.createElement('div');summary.className='commerce-summary';const body=document.createElement('div');body.className='game-workspace';const msg=document.createElement('p');msg.setAttribute('role','status');msg.className='rail-note';panel.append(head,tabs,summary,msg,body);
 let tab=initialTab==='needs'?'order':initialTab.split(':')[0],chosen=initialShop??Object.values(s.commerce.shops)[0]?.id, sku='water',supplier='sentana',distributionSku='water',period=7,shopView:'list'|'detail'=initialShop===undefined?'list':'detail',shopSection='products',invFilter='all',selectedSku='water',basket:Record<string,number>={},transport='regular',financeSection=initialTab.split(':')[1]??'summary';
 function button(label:string,action:()=>void){const b=document.createElement('button');b.textContent=label;b.onclick=action;return b;}
 function text(a:string,cls=''){const p=document.createElement('p');p.className=cls;p.textContent=a;body.append(p);}
 function heading(a:string){const h=document.createElement('h3');h.textContent=a;body.append(h);}
 function line(a:string,b:string|number){const row=document.createElement('div');row.className='rail-row';const l=document.createElement('span'),r=document.createElement('strong');l.textContent=a;r.textContent=String(b);row.append(l,r);body.append(row);}
 function label(a:string,control:HTMLElement){const l=document.createElement('label');l.append(document.createTextNode(a),control);body.append(l);}
 function select(opts:[string,string][],value:string,change?:(v:string)=>void){const e=document.createElement('select');for(const [v,n] of opts){const o=document.createElement('option');o.value=v;o.textContent=n;e.append(o);}e.value=value;if(change)e.onchange=()=>change(e.value);return e;}
 function number(value:number,min=0,max=9999){const e=document.createElement('input');e.type='number';e.min=String(min);e.max=String(max);e.step='1';e.value=String(value);return e;}
 function act(ok:boolean){msg.textContent=ok?tr('Perintah berhasil.','Action complete.'):tr('Periksa uang, kapasitas, stok, atau jumlah.','Check funds, capacity, stock or quantity.');if(ok){onChange();render();}}
 const skus=Object.keys(products).filter(k=>!products[k].recipe);
 function inventoryGrid(keys:string[],stock:Record<string,number>,onPick:(k:string)=>void,warning:Record<string,number>={}){const g=document.createElement('div');g.className='supply-grid';for(const k of keys){const b=button('',()=>onPick(k));b.className='supply-slot';b.dataset.empty=String(!(stock[k]??0));b.dataset.warning=String(!!warning[k]);b.setAttribute('aria-pressed',String(selectedSku===k));b.title=pn(k);const img=document.createElement('img');img.src=`./assets/rc10-logistics/${k}.png`;img.alt='';const name=document.createElement('small');name.textContent=pn(k);const q=document.createElement('strong');q.textContent=String(stock[k]??0);b.append(img,name,q);g.append(b);}body.append(g);}
 function shipment(title:string,stops:Parameters<typeof stationRoute>[1],current:number, cancel?:()=>void){
  const card=document.createElement('details');
  card.className='task-detail station-shipment';
  const name=document.createElement('summary');
  name.append(document.createTextNode(title));
  const context=document.createElement('small');
  context.textContent=stops[current]?.detail??stops[current]?.label??'';
  name.append(context);
  card.append(name,stationRoute(tr('Alur pengiriman','Delivery route'),stops,current));
  if(cancel)card.append(button(tr('Batalkan','Cancel'),()=>{
   if(confirm(tr('Batalkan pesanan ini?','Cancel this order?')))cancel();
  }));
  body.append(card);
 }
 function needs(){return purchaseNeeds(s.commerce,s.regional.cargoOrders);}
 function recommend(){basket={...needs()};tab='order';render();}
 // Update the open gallery in place so stock changes never steal focus.
 let refreshShops:(()=>void)|undefined;
 function refresh(){refreshShops?.();const c=s.commerce;summary.textContent=['order','stock','cargo'].includes(tab)
 ?`${tr('Dana','Funds')} ${fmt(s.money)} · ${tr('Gudang','Warehouse')} ${warehouseUsed(c)}/${c.capacity}`
 :'';if((tab==='finance'||tab==='stock'||tab==='shops'&&shopSection==='inventory')&&!panel.contains(document.activeElement)&&!body.querySelector('details[open]'))render();}
 function render(){refreshShops=undefined;const c=s.commerce,scroll=panel.scrollTop;panel.dataset.view=tab;body.replaceChildren();const supply=['order','stock','cargo'].includes(tab);
  tabs.hidden=!supply;
  if(supply)pagePicker(tabs,[['order',tr('Pemasok','Suppliers')],['stock',tr('Gudang','Warehouse')],['cargo',tr('Pengiriman','Deliveries')]],tab,k=>{tab=k;msg.textContent='';panel.scrollTop=0;render();},lang);
  title.textContent=tab==='finance'?tr('Buku kas','Cashbook'):supply?tr('Pasokan','Supplies'):tr('Toko','Shops');
  summary.textContent=['order','stock','cargo'].includes(tab)
 ?`${tr('Dana','Funds')} ${fmt(s.money)} · ${tr('Gudang','Warehouse')} ${warehouseUsed(c)}/${c.capacity}`
 :'';
 if(tab==='shops'){
 const front=topology(s,'passenger');
 const publicTiles=s.progress.architecture?.ticketBoundary?reachable(topology(s),entrance):undefined;
 const shopAccess=(sh:Shop)=>{
  if(!publicTiles)return '';
  const item=s.items.find(i=>i.id===sh.id);
  const cell=item&&serviceCell(item,front);
  if(!cell)return '';
  return publicTiles.has(cell.y*84+cell.x)?tr('Area umum','Public area'):tr('Wajib tiket','Ticket required');
 };
 const shops=Object.values(c.shops);
 const refined=preferences.graphics==='refined';
 if(!shops.length){
  if(refined)body.append(stationPostcard('services',tr('Buka toko pertamamu','Open your first shop'),
   tr('Pilih Pertokoan di menu Bangun. Setelah toko berdiri, atur harga, persediaan, dan jam buka di sini.',
      'Choose Shops under Build. Set prices, stock and opening hours here once your shop is ready.'),
   navigate?[tr('Buka menu Bangun','Open construction'),()=>navigate('build')]:undefined));
  else text(tr('Bangun toko melalui menu konstruksi.','Build a shop using construction tools.'));
  return;
 }
 if(!c.shops[chosen??-1])chosen=shops[0].id;const shopImg=(sh:Shop)=>{const img=document.createElement('img');img.className='shop-preview';img.alt='';const key=`theme${s.progress.level}_${sh.kind}`;const map=assets as Record<string,string>;const found=[key,sh.kind,`build_${sh.kind}`].find(k=>map[k]);if(!found)return undefined;assetPreview(img,found);return img;};
 if(shopView==='list'){
  const gallery=el('div',undefined,'game-directory');
  const banner=el('h3',undefined,'station-scene');
  banner.dataset.scene='services';
  if(refined)body.append(banner);
  const cards=shops.map(sh=>{
   const card=choiceCard(shopName(sh),'',shopImg(sh),false,()=>{
    chosen=sh.id;shopView='detail';shopSection='products';render();
   });
   const copy=card.querySelector('small')!;
   const bar=meter(0,sh.capacity,tr('Kapasitas terpakai','Capacity used'));
   if(refined)card.append(bar);
   gallery.append(card);
   return {sh,card,access:shopAccess(sh),copy,bar};
  });
  const update=()=>{
   let openCount=0;
   for(const {sh,card,access,copy,bar} of cards){
    const open=isOpen(sh,s.minute)&&staffedShop(s,sh.id,s.minute);
    const status=open?tr('Buka','Open'):tr('Tutup','Closed');
    const used=shopUsed(c,sh),empty=shopOutOfStock(sh).length;
    if(open)openCount++;
    const stock=refined?tr('kapasitas','capacity'):tr('stok','stock');
    const info=(access?access+' · ':'')+status+' · '+used+'/'+sh.capacity+' '+stock+
     (empty?' · '+tr('Stok habis','Stockout'):'');
    if(copy.textContent!==info)copy.textContent=info;
    if(refined){
     bar.value=used;
     card.dataset.status=empty?'empty':open?'open':'closed';
    }
   }
   banner.textContent=tr(openCount+' dari '+shops.length+' toko buka',openCount+' of '+shops.length+' shops open');
  };
  if(refined)refreshShops=update;
  update();
  body.append(gallery);
  return;
 }
 const sh=c.shops[chosen!];if(staffAction)body.append(button(tr('Staff toko','Shop staff'),()=>staffAction(sh.id)));body.append(button(tr('‹ Semua toko','‹ All shops'),()=>{shopView='list';render();}));const profile=document.createElement('div');profile.className='game-profile';const hero=document.createElement('div');hero.className='game-profile-head';const im=shopImg(sh);if(im)hero.append(im);const title=document.createElement('h3');title.textContent=shopName(sh);hero.append(title);
 const access=shopAccess(sh);
 if(access){const label=document.createElement('small');label.textContent=access;hero.append(label);}
 profile.append(hero);const stats=document.createElement('div');stats.className='game-kpis';stats.append(tile(tr('Status','Status'),isOpen(sh,s.minute)&&staffedShop(s,sh.id,s.minute)?tr('Buka','Open'):tr('Tutup','Closed')),tile(tr('Pendapatan total','Lifetime revenue'),fmt(sh.revenue)),tile(tr('Stok','Stock'),`${shopUsed(c,sh)}/${sh.capacity}`),tile(tr('Penjualan','Sales'),fmt(sh.sales)));profile.append(stats,meter(shopUsed(c,sh),sh.capacity,tr('Kapasitas toko','Shop capacity')));body.append(profile);const sections=document.createElement('div');sections.className='game-segments';for(const [k,n] of [['products',tr('Produk','Products')],['inventory',tr('Inventori','Inventory')],['settings',tr('Operasional','Operations')],['stats',tr('Keuangan','Finance')]]){const b=button(n,()=>{shopSection=k;render();});b.setAttribute('aria-pressed',String(k===shopSection));sections.append(b);}body.append(sections);if(shopSection==='inventory'){const targets=stockTargets(sh),n=shopNeeds(c,sh);inventoryGrid(Object.keys(targets),sh.stock,k=>{selectedSku=k;render();},n);if(targets[selectedSku]!==undefined){line(pn(selectedSku),`${sh.stock[selectedSku]??0}/${targets[selectedSku]}`);line(tr('Dalam pengiriman','In delivery'),c.deliveries.filter(d=>d.shop===sh.id&&d.sku===selectedSku).reduce((a,d)=>a+d.qty,0));}text(tr('Stok diminta otomatis saat mencapai 30% target.','Stock is requested automatically at 30% of target.'));if(Object.keys(n).length)body.append(button(tr('Lihat kebutuhan pembelian','View purchase needs'),recommend));}else if(shopSection==='settings'){if(sh.kind==='vendingDecor'){text(tr('Layanan mandiri, tanpa kasir. Stok dikirim dari gudang.','Self-service, no cashier. Stock is delivered from warehouse.'));const item=s.items.find(i=>i.id===sh.id);if(item)label(tr('Tampilan mesin','Machine appearance'),select([['0',tr('Minuman','Drinks')],['1',tr('Camilan','Snacks')]],String(item.variant??0),v=>{item.variant=Number(v);onChange();render();}));}const open=number(sh.open,0,23),closeAt=number(sh.close,0,24);label(tr('Buka (jam)','Open (hour)'),open);label(tr('Tutup (jam)','Close (hour)'),closeAt);body.append(button(tr('Simpan jam','Save hours'),()=>act(setHours(s,sh.id,Number(open.value),Number(closeAt.value)))));if(assortment[sh.kind].some(k=>products[k].recipe)){label(tr('Produksi','Production'),select([['order',tr('Sesuai pesanan','On demand')],['batch',tr('Persediaan manual','Manual batch')]],sh.mode,v=>{sh.mode=v==='batch'?'batch':'order';onChange();render();}));}
}else if(shopSection==='stats'){line(tr('Penjualan / stok habis','Sales / stockout'),`${sh.sales} / ${sh.failed}`);label(tr('Periode','Period'),select([['1',tr('Hari ini','Today')],['7',tr('7 hari','7 days')],['30',tr('30 hari','30 days')]],String(period),v=>{period=Number(v);render();}));const report=shopReport(s,sh.id,period);const cards=document.createElement('div');cards.className='game-kpis';cards.append(tile(tr('Penjualan','Revenue'),fmt(report.sales)),tile(tr('Margin langsung','Direct contribution'),fmt(Math.round(report.net))));body.append(cards);line(tr('Harga pokok & kehilangan stok','Stock cost & write-offs'),fmt(Math.round(report.cost)));line(tr('Gaji teralokasi','Assigned wages'),fmt(report.wages));line(tr('Utilitas teralokasi','Assigned utilities'),fmt(report.utilities));line(tr('Estimasi pajak','Estimated tax'),fmt(report.tax));text(tr('Belum termasuk biaya bersama dan pegawai tanpa penugasan tetap.','Excludes shared costs and staff without fixed assignment.'));heading(tr('Produk terlaris','Best sellers'));for(const [k,q] of Object.entries(report.sold).sort((a,b)=>b[1]-a[1]))line(pn(k),q);line(tr('Produk selesai dimasak','Cooked items'),sh.produced??0);for(const j of sh.production??[])line(`${pn(j.sku)} ×${j.remaining}`,`${Math.floor(j.progress)}/${cookingMinutes[j.sku]} min`);}else{heading(tr('Produk & harga','Products & prices'));for(const k of assortment[sh.kind]){const section=document.createElement('details');section.className='product-detail';const title=document.createElement('summary');title.textContent=`${pn(k)} · ${fmt(sh.prices[k])} · ${sh.stock[k]??0} ${tr('stok','stock')}`;section.append(title);const marker=body.children.length;const p=products[k],price=number(sh.prices[k],1);line(pn(k),`${sh.stock[k]??0} · ${availableProduct(sh,k)?tr('Tersedia','Available'):tr('Habis','Out of stock')}`);label(tr('Harga jual','Sale price'),price);line(tr('Harga pokok per unit','Unit cost'),fmt(Math.round(productCost(sh,k)*100)/100));line(tr('Harga rekomendasi','Suggested price'),recommendedPrice(sh,k));body.append(button(tr('Isi harga rekomendasi','Fill suggested price'),()=>{price.value=String(recommendedPrice(sh,k));}),button(tr('Terapkan harga','Apply price'),()=>act(setPrice(s,sh.id,k,Number(price.value)))));if(p.recipe){text(Object.entries(p.recipe).map(([r,q])=>`${pn(r)} ×${q} (${sh.stock[r]??0})`).join(' · '));const qty=number(1,1,60);label(tr('Jumlah produksi','Batch quantity'),qty);body.append(button(tr('Antrekan produksi','Queue production'),()=>act(queueProduction(s,sh.id,k,Number(qty.value)))));}while(body.children.length>marker)section.append(body.children[marker]);body.append(section);}}
 }else if(tab==='order'){
  const needed=needs();
  const cities=[...new Set(s.rail.services.filter(v=>v.enabled&&v.owner==='owned'&&!v.pass&&allowsCargo(v)).map(v=>v.from))];
  const road=transport==='truck';
  if(!road&&transport!=='regular'&&!cities.includes(transport))transport='regular';
  const retail=road||transport==='regular';
  label(tr('Pengiriman','Delivery'),select([
   ['regular',tr('Reguler · 06:00','Regular · 06:00')],
   ['truck',tr(`Truk · ${truckMinutes} mnt · +◉ ${truckFee}/unit`,`Truck · ${truckMinutes} min · +◉ ${truckFee}/unit`)],
   ...cities.map(city=>[city,tr('Kereta pribadi · ','Owned freight · ')+city] as [string,string]),
  ],transport,v=>{transport=v;render();}));
  if(retail)label(tr('Pemasok','Supplier'),select(suppliers.map(x=>[x.id,x.name]),supplier,v=>{supplier=v;render();}));
  else text(tr('Barang akan dibawa oleh kereta pribadi dari kota pilihan.','An owned freight train from the selected city will carry the order.'));

  const price=(key:string)=>retail?quote(supplier,key,s.minute)+(road?truckFee:0):Math.max(1,Math.round(quote('sentana',key,s.minute)*.85));
  const maxQty=()=>Math.max(0,Math.min(c.capacity-warehouseUsed(c),road?truckLimit:Infinity,retail?supplierRemaining(c,supplier):Number.MAX_SAFE_INTEGER));
  const maximum=road?truckLimit:retail?c.capacity:120;
  if(road)text(tr('Maksimal 30 unit per truk. Ongkir sudah termasuk. Sopir langsung membongkar di gudang.','30 units per truck. Price includes freight and unloading at the warehouse.'));
  const quick=document.createElement('details');
  quick.className='task-detail';
  const quickTitle=document.createElement('summary');
  quickTitle.textContent=tr('Isi dari kebutuhan toko','Fill from shop needs');
  quick.append(quickTitle,button(tr('Isi semua kebutuhan','Fill all needs'),()=>{basket={...needed};render();}),
   button(tr('Sesuaikan dengan dana & ruang','Fit budget & capacity'),()=>{
    const urgent=new Set(Object.values(c.shops).filter(sh=>sh.open!==sh.close).flatMap(shopOutOfStock));
    let space=maxQty(),cash=s.money;
    basket={};
    for(const key of Object.keys(needed).sort((a,b)=>Number(urgent.has(b))-Number(urgent.has(a)))){
     const q=Math.min(needed[key],space,Math.floor(cash/price(key)),maximum);
     if(q>0){basket[key]=q;space-=q;cash-=q*price(key);}
    }
    render();
   }));
  if(Object.keys(needed).length)body.append(quick);
  const keys=[...skus].sort((a,b)=>Number(!!needed[b])-Number(!!needed[a])||pn(a).localeCompare(pn(b)));
  const product=select(keys.map(key=>[key,pn(key)]),sku);
  const qty=number(basket[sku]??0,0,maximum);
  const itemInfo=document.createElement('small');
  label(tr('Barang','Product'),product);
  label(tr('Jumlah dalam keranjang','Quantity in basket'),qty);
  body.append(itemInfo);
  const cart=document.createElement('div');
  heading(tr('Keranjang','Basket'));
  const totalLine=document.createElement('p');
  totalLine.className='supply-total';
  const buy=button(tr('Konfirmasi pembelian','Confirm purchase'),()=>{
   const lines=Object.entries(basket).filter(([,qty])=>qty>0).map(([sku,qty])=>({supplier,sku,qty}));
   if(!lines.length)return;
   let ok=false;
   if(retail)ok=orderBasket(s,lines,road);
   else{
    const copy=structuredClone(s);
    ok=lines.every(l=>cargoOrder(copy,transport,l.sku,l.qty));
    if(ok){s.money=copy.money;Object.assign(s.commerce,copy.commerce);Object.assign(s.regional,copy.regional);}
   }
   if(ok){basket={};tab='cargo';panel.scrollTop=0;}
   act(ok);
  });
  buy.className='game-primary';
  function chooseProduct(value:string){
   sku=value;
   product.value=sku;
   qty.value=String(basket[sku]??0);
   itemInfo.textContent=tr(`◉ ${price(sku)} per unit`,`◉ ${price(sku)} per unit`)+(needed[sku]?tr(` · kurang ${needed[sku]}`,` · need ${needed[sku]}`):'');
  }
  function updateCart(){
   cart.replaceChildren();
   const lines=Object.entries(basket).filter(([,q])=>q>0);
   for(const [key,q] of lines){
    const row=button(`${pn(key)} ×${q} · ◉ ${fmt(q*price(key))}`,()=>{chooseProduct(key);qty.focus();});
    row.className='contract-list-row';
    cart.append(row);
   }
   if(!lines.length)cart.textContent=tr('Pilih barang dan isi jumlahnya.','Choose a product and enter a quantity.');
   const units=sum(basket),cost=lines.reduce((a,[key,q])=>a+q*price(key),0);
   totalLine.textContent=`${units} ${tr('unit','units')} · ◉ ${fmt(cost)} · ${tr('Ruang tersedia','Free capacity')} ${maxQty()}`;
   buy.disabled=!units||units>maxQty()||cost>s.money||lines.some(([,q])=>q>maximum);
  }
  product.onchange=()=>chooseProduct(product.value);
  qty.oninput=()=>{
   basket[sku]=Math.max(0,Math.floor(qty.valueAsNumber||0));
   updateCart();
  };
  chooseProduct(sku);
  body.append(cart,totalLine,buy);
  updateCart();
 }else if(tab==='cargo'){
  body.append(button(tr('Buat pesanan','New order'),()=>{tab='order';panel.scrollTop=0;render();}));
  heading(tr('Pesanan dalam perjalanan','Incoming orders'));
  for(const o of c.orders){
  const moving=o.trip!==undefined;
  shipment(`${pn(o.sku)} ×${o.qty}`,[
   {label:suppliers.find(x=>x.id===o.supplier)?.name??tr('Pemasok','Supplier'),icon:'bag',detail:o.road?tr('Truk dalam perjalanan','Truck en route'):moving?tr('Kereta menuju stasiun','Train approaching'):tr('Menunggu angkutan','Awaiting transport')},
   {label:tr('Gudang','Warehouse'),icon:'shop',detail:moving?tr('Akan dibongkar','To be unloaded'):`${tr('Hari','Day')} ${Math.floor(o.due/1440)+1} · ${[Math.floor(o.due/60)%24,o.due%60].map(n=>String(n).padStart(2,'0')).join(':')}`},
  ],0);
 }
 for(const o of s.regional.cargoOrders)shipment(`${pn(o.sku)} ×${o.qty}`,[
  {label:o.city,icon:'train',detail:tr('Menunggu kereta pribadi','Awaiting owned train')},
  {label:tr('Gudang','Warehouse'),icon:'shop'},
 ],0,()=>act(cancelCargo(s,o.id)));
 if(!c.orders.length&&!s.regional.cargoOrders.length)text(tr('Tidak ada pesanan aktif.','No active orders.'));
  heading(tr('Manifest kontrak mitra','Partner contract manifests'));
  const manifests=[...(s.regional.manifests??[])].slice(-8).reverse();
  if(!manifests.length)text(tr('Manifest muncul saat kereta kontrak barang tiba.','Manifests appear when contract freight trains arrive.'));
  for(const m of manifests){
   const phase={
    handled:tr('Selesai','Handled'),missed:tr('Tidak terpenuhi','Not fulfilled'),
    loading:tr('Memuat dari gudang','Loading from warehouse'),unloading:tr('Membongkar di peron','Unloading at platform'),
   }[m.status];
   const entry=document.createElement('details');
   entry.className='task-detail';
   const title=document.createElement('summary');
   title.textContent=`${m.sku?pn(m.sku):m.kind} ×${m.units} · ${phase}`;
   const detail=document.createElement('p');
   detail.textContent=m.status==='loading'||m.status==='unloading'?tr(`Sisa ${Math.max(0,m.completesAt-s.minute)} menit`,`${Math.max(0,m.completesAt-s.minute)} minutes left`):phase;
   entry.append(title,detail);
   if(navigate)entry.append(button(tr('Lihat kontrak','View contract'),()=>navigate(`region:contract:${m.contractId}`)));
   body.append(entry);
  }
  if(navigate)body.append(button(tr('Lihat peron','View platforms'),()=>navigate('rail:infra')));
  body.append(button(tr('Segarkan status','Refresh status'),render));

 }else if(tab==='stock'){if(staffAction)body.append(button(tr('Staff gudang','Warehouse staff'),()=>staffAction()));const n=needs();const req=Object.values(c.shops).reduce<Record<string,number>>((a,sh)=>{for(const [k,q] of Object.entries(shopNeeds(c,sh)))a[k]=(a[k]??0)+q;return a;},{});const kpis=document.createElement('div');kpis.className='game-kpis';kpis.append(tile(tr('Stok fisik','Physical stock'),String(sum(c.warehouse))),tile(tr('Dicadangkan & masuk','Reserved & incoming'),String(warehouseUsed(c)-sum(c.warehouse))));body.append(kpis,meter(warehouseUsed(c),c.capacity,tr('Kapasitas','Capacity')));heading(pn(selectedSku));
 const ordered=c.orders.reduce((qty,o)=>qty+(o.sku===selectedSku?o.qty:0),0)
  +s.regional.cargoOrders.reduce((qty,o)=>qty+(o.sku===selectedSku?o.qty:0),0);
 const toShops=c.deliveries.reduce((qty,d)=>qty+(d.sku===selectedSku?d.qty:0),0);
 const onShelves=Object.values(c.shops).reduce((qty,shop)=>qty+(shop.stock[selectedSku]??0),0);
 body.append(stationRoute(tr('Ringkasan arus stok','Stock flow summary'),[
  {label:tr('Pemasok','Suppliers'),icon:'bag',detail:`${fmt(ordered)} ${tr('dipesan','ordered')}`},
  {label:tr('Gudang','Warehouse'),icon:'shop',detail:`${fmt(c.warehouse[selectedSku]??0)} ${tr('tersedia','in stock')}`,highlight:true},
  {label:tr('Toko','Shops'),icon:'shop',detail:toShops?`${fmt(toShops)} ${tr('dalam pengiriman','in delivery')}`:`${fmt(onShelves)} ${tr('di rak','on shelves')}`},
 ]));line(tr('Kapasitas','Capacity'),`${warehouseUsed(c)}/${c.capacity}`);body.append(button(`${tr('Perbesar +100','Expand +100')} · ${fmt(500+Math.floor((c.capacity-300)/100)*150)}`,()=>act(expandWarehouse(s))),button(tr('Pesan kebutuhan','Order needs'),recommend));const filters=document.createElement('div');filters.className='game-segments';for(const [k,v] of [['all',tr('Semua','All')],['low',tr('Kurang','Needed')],['empty',tr('Habis','Empty')]]){const b=button(v,()=>{invFilter=k;render();});b.setAttribute('aria-pressed',String(invFilter===k));filters.append(b);}body.append(filters);inventoryGrid(skus.filter(k=>invFilter==='all'||invFilter==='low'&&!!n[k]||invFilter==='empty'&&!(c.warehouse[k]??0)),c.warehouse,k=>{selectedSku=k;render();},n);line(tr('Permintaan belum dipenuhi','Unfilled requests'),req[selectedSku]??0);line(tr('Perlu dibeli','Need to purchase'),n[selectedSku]??0);body.append(button(tr('Beli barang ini','Buy this item'),()=>{basket={[selectedSku]:Math.max(1,n[selectedSku]??1)};tab='order';render();}));heading(tr('Bongkar muat','Unloading'));for(const d of c.unloads??[])shipment(`${pn(d.sku)} ×${d.qty}`,[
  {label:tr('Peron barang','Freight platform'),icon:'platform',detail:d.picked?undefined:d.carrier?tr('Petugas menuju peron','Porter approaching'):tr('Menunggu petugas','Waiting for porter')},
  {label:tr('Gudang','Warehouse'),icon:'shop',detail:d.picked?tr('Sedang diantar','In delivery'):undefined},
 ],d.picked?1:0);
 heading(tr('Distribusi otomatis','Automatic distribution'));
 const groups=new Map<number,typeof c.deliveries>();
 for(const d of c.deliveries){const k=d.batch??d.id;groups.set(k,[...(groups.get(k)??[]),d]);}
 for(const g of groups.values()){
  const batch=g[0],shop=c.shops[batch.shop];
  shipment(g.map(d=>`${pn(d.sku)} ×${d.qty}`).join(', '),[
   {label:tr('Gudang','Warehouse'),icon:'bag',detail:batch.picked?undefined:batch.carrier?tr('Petugas menuju gudang','Porter approaching'):tr('Menunggu petugas','Waiting for porter')},
   {label:shop?shopName(shop):`${tr('Toko','Shop')} #${batch.shop}`,icon:'shop',detail:batch.picked?tr('Sedang diantar','In delivery'):undefined},
  ],batch.picked?1:0);
 }
 if(!groups.size&&!c.unloads?.length)text(tr('Tidak ada pekerjaan logistik aktif.','No active logistics jobs.'));if(!s.staff.employees.some(e=>e.role==='porter'&&e.active))text(tr('Rekrut petugas logistik agar barang dapat dipindahkan.','Hire porters to move goods.'));if(navigate)body.append(button(tr('Kelola peron','Manage platforms'),()=>navigate('rail:infra')));
 }else{const sections=document.createElement('div');sections.className='game-segments';for(const [k,n] of [['summary',tr('Laba-rugi','Profit & loss')],['contracts',tr('Kontrak','Contracts')],['cash',tr('Arus kas','Cash flow')],['bank',tr('Aset & bank','Assets & bank')],['forecast',tr('Prakiraan','Forecast')]]){const b=button(n,()=>{financeSection=k;render();});b.setAttribute('aria-pressed',String(financeSection===k));sections.append(b);}body.append(sections);const cash=cashOverview(s,period);if(cash.restricted)text(tr('Saldo negatif: pembelian dan investasi baru dibatasi. Operasional tetap berjalan.','Negative cash: new purchases and investments restricted. Operations continue.'),'rail-note');if(financeSection==='cash'||financeSection==='bank'){if(financeSection==='cash'){label(tr('Periode','Period'),select([['1',tr('Hari ini','Today')],['7',tr('7 hari','7 days')],['30',tr('30 hari','30 days')],['0',tr('Keseluruhan','Lifetime')]],String(period),v=>{period=Number(v);render();}));line(tr('Kas masuk tercatat','Recorded inflows'),fmt(cash.income));line(tr('Kas keluar tercatat','Recorded outflows'),fmt(cash.expense));line(tr('Arus kas bersih','Net cash flow'),fmt(cash.net));const current=Math.floor(s.minute/1440)+1,rows=c.ledger.filter(r=>r.day<=current&&(!period||r.day>current-period));line(tr('Termasuk pembelian persediaan (neto)','Includes net inventory purchases'),fmt(rows.reduce((n,r)=>n+r.procurement,0)));line(tr('Termasuk investasi gudang','Includes warehouse investment'),fmt(rows.reduce((n,r)=>n+r.upgrade,0)));text(tr('Termasuk investasi dan pembiayaan; bukan laba usaha.','Includes investment and financing; not operating profit.'));}line(tr('Saldo kas','Cash balance'),fmt(cash.cash));line(tr('Nilai persediaan termasuk dalam perjalanan','Inventory value including in transit'),fmt(Math.round(cash.inventory)));line(tr('Utang bank','Bank debt'),fmt(cash.debt));line(tr('Limit pinjaman','Loan limit'),fmt(cash.limit));if(financeSection==='bank'){
  heading(tr('Pinjaman','Loans'));
  for(const [i,plan] of [...loanPlans.entries()].sort((a,b)=>a[1].principal-b[1].principal)){
   const option=button(tr(`Pinjam ${fmt(plan.principal)} · angsuran ${fmt(plan.installment)}`,`Borrow ${fmt(plan.principal)} · installment ${fmt(plan.installment)}`),()=>{
    if(confirm(tr(`Total pengembalian ${fmt(plan.total)}. Ambil pinjaman?`,`Total repayment ${fmt(plan.total)}. Take this loan?`)))act(borrow(s,i));
   });
   option.disabled=cash.debt>0||plan.principal>cash.limit;
   body.append(option);
  }
  if(cash.debt>0){
   const amount=Math.min(cash.debt,Math.max(0,Math.floor(cash.cash)),1000);
   const pay=button(tr(`Bayar ekstra ${fmt(amount)}`,`Extra repayment ${fmt(amount)}`),()=>act(repay(s,amount)));
   pay.disabled=amount<=0;
   body.append(pay);
  }
 }else body.append(button(tr('Aset & bank','Assets & bank'),()=>{financeSection='bank';render();}));
 return;}if(financeSection==='contracts'){label(tr('Periode','Period'),select([['7',tr('7 hari','7 days')],['30',tr('30 hari','30 days')],['0',tr('Keseluruhan','Lifetime')]],String(period),v=>{period=Number(v);render();}));heading(tr('Kontribusi kontrak','Contract contribution'));const reports=contractReport(s,period);if(!reports.length)text(tr('Belum ada kontrak. Terima penawaran operator untuk memulai layanan.','No contracts yet. Accept an operator offer to begin service.'));for(const r of reports){const card=document.createElement('article');card.className='game-profile';const title=document.createElement('strong');title.textContent=r.operator+' · '+r.route;const status=document.createElement('small');status.textContent=r.status;const kpis=document.createElement('div');kpis.className='game-kpis';kpis.append(tile(tr('Pendapatan','Income'),fmt(Math.round(r.income))),tile(tr('Biaya & penalti','Costs & penalties'),fmt(Math.round(r.cost))),tile(tr('Kontribusi','Contribution'),fmt(Math.round(r.net))));const detail=document.createElement('p');detail.textContent=`${r.completed} ${tr('perjalanan selesai','trips completed')} · ${r.missed} ${tr('terlewat','missed')} · ${r.onTime} ${tr('tepat waktu','on time')}${r.category==='freight'?` · ${r.handledUnits} ${tr('unit barang tertangani','cargo units handled')}`:''}`;card.append(title,status,kpis,detail);if(navigate)card.append(button(tr('Lihat kontrak','View contract'),()=>navigate(`region:contract:${r.id}`)));body.append(card);}text(tr('Periode memakai catatan perjalanan harian. Riwayat lama yang tidak memiliki pemisahan kontrak tetap ditampilkan sebagai total kontrak.','The selected period uses daily trip records. Legacy history without contract-level splits is shown as contract totals.'));return;}if(financeSection==='forecast'){heading(tr('Prakiraan tujuh hari berikutnya','Next seven days forecast'));for(const r of demandForecast(s)){line(`${tr('Hari','Day')} ${r.day}`,`${r.total} ${tr('calon penumpang','potential passengers')}`);if(r.event)text(`${r.event.cities.join(', ')} · ×${r.event.multiplier}`);for(const [city,n] of Object.entries(r.destinations).sort((a,b)=>b[1]-a[1]))line(city,n);}text(tr('Proyeksi dari jadwal, tarif, jam sibuk, dan kondisi regional saat ini; bukan jaminan.','Projection based on schedules, fares, peak hours and current regional conditions; not guaranteed.'));return;}heading(tr('Catatan manajer','Manager notes'));for(const a of businessAdvice(s)){if(a.kind==='shop'&&a.id!==undefined)body.append(button(`${tr('Toko merugi (biaya langsung)','Shop loss (direct costs)')} #${a.id}: ${fmt(Math.round(a.value))}`,()=>{chosen=a.id!;tab='shops';shopView='detail';shopSection='stats';render();}));else if(a.kind==='stock')body.append(button(tr('Periksa kebutuhan stok','Review stock needs'),recommend));else if(a.kind==='queue')text(tr('Antrean loket panjang: ','Long ticket queue: ')+a.value);else if(a.kind==='demand')body.append(button(tr('Lihat prakiraan regional','View regional forecast'),()=>{financeSection='forecast';render();}));else if(a.kind==='contract')body.append(button(tr('Periksa risiko kontrak','Review contract risks'),()=>{financeSection='contracts';render();}));else if(a.kind==='cash')text(tr('Saldo kas negatif: tunda pembelian dan periksa kontrak yang berisiko.','Negative cash: pause purchases and review risky contracts.'));}label(tr('Periode','Period'),select([['1',tr('Hari ini','Today')],['7',tr('7 hari','7 days')],['30',tr('30 hari','30 days')],['0',tr('Keseluruhan','Lifetime')]],String(period),v=>{period=Number(v);render();}));const dashboard=reportSummary(s,period);const kpis=document.createElement('div');kpis.className='game-kpis finance-kpis';kpis.append(tile(tr('Pendapatan','Income'),fmt(dashboard.income)),tile(tr('Biaya operasional','Operating costs'),fmt(Math.round(dashboard.expense))),tile(tr('Hasil operasional','Operating result'),fmt(Math.round(dashboard.net))));body.append(kpis);heading(tr('Tren operasional','Operating trend'));if(!dashboard.rows.length)text(tr('Belum ada transaksi tercatat pada periode ini.','No tracked transactions in this period.'));else{const chart=document.createElement('div');chart.className='game-finance-chart';const max=Math.max(1,...dashboard.rows.slice(-30).map(r=>Math.max(r.income,r.expenses)));for(const r of dashboard.rows.slice(-30)){const col=document.createElement('div');col.className='finance-day';const bars=document.createElement('div');bars.className='finance-columns';for(const [v,cls] of [[r.income,'income'],[r.expenses,'expense']] as const){const bar=document.createElement('span');bar.className=cls;bar.style.height=`${Math.max(0,v/max*100)}%`;bar.title=`${cls==='income'?tr('Pendapatan','Income'):tr('Biaya','Costs')}: ${fmt(v)}`;bars.append(bar);}const day=document.createElement('small');day.textContent=String(r.day);col.setAttribute('aria-label',`${tr('Hari','Day')} ${r.day}: ${fmt(r.income)} / ${fmt(r.expenses)}`);col.append(bars,day);chart.append(col);}body.append(chart);text(tr('Hijau: pendapatan · Jingga: biaya','Green: income · Orange: costs'),'chart-legend');}const detailStart=body.children.length;const current=Math.floor(s.minute/1440)+1,rows=c.ledger.filter(d=>period===0||d.day>current-period),sum=(k:'sales'|'procurement'|'upgrade'|'units'|'missed')=>rows.reduce((n,d)=>n+d[k],0);line(tr('Penjualan toko','Shop sales'),fmt(sum('sales')));line(tr('Pembelian stok','Stock purchases'),fmt(sum('procurement')));line(tr('Perluasan gudang','Warehouse upgrades'),fmt(sum('upgrade')));line(tr('Arus kas bisnis (bukan laba)','Business cash flow (not profit)'),fmt(sum('sales')-sum('procurement')-sum('upgrade')));line(tr('Unit terjual','Units sold'),sum('units'));line(tr('Gagal karena stok','Stockouts'),sum('missed'));heading(tr('Estimasi hasil operasional (data tercatat)','Estimated operating result (tracked data)'));text(tr('Pencatatan rinci sejak hari ','Detailed tracking since day ')+String(Math.floor((c.reportingSince??s.minute)/1440)+1));const rep=operatingReport(s,period);const total=(k:keyof typeof rep[number])=>rep.reduce((n,r)=>n+r[k],0);for(const [k,labelId,labelEn] of [['sales','Penjualan','Shop sales'],['cost','Harga pokok & penghapusan stok','Stock cost & write-offs'],['tickets','Tiket','Tickets'],['fees','Kontrak','Contracts'],['transit','Hak lintas','Track access fees'],['toilet','Toilet','Restroom'],['facilities','Layanan stasiun','Station services'],['rail','Biaya kereta','Rail costs'],['wages','Gaji','Wages'],['utilities','Utilitas','Utilities'],['tax','Pajak','Tax'],['net','Hasil operasional','Operating result']] as const)line(tr(labelId,labelEn),fmt(Math.round(total(k))));text(tr('Harga pokok aktual rata-rata tertimbang sejak pembaruan ini; stok dan laporan lama memakai estimasi katalog. Hasil operasional tidak mencakup investasi, penyusutan, atau bunga pinjaman.','Moving weighted-average purchase costs since this update; legacy stock and reports use catalog estimates. Operating result excludes investment, depreciation and loan interest.'));takeAfter(body,detailStart,tr('Rincian keuangan & metode perhitungan','Financial breakdown & accounting method'));const historyStart=body.children.length;heading(tr('Riwayat harian','Daily history'));for(const d of [...rows].reverse().slice(0,30))line(`${tr('Hari','Day')} ${d.day}`,`${fmt(d.sales)} / −${fmt(d.procurement+d.upgrade)}`);takeAfter(body,historyStart,tr('Riwayat transaksi','Transaction history'));const totalsStart=body.children.length;heading(tr('Kereta · keseluruhan','Railway · lifetime'));line(tr('Tiket sendiri','Owned tickets'),fmt(s.passengers.ticketRevenue));line(tr('Kontrak','Contracts'),fmt(s.rail.fees));line(tr('Hak lintas','Track access fees'),fmt(s.rail.traffic?.income??0));line(tr('Operasional kereta','Rail operating costs'),fmt(s.rail.operating));heading(tr('Produk terlaris · keseluruhan','Best sellers · lifetime'));for(const [sku,q] of Object.entries(c.sold).sort((a,b)=>b[1]-a[1]))line(pn(sku),q);heading(tr('Pegawai & utilitas · keseluruhan','Staff & utilities · lifetime'));line(tr('Gaji','Wages'),fmt(s.staff.wages));line(tr('Utilitas','Utilities'),fmt(s.staff.utilities));line(tr('Toilet','Restroom'),fmt(s.staff.toiletRevenue));text(tr('Arus kas bisnis di atas belum mencakup seluruh biaya stasiun, pajak, atau nilai persediaan.','Business cash flow above excludes total station costs, tax and inventory valuation.'));takeAfter(body,totalsStart,tr('Statistik keseluruhan','Lifetime statistics'));}
 panel.scrollTop=scroll;body.append(button(tr('Segarkan data','Refresh data'),render));}
 if(initialTab==='needs')basket={...needs()};render();return {panel,refresh,select(id:number){chosen=id;tab='shops';shopView='detail';shopSection='products';render();}};
}
