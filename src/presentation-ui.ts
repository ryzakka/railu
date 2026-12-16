export const el=<K extends keyof HTMLElementTagNameMap>(tag:K,text?:string,cls?:string)=>{const node=document.createElement(tag);if(text!==undefined)node.textContent=text;if(cls)node.className=cls;return node;};
export function action(text:string,fn:()=>void,cls=''){const b=el('button',text,cls);b.type='button';b.onclick=fn;return b;}
export function tile(label:string,value:string,sub?:string){const box=el('div',undefined,'game-kpi');box.append(el('span',label),el('strong',value));if(sub)box.append(el('small',sub));return box;}
export function meter(value:number,max:number,label:string){const p=el('progress');p.className='game-meter';p.max=Math.max(1,max);p.value=Math.max(0,Math.min(p.max,value));p.setAttribute('aria-label',label);return p;}
export function choiceCard(title:string,subtitle:string,img:HTMLElement|undefined,selected:boolean,fn:()=>void){const b=action('',fn,'game-choice');b.setAttribute('aria-pressed',String(selected));if(img)b.append(img);const text=el('span',undefined,'game-choice-copy');text.append(el('strong',title),el('small',subtitle));b.append(text);return b;}
export function fold(title:string,nodes:Node[],open=false){const d=el('details',undefined,'task-detail');d.open=open;d.append(el('summary',title),...nodes);return d;}
export function takeAfter(parent:HTMLElement,offset:number,title:string,open=false){const nodes=Array.from(parent.children).slice(offset);const d=fold(title,nodes,open);parent.append(d);return d;}

// The illustrated panel shares its layout with the empty timetable. All
// instructions remain readable even if the background image is unavailable.
export function stationPostcard(scene:'services'|'passengers'|'operations',title:string,copy:string,link?:[string,()=>void]){
 const card=el('article',undefined,'rail-invitation');
 card.dataset.scene=scene;
 card.append(el('h3',title),el('p',copy));
 if(link)card.append(action(...link,'game-primary'));
 return card;
}
