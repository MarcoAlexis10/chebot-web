import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {build} from './compose.mjs';
import harnessModule from '../founder-journey-20261112-v1/dom-harness.cjs';
const {harness,settle,TOKEN}=harnessModule;
const baseline=process.execArgv.includes('--conditions=baseline');
const graph=build({baseline}).generated,script=graph['manager/manager-auth.js'];
const uuid=n=>'00000000-0000-4000-8000-'+String(n).padStart(12,'0');
const context={account_id:uuid(1),member_id:uuid(2),role:'co_manager'};
const property={property_id:uuid(3),internal_name:'SYNTHETIC_PROPERTY_MARKER',property_status:'active',member_role:'co_manager',can_manage_stays:false,can_manage_incidents:false,can_approve_requests:false,can_manage_knowledge:false,can_manage_secrets:false,can_manage_team:false};
async function view(rows){
 let h;
 h=harness(script,{token:'SYNTHETIC_NOT_JWT',fetcher:async url=>{
  const body=url.endsWith('/session')?{ok:true,session:context}:url.endsWith('/properties')?{ok:true,session:context,properties:rows}:{ok:false,error:'HELD'};
  return {status:url.endsWith('/stays')?503:200,ok:!url.endsWith('/stays'),json:async()=>vm.runInContext('JSON.parse('+JSON.stringify(JSON.stringify(body))+')',h.context)};
 }});
 await settle();return h;
}
function closed(h){
 assert.ok(h.classes.has('manager-auth-pending'));
 assert.equal(h.storage.has(TOKEN),false);
 assert.equal(h.node('manager-session-label').textContent,'');
 for(const list of h.lists.values())assert.equal(list.children.length,0);
 assert.match(h.node('manager-auth-status').textContent,/datos de la propiedad/);
 assert.equal(h.calls.length,3); // Existing session/properties/stays reads only.
 assert.ok(h.calls.every(x=>x.options.method==='GET'));
}
test('six permission fields reject string booleans before rendering and close all cached views',async()=>{
 for(const key of Object.keys(property).filter(x=>x.startsWith('can_'))){
  const h=await view([{...property,[key]:'false'}]);closed(h);
 }
});
test('duplicate property receipt IDs close the panel instead of rendering duplicate properties',async()=>{
 const h=await view([property,{...property,internal_name:'DUPLICATED_SYNTHETIC_MARKER'}]);closed(h);
});
test('contradictory member role in a property row closes the view despite matching session context',async()=>{
 const h=await view([{...property,member_role:'owner'}]);closed(h);
});
test('well formed co-manager receipt with false permissions preserves the existing read-only view and 18-asset graph',async()=>{
 const h=await view([property]);assert.equal(h.classes.has('manager-auth-pending'),false);
 assert.equal(h.storage.get(TOKEN),'SYNTHETIC_NOT_JWT');
 const row=h.lists.get('#propiedades .list').children[0];
 assert.equal(row.children[0].children[0].textContent,'SYNTHETIC_PROPERTY_MARKER');
 assert.equal(row.children[3].textContent,'Sin permisos operativos');
 assert.equal(Object.keys(graph).length,18);
 const base=build({baseline:true}).generated;
 assert.deepEqual(Object.keys(graph).sort(),Object.keys(base).sort());
 assert.deepEqual(Object.keys(graph).filter(k=>graph[k]!==base[k]),baseline?[]:['manager/manager-auth.js']);
 for(const [name,source]of Object.entries(graph).filter(([n])=>n.endsWith('.html'))){
  assert.match(source,/connect-src 'none'/);assert.match(source,/form-action 'none'/);
 }
});
