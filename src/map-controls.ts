import {action} from './presentation-ui';
type Tr=(id:string,en:string)=>string;

export function collapsible(panel:HTMLElement,tr:Tr){
 const head=panel.querySelector<HTMLElement>('.rail-head');
 if(!head||head.querySelector('.fold-panel'))return;
 let top=0;
 const toggle=action('−',()=>{
  if(!panel.classList.contains('folded'))top=panel.scrollTop;
  const folded=panel.classList.toggle('folded');
  panel.scrollTop=folded?0:top;
  label();
 },'fold-panel');
 function label(){
  const folded=panel.classList.contains('folded');
  toggle.textContent=folded?'＋':'−';
  toggle.title=folded?tr('Buka kembali','Restore panel'):tr('Kecilkan panel','Minimise panel');
  toggle.setAttribute('aria-expanded',String(!folded));
  toggle.setAttribute('aria-label',toggle.title);
 }
 label();
 head.append(toggle);
}
