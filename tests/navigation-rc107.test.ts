import {test} from 'node:test';
import assert from 'node:assert/strict';
import {pagePicker} from '../src/navigation.ts';

class FakeElement {
 type='';textContent='';title='';dataset:Record<string,string>={};children:FakeElement[]=[];attributes:Record<string,string>={};
 classList={values:new Set<string>(),add:(name:string)=>this.classList.values.add(name)};
 onclick:(()=>void)|null=null;onkeydown:((event:{key:string;preventDefault:()=>void})=>void)|null=null;
 setAttribute(name:string,value:string){this.attributes[name]=value;}
 replaceChildren(...children:FakeElement[]){this.children=children;}
 focus(){(globalThis as any).__focusedPage=this;}
}

test('section navigation uses scrollable buttons, marks the active page and supports keyboard focus',()=>{
 const descriptor=Object.getOwnPropertyDescriptor(globalThis,'document');
 (globalThis as any).document={createElement:()=>new FakeElement()};
 try{
  const host=new FakeElement();let selected='';
  pagePicker(host as unknown as HTMLElement,[['shops','Toko'],['stock','Gudang'],['finance','Keuangan']],'stock',v=>{selected=v;},'id');
  assert.ok(host.classList.values.has('page-picker'));
  assert.equal(host.attributes['aria-label'],'Navigasi bagian');
  assert.equal(host.children.length,3);
  assert.equal(host.children[1].attributes['aria-pressed'],'true');
  assert.equal(host.children[1].attributes['aria-current'],'page');
  assert.equal(host.children[0].attributes['aria-pressed'],'false');
  host.children[0].onclick?.();
  assert.equal(selected,'shops');
  let prevented=false;
  host.children[0].onkeydown?.({key:'ArrowRight',preventDefault:()=>{prevented=true;}});
  assert.equal(prevented,true);
  assert.equal((globalThis as any).__focusedPage,host.children[1]);
  host.children[0].onkeydown?.({key:'End',preventDefault:()=>{}});
  assert.equal((globalThis as any).__focusedPage,host.children[2]);
 }finally{
  delete (globalThis as any).__focusedPage;
  if(descriptor)Object.defineProperty(globalThis,'document',descriptor);else delete (globalThis as any).document;
 }
});
