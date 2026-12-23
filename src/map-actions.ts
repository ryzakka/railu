import {action,el} from './presentation-ui';
export type MapChoice=[string,()=>void];
export function mapActions(app:HTMLElement,x:number,y:number,title:string,detail:string,choices:MapChoice[],close:string){
 const card=el('section',undefined,'map-actions');
 card.setAttribute('aria-label',title);
 const dismiss=action('×',()=>card.remove());
 dismiss.setAttribute('aria-label',close);
 card.append(dismiss,el('strong',title),el('small',detail));
 const row=el('div');
 for(const [name,run] of choices)row.append(action(name,()=>{card.remove();run();}));
 card.append(row);
 card.onkeydown=e=>{if(e.key==='Escape')card.remove();};
 app.append(card);
 const {width,height}=card.getBoundingClientRect();
 card.style.left=Math.max(6,Math.min(app.clientWidth-width-6,x-width/2))+'px';
 card.style.top=Math.max(6,Math.min(app.clientHeight-height-6,y-height>80?y-height-16:y+22))+'px';
 dismiss.focus({preventScroll:true});
}
