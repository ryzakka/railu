// Serialize local/cloud writes; rapid autosaves share the last queued write.
// Explicit saves are never coalesced with another request.
type Job<K>={key:K;quiet:boolean;run:()=>Promise<boolean>;result:Promise<boolean>;finish:(ok:boolean)=>void};
export class SaveQueue<K>{
 private pending:Job<K>[]=[];
 private running=false;
 enqueue(key:K,quiet:boolean,run:()=>Promise<boolean>):Promise<boolean>{
  const tail=this.pending.at(-1);
  if(quiet&&tail?.quiet&&tail.key===key){tail.run=run;return tail.result;}
  let finish!:(ok:boolean)=>void;
  const result=new Promise<boolean>(resolve=>{finish=resolve;});
  this.pending.push({key,quiet,run,result,finish});void this.drain();return result;
 }
 private async drain(){if(this.running)return;this.running=true;try{while(this.pending.length){const job=this.pending.shift()!;let ok=false;try{ok=await job.run();}catch{/* A failed save must not block later requests. */}job.finish(ok);}}finally{this.running=false;}}
}
// Keep control state intact while a title-screen action is in flight.
export function lockControls<T extends {disabled:boolean}>(controls:readonly T[]){const original=controls.map(c=>c.disabled);controls.forEach(c=>{c.disabled=true;});return ()=>controls.forEach((c,i)=>{c.disabled=original[i];});}
