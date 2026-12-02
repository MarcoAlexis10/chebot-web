// Cross-repository transport/DTO integration ONLY. Session/identity fixtures are
// synthetic. The real Request adapter's auth/release hold is never bypassed here.
import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import {once} from 'node:events';
import vm from 'node:vm';
import {build} from './compose.mjs';
import harnessModule from '../founder-journey-20261112-v1/dom-harness.cjs';
import {createManagerReadPort,QA_ORIGIN} from '../../../backend/qa/launch-manager-20261201-v1/read-port.mjs';
import {createLocalManagerTransport} from '../../../backend/qa/launch-manager-20261201-v1/local-transport.mjs';
const {harness,TOKEN}=harnessModule;
const uid=n=>'00000000-0000-4000-8000-'+String(n).padStart(12,'0');
const ids={user:uid(41),account:uid(42),member:uid(43),property:uid(44)};
const context=[{result:'allow',account_id:ids.account,member_id:ids.member,member_role:'co_manager'}];
const property={property_id:ids.property,internal_name:'WIRE_SYNTHETIC_PROPERTY',property_status:'active',member_role:'co_manager',can_manage_stays:true,can_manage_incidents:false,can_approve_requests:false,can_manage_knowledge:false,can_manage_secrets:false,can_manage_team:false};
const stay=(n,day)=>({id:uid(n),property_id:ids.property,check_in_at:`2099-01-${day}T15:00:00-03:00`,check_out_at:`2099-01-${Number(day)+1}T10:00:00-03:00`,access_from:null,access_until:null,status:'scheduled',created_at:null,updated_at:null});
const stays=[stay(45,'10'),stay(46,'11')];
const script=build().generated['manager/manager-auth.js'];

async function wire({badPermission=false}={},work){
 const requests=[],outputs=[];
 const server=http.createServer(async(req,res)=>{
  const chunks=[];for await(const chunk of req)chunks.push(chunk);
  const url=new URL(req.url,'http://wire.example.invalid');
  const event={path:url.pathname,query:Object.fromEntries(url.searchParams),body:Buffer.concat(chunks).toString()};requests.push(event);
  const body=url.pathname.endsWith('concierge_resolve_manager_web_context')?context:
   url.pathname.endsWith('concierge_list_manager_web_properties')?[{...property,...(badPermission?{can_manage_stays:'false'}:{})}]:stays;
  res.writeHead(200,{'Content-Type':'application/json'});res.end(JSON.stringify(body));
 });
 server.listen(0,'127.0.0.1');await once(server,'listening');
 const transport=createLocalManagerTransport('http://127.0.0.1:'+server.address().port);
 const port=createManagerReadPort({origin:QA_ORIGIN,serviceKey:'FICTIONAL_SERVICE',transport});
 let h,completed=0;
 h=harness(script,{token:'SYNTHETIC_TRANSPORT_DTO_ONLY',fetcher:async url=>{
  const kind=new URL(url).pathname.split('/').at(-1);let body,status=200;
  try{const result=await port.read(kind,ids.user);body=result.payload;outputs.push({kind,payload:body});}
  catch(error){status=error.status||503;body={ok:false,error:error.code||'MANAGER_READ_UNCONFIRMED'};outputs.push({kind,error:body.error,status});}
  // Only the data port is connected. This test envelope is NOT an authenticated
  // HTTP endpoint or positive authority producer; JSON crosses a real realm.
  const response={status,ok:status===200,json:async()=>{
   const decoded=vm.runInContext('JSON.parse('+JSON.stringify(JSON.stringify(body))+')',h.context);
   completed++;return decoded;
  }};
  return response;
 }});
 try{
  for(let i=0;i<100&&completed<3;i++)await new Promise(resolve=>setTimeout(resolve,5));
  assert.equal(completed,3,'session and two list DTOs completed locally');
  for(let i=0;i<20;i++)await Promise.resolve();
  return await work({h,requests,outputs});
 }finally{server.closeAllConnections();await new Promise(resolve=>server.close(resolve));}
}

test('actual backend data port over HTTP produces DTOs accepted by the existing web consumer with consecutive stays kept separate',async()=>wire({},async({h,requests,outputs})=>{
 const session=outputs.find(x=>x.kind==='session').payload.session;
 assert.deepEqual(session,{account_id:ids.account,member_id:ids.member,role:'co_manager'});
 for(const x of outputs)assert.deepEqual(x.payload.session,session);
 assert.equal(h.classes.has('manager-auth-pending'),false);
 assert.equal(h.storage.get(TOKEN),'SYNTHETIC_TRANSPORT_DTO_ONLY');
 const properties=h.lists.get('#propiedades .list').children;
 assert.equal(properties.length,1);assert.equal(properties[0].children[0].children[0].textContent,property.internal_name);
 assert.equal(properties[0].children[3].textContent,'Permisos: estadías');
 const dto=outputs.find(x=>x.kind==='stays').payload.stays;
 assert.deepEqual(dto.map(x=>x.stay_id),stays.map(x=>x.id));
 assert.equal(h.lists.get('#estadias .list').children.length,2);
 const query=requests.find(x=>x.path==='/rest/v1/concierge_stays').query;
 assert.equal(query.account_id,'eq.'+ids.account);assert.equal(query.property_id,'in.('+ids.property+')');
 assert.equal(requests.length,6);assert.ok(h.calls.every(x=>x.options.method==='GET'));
}));

test('malformed property permissions are refused by the actual backend port before a successful DTO or stay lookup reaches the web',async()=>wire({badPermission:true},async({h,requests,outputs})=>{
 for(const kind of ['properties','stays']){
  const output=outputs.find(x=>x.kind===kind);assert.equal(output.error,'MANAGER_PROPERTIES_RECEIPT_INVALID');assert.equal(output.status,502);assert.equal(output.payload,undefined);
 }
 assert.equal(requests.some(x=>x.path==='/rest/v1/concierge_stays'),false);
 const propertyRows=h.lists.get('#propiedades .list').children;
 assert.equal(propertyRows.length,1);assert.match(propertyRows[0].children[0].textContent,/No pudimos cargar/);
 assert.equal(JSON.stringify(propertyRows).includes(property.internal_name),false);
 assert.equal(JSON.stringify(h.lists.get('#estadias .list').children).includes(property.internal_name),false);
 assert.equal(requests.length,5);
}));
