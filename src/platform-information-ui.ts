import {platformNoticeTime,type PlatformNotice} from './platform-information.ts';

export function drawPlatformNotices(panel:HTMLElement,rows:readonly PlatformNotice[],minute:number,lang:string){
 const tr=(id:string,en:string)=>lang==='id'?id:en;
 const phases={
  scheduled:tr('Dijadwalkan','Scheduled'),
  waiting:tr('Menunggu jalur','Waiting for track'),
  entering:tr('Kereta masuk','Arriving'),
  stopped:tr('Kereta berhenti','At platform'),
 };
 const copy=rows.map(row=>[
  platformNoticeTime(row.arrival,minute),row.destination,row.platform?tr('Peron '+row.platform,'Platform '+row.platform):'—',
  phases[row.phase],
 ]);
 const signature=JSON.stringify(copy);
 if(signature===panel.dataset.rows)return;
 panel.dataset.rows=signature;
 panel.replaceChildren();
 if(!rows.length){
  const empty=document.createElement('p');
  empty.textContent=tr('Belum ada kereta penumpang dalam daftar.','No passenger trains are listed.');
  panel.append(empty);
  return;
 }
 const table=document.createElement('table');
 table.className='platform-info-table';
 const head=table.createTHead().insertRow();
 for(const label of [tr('Tiba','Arrival'),tr('Tujuan','Destination'),tr('Peron','Platform'),tr('Status','Status')]){
  const cell=document.createElement('th');
  cell.scope='col';
  cell.textContent=label;
  head.append(cell);
 }
 const body=table.createTBody();
 for(const row of copy){
  const tr=body.insertRow();
  for(const value of row)tr.insertCell().textContent=value;
 }
 panel.append(table);
}
