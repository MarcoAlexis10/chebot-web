import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { patchP010 } from './p0-10-ui.mjs';

// The optional paths let the proposal run on a read-only staging of the exact inputs,
// without applying the proposed diff. The default path is for a future QA checkout.
const { build } = await import(process.env.P010_CHECK_COMPOSE || './compose.mjs');
const { harness, response, settle, TOKEN } = (await import(process.env.P010_CHECK_HARNESS ||
  '../founder-journey-20261112-v1/dom-harness.cjs')).default;
const base = build({p010:false}).generated;
const g = {...base};
patchP010(g);
const source = name => g['manager/manager-' + name + '.js'];
const session = {account_id:'00000000-0000-4000-8000-000000000001',member_id:'00000000-0000-4000-8000-000000000002',role:'owner'};
const script = (h, name) => vm.runInContext(source(name), h.context);
const start = (fetcher, token = 'FICTIONAL_NOT_JWT') => {
  const h = harness('', {token, fetcher});
  h.context.CustomEvent = class extends Event { constructor(type, init) { super(type); this.detail = init?.detail; } };
  return h;
};
function extract(src, signature) {
  const first = src.indexOf('  ' + signature), end = src.indexOf('\n  }', first);
  assert.ok(first >= 0 && end > first, signature);
  return src.slice(first, end + 4);
}

test('same graph, same CSP and inert forms; valid JS and focus landmarks', () => {
  assert.deepEqual(Object.keys(g), Object.keys(base));
  for (const [path, html] of Object.entries(g)) {
    if (path.endsWith('.js')) new vm.Script(html, {filename:path});
    if (path.endsWith('.html')) {
      assert.deepEqual(html.match(/<form\b[^>]*>/g), base[path].match(/<form\b[^>]*>/g), path);
      assert.deepEqual(html.match(/<meta http-equiv="Content-Security-Policy"[^>]*>/g),
        base[path].match(/<meta http-equiv="Content-Security-Policy"[^>]*>/g), path);
    }
  }
  for (const p of ['propiedad','planificar-estadia','prearrival','recorrido']) {
    assert.match(g['manager/'+p+'/index.html'], /href="#p010-content"/);
    assert.match(g['manager/'+p+'/index.html'], /<main id="p010-content" tabindex="-1">/);
  }
  assert.doesNotMatch(g['manager/index.html'], />(Ver todas|Ver historial|Versiones)<\/a>/);
  assert.match(g['manager/index.html'], /id="p010-panel-heading" tabindex="-1"/);
  assert.match(g['manager/manager.css'], /\.side a:focus-visible\{outline:3px solid #fff/);
  assert.match(g['manager/manager.css'], /max-width:720px.*\.top\{position:static\}.*white-space:normal/);
});

for (const status of [401,403]) test('active '+status+' closes local view, clears old rows, and moves focus', async () => {
  const focused = [];
  const h = start(async url => url.endsWith('/session')
    ? response(200,{ok:true,session})
    : url.endsWith('/properties') ? response(status,{ok:false}) : response(200,{ok:true,session,stays:[]}));
  h.node('manager-login-title').focus = () => focused.push('login-title');
  h.lists.get('#propiedades .list').append(h.element());
  script(h, 'auth'); await settle();
  assert.ok(h.classes.has('manager-auth-pending'));
  assert.equal(h.storage.get(TOKEN), undefined);
  assert.equal(h.lists.get('#propiedades .list').children.length, 0);
  assert.deepEqual(focused, ['login-title']);
  assert.match(h.node('manager-auth-status').textContent, status === 403 ? /permiso/ : /sesión/);
});

test('explicit successful sign-in focuses the panel heading; idle startup does not focus email', async () => {
  const focused = [];
  const h = start(async url => url.includes('/token?')
    ? response(200,{access_token:'FICTIONAL_NOT_JWT'})
    : url.endsWith('/session') ? response(200,{ok:true,session})
    : url.endsWith('/properties') ? response(200,{ok:true,session,properties:[]})
    : response(200,{ok:true,session,stays:[]}), null);
  h.node('manager-email').focus = () => focused.push('email');
  h.node('p010-panel-heading').focus = () => focused.push('panel');
  script(h,'auth'); await settle();
  assert.deepEqual(focused,[]);
  await h.login(); await settle();
  assert.deepEqual(focused,['panel']);
  assert.equal(h.classes.has('manager-auth-pending'),false);
});

for (const scenario of [429,503,'red','json']) test('read error '+scenario+' does not mutate or pretend loaded', async () => {
  let reads = 0;
  const h = start(async url => {
    if (url.endsWith('/session')) return response(200,{ok:true,session});
    if (url.endsWith('/stays')) return response(200,{ok:true,session,stays:[]});
    if (++reads > 1) return response(200,{ok:true,session,properties:[]});
    if (scenario === 'red') throw new TypeError('offline');
    if (scenario === 'json') return {ok:true,status:200,json:async()=>{throw Error('json')}};
    return response(scenario,{ok:false});
  });
  script(h,'auth'); await settle();
  const notice = h.node('p010-read-properties');
  assert.match(notice.textContent, scenario === 429 ? /límite/ : scenario === 503 ? /no está disponible/ : /no pudimos comprobar/i);
  assert.equal(h.classes.has('manager-auth-pending'),false);
  const card = h.lists.get('#propiedades .list').children[0];
  const btn = card.children.find(c => c.type === 'button');
  if (typeof scenario === 'number') assert.equal(btn,undefined);
  else {
    assert.ok(btn);
    btn.listeners.click();
    await settle();
    assert.equal(reads,2);
    assert.equal(notice.textContent,'');
  }
  assert.ok(h.calls.every(c => c.options.method === 'GET'));
});

for (const stall of ['headers','body']) test('knowledge '+stall+' UNKNOWN stays visible and blocks a second POST', async () => {
  let release;
  const h = harness('',{token:'FICTIONAL_NOT_JWT',visible:true,fetcher:()=>stall==='headers'
    ? new Promise(r=>{release=r})
    : Promise.resolve({status:200,ok:true,json:()=>new Promise(r=>{release=r})})});
  const uncertain=new Set();
  h.window.confirm=()=>true;
  Object.assign(h.context,{loadSequence:4,knowledgeMutationPending:false,knowledgeUncertain:uncertain,
    readSectionToken:()=>h.storage.get(TOKEN),needsReview:k=>h.storage.has(k),storeIntent:k=>{h.storage.set(k,'UNKNOWN');return '00000000-0000-4000-8000-000000000009'},clearIntent:k=>h.storage.delete(k),
    BACKEND_KNOWLEDGE_URL:'https://fictional-backend.invalid/knowledge',list:h.element(),
    validDecision:()=>false,maybeLoadKnowledge:async()=>{throw Error('UNEXPECTED_RELOAD')}});
  h.context.button=h.element();
  h.context.item={id:'ITEM',version:{id:'VERSION'}};
  h.context.document.activeElement=h.context.button;
  let focus=0;
  const notice=h.node('p010-read-decision');
  notice.focus=()=>{focus++};
  vm.runInContext(extract(source('knowledge'),'async function fetchManager(')+'\n'+extract(source('knowledge'),'async function decideKnowledge('),h.context);
  const decide = seq => vm.runInContext("decideKnowledge(item,'approve',button,'FICTIONAL_NOT_JWT',"+seq+")",h.context);
  const first=decide(4);
  await settle();
  for(const timer of [...h.timers.values()]) if(timer.ms===8000) timer.fn();
  await first;
  assert.equal(focus,1);
  assert.match(notice.textContent,/Resultado sin confirmar.*No repitas/);
  assert.equal(h.storage.get('ITEM:VERSION'),'UNKNOWN');
  assert.equal(h.context.button.disabled,true);
  await decide(h.context.loadSequence);
  assert.equal(h.calls.length,1);
  if(stall==='headers') release(response(200,{ok:true})); else release({ok:true});
  await settle();
  assert.match(notice.textContent,/sin confirmar/);
  assert.equal(h.storage.get('ITEM:VERSION'),'UNKNOWN');
});

test('invitation UNKNOWN remains visible, fresh row reuses marker, old row cannot dispatch', async ()=>{
  let release;
  const h=harness('',{token:'FICTIONAL_NOT_JWT',visible:true,fetcher:()=>new Promise(r=>{release=r})});
  const id='00000000-0000-4000-8000-000000000007';
  const makeRow=()=>Object.assign(h.element(),{dataset:{stayId:id,stayStatus:'active',stayCheckout:'2099-01-01T00:00:00Z'}});
  const row=makeRow(),rows=[row];
  let install;
  h.context.document.querySelectorAll=()=>rows;
  h.context.MutationObserver=class{constructor(f){install=f}observe(){}};
  script(h,'invite');
  const [button, region]=row.children[0].children;
  h.context.document.activeElement=button;
  let focus=0;
  region.focus=()=>{focus++};
  const first=button.listeners.click();
  await settle();
  for(const timer of [...h.timers.values()]) if(timer.ms===8000) timer.fn();
  await first;
  assert.equal(focus,1);
  assert.match(region.textContent,/sin confirmar.*No vuelvas/);
  assert.equal(button.disabled,true);
  h.dispatch('pagehide');
  const event=new Event('pageshow');Object.defineProperty(event,'persisted',{value:true});h.window.dispatchEvent(event);
  const newer=makeRow();rows.splice(0,1,newer);install();
  const [next, nextRegion]=newer.children[0].children;
  assert.equal(next.disabled,true);
  assert.match(nextRegion.textContent,/sin confirmar/);
  await next.listeners.click(); await button.listeners.click();
  assert.equal(h.calls.length,1);
  release(response(200,{ok:true})); await settle();
  assert.equal(h.storage.get('chebot_manager_invite_review_v1:'+id),'1');
});

test('late list failure cannot populate a closed view or its live region', async () => {
  let release;
  const h=start(async url=>url.endsWith('/session') ? response(200,{ok:true,session})
    : url.endsWith('/properties') ? new Promise(r=>{release=r})
    : response(200,{ok:true,session,stays:[]}));
  script(h,'auth'); await settle();
  assert.equal(h.classes.has('manager-auth-pending'),false);
  h.window.dispatchEvent(new h.context.CustomEvent('cheveni-manager-session-denied',{detail:{status:401}}));
  release(response(503,{ok:false}));
  await settle();
  assert.ok(h.classes.has('manager-auth-pending'));
  assert.equal(h.lists.get('#propiedades .list').children.length,0);
  assert.equal(h.node('p010-read-properties').textContent,'');
  assert.equal(h.storage.get(TOKEN),undefined);
});
