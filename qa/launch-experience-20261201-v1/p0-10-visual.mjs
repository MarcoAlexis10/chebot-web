// QA presentation only. Keep held controls, request logic and CSP unchanged.
const path = 'manager/';
const routeNames = ['propiedad', 'planificar-estadia', 'prearrival'];

function once(html, anchor, replacement) {
  if (html.split(anchor).length !== 2) throw Error('P010_VISUAL_SOURCE_DRIFT: ' + anchor);
  return html.replace(anchor, () => replacement);
}

function compactNav(html) {
  const menus = [...html.matchAll(/<nav aria-label="Recorrido QA">([^<]*(?:<a href="[^"]+">[^<]+<\/a>[^<]*)+)<\/nav>/g)];
  if (menus.length !== 1) throw Error('P010_VISUAL_NAV_SOURCE_DRIFT');
  const [nav, body] = menus[0];
  const links = body.trim().split(/\s*·\s*/);
  if (links.length !== 9 || links.some(link => !/^<a href="[^"]+">[^<]+<\/a>$/.test(link))) {
    throw Error('P010_VISUAL_NAV_LINKS_CHANGED');
  }
  return once(html, nav, '<nav class="p010-route-nav" aria-label="Recorrido QA">' +
    '<ul role="list">' + links.map(link => '<li>' + link + '</li>').join('') + '</ul></nav>');
}

function heldNotice(html, id, copy) {
  const forms = [...html.matchAll(/<form inert data-qa-held="true"[^>]*>/g)]
    .map(match => match[0]).filter(tag => tag.includes(' id="' + id + '"'));
  if (forms.length !== 1) throw Error('P010_VISUAL_HELD_FORM_CHANGED: ' + id);
  // Keep the notice outside the inert subtree so it remains available to AT.
  return once(html, forms[0], '<p class="p010-held-note"><strong>Formulario bloqueado en esta revisión.</strong> ' +
    copy + '</p>' + forms[0]);
}

export function patchP010Visual(graph) {
  for (const route of routeNames) {
    const key = path + route + '/index.html';
    graph[key] = compactNav(graph[key]);
  }
  const loginKey = path + 'index.html';
  const panelSkip = '<a class="qa-skip-link" href="#p010-panel-heading">Ir al contenido</a>';
  const loginSkip = '<a class="p010-login-skip" href="#manager-login-title">Ir al inicio de sesión</a>';
  let login = once(graph[loginKey], panelSkip, loginSkip + panelSkip);
  if (login.split('<h1 id="manager-login-title" tabindex="-1">').length !== 2) {
    throw Error('P010_VISUAL_LOGIN_TARGET_CHANGED');
  }
  graph[loginKey] = heldNotice(login, 'manager-login-form',
    'No ingreses datos: el inicio de sesión y la recuperación no envían información.');
  for (const [route, id, copy] of [
    ['propiedad', 'property', 'No se puede cargar ni guardar una propiedad.'],
    ['planificar-estadia', 'stay', 'No se puede cargar ni guardar una estadía.']
  ]) {
    const key = path + route + '/index.html';
    graph[key] = heldNotice(graph[key], id, copy);
  }

  graph[path + 'manager.css'] += `
/* P0-10 ASUS follow-up: retained QA visual states only. */
.p010-route-nav>ul{display:flex;flex-wrap:wrap;gap:4px 8px;width:100%;min-width:0;list-style:none;padding:0;margin:0}
.p010-route-nav li{min-width:0;margin:0}
.p010-route-nav a{min-height:44px;box-sizing:border-box;padding:4px 8px;line-height:1.2;text-decoration:underline;overflow-wrap:anywhere}
.p010-route-nav a:focus-visible{outline:3px solid #0b5148;outline-offset:-3px}
@media(max-width:420px){
  .p010-route-nav>ul{display:grid;grid-template-columns:repeat(2,minmax(0,1fr))}
  .p010-route-nav a{display:flex;width:100%}
}
.p010-held-note{border-inline-start:4px solid #525e57;padding:.5rem .65rem;background:#eef1ef}
p.p010-held-note,.manager-auth-card p.p010-held-note{color:#26352e}
form[inert][data-qa-held="true"] :is(input,select,textarea,button){
  background:#edf1ef;color:#37473f;border:1px solid #748078;opacity:1;box-shadow:none
}
form[inert][data-qa-held="true"] :is(input,select,textarea)::placeholder{color:#465650;opacity:1}
form[inert][data-qa-held="true"] button[type="submit"]{background:#dce3de;font-weight:700}
form[inert][data-qa-held="true"] .manager-auth-visibility{background:transparent;border:0}
#checkout button:disabled{background:#dce3de;color:#37473f;border:1px solid #748078;opacity:1}
.p010-login-skip{display:none}
body.manager-auth-pending .p010-login-skip{
  position:fixed;display:block;top:12px;inset-inline-start:12px;z-index:20;
  max-width:calc(100% - 24px);box-sizing:border-box;padding:12px;background:#fff;color:#0b5148;
  clip-path:inset(50%)
}
body.manager-auth-pending .p010-login-skip:focus{clip-path:none;outline:3px solid #0b5148;outline-offset:2px}
#manager-login-title:focus{outline:3px solid #0b5148;outline-offset:3px}
`;
}
