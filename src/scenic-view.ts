// This view belongs to the active scene. No changes to simulation speed or saves.
export function scenicView(app:HTMLElement,controls:Element,tr:(id:string,en:string)=>string){
 const camera=document.createElement('button');
 camera.type='button';
 camera.className='scenic-camera';
 const hint=document.createElement('div');
 hint.className='scenic-hint';
 hint.textContent=tr('Ketuk layar atau tekan Esc untuk kembali','Tap anywhere or press Esc to return');
 controls.insertBefore(camera,controls.lastElementChild);
 app.append(hint);
 function set(active:boolean){
  app.classList.toggle('scenic',active);
  camera.setAttribute('aria-pressed',String(active));
  camera.title=active?tr('Kembali ke stasiun','Back to station'):tr('Mode sinematik','Cinematic view');
  camera.setAttribute('aria-label',camera.title);
  if(active)camera.blur();
 }
 set(false);
 camera.onclick=()=>set(true);
 return {enter(){set(true);},exit(){set(false);},active:()=>app.classList.contains('scenic')};
}
