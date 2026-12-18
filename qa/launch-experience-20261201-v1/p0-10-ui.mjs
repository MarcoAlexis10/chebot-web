// QA presentation only. Never changes a transport, permission, outcome classifier,
// token, intent marker or CSP. Anchors fail closed if the base graph changes.
function once(source, before, after) {
  if (source.split(before).length !== 2) throw Error('P010_SOURCE_DRIFT: ' + before.slice(0, 120));
  return source.replace(before, () => after);
}
function readProblem(status) {
  if (status === 401) return 'Volvé a verificar tu acceso.';
  if (status === 403) return 'Tu cuenta no tiene permiso para esta sección.';
  if (status === 429) return 'Se alcanzó el límite temporal. Esperá antes de volver a consultar.';
  if (status === 503) return 'Esta sección no está disponible ahora. Volvé a consultarla más tarde.';
  return 'No pudimos comprobar esta lectura. Podés volver a consultar la lista cuando se restablezca la conexión.';
}
function describeRead(detail, error, scope, retry) {
  const status = error?.p010HttpStatus;
  detail.textContent = ['KNOWLEDGE_SCOPE_REVOKED', 'KNOWLEDGE_SCOPE_CHANGED'].includes(error?.code)
    ? 'Tus permisos sobre este conocimiento cambiaron. Verificá el acceso antes de continuar.'
    : readProblem(status);
  const announcement = document.getElementById('p010-read-' + scope);
  if (announcement) announcement.textContent = detail.textContent;
  if (!retry || [401, 403, 429, 503].includes(status) || ['KNOWLEDGE_SCOPE_REVOKED', 'KNOWLEDGE_SCOPE_CHANGED'].includes(error?.code)) return null;
  const button = document.createElement('button');
  button.type = 'button';
  button.textContent = 'Volver a consultar la lista';
  button.addEventListener('click', () => {
    button.disabled = true;
    if (document.activeElement === button) {
      const section = {properties:'propiedades', stays:'estadias', requests:'solicitudes', incidents:'incidencias', knowledge:'knowledge'}[scope];
      const heading = document.querySelector('#' + section + ' h2');
      heading?.setAttribute('tabindex', '-1');
      heading?.focus();
    }
    retry();
  });
  return button;
}
function clearReadNote(scope) {
  const announcement = document.getElementById('p010-read-' + scope);
  if (announcement) announcement.textContent = '';
}
const readHelpers = '\n' + readProblem.toString() + '\n' + describeRead.toString() + '\n' + clearReadNote.toString() + '\n';
function patchAuth(source) {
  let s = once(source, '  function renderPropertiesError() {', readHelpers + '  function renderPropertiesError(error, accessToken, generation) {');
  s = once(s, '  function renderStaysError() {', '  function renderStaysError(error, accessToken, generation) {');
  for (const [name, scope] of [['Properties','properties'], ['Stays','stays']]) {
    const renderArgs = name === 'Properties' ? 'properties' : 'stays';
    const renderHead = '  function render' + name + '(' + renderArgs + ') {';
    s = once(s, renderHead, renderHead + "\n    clearReadNote('" + scope + "');");
    const start = s.indexOf('  function render' + name + 'Error(');
    const end = s.indexOf('  async function loadManager' + name + '(', start);
    if (start < 0 || end < 0) throw Error('P010_READ_BOUNDARY');
    const portion = s.slice(start, end);
    const replacement = once(portion,
      "    detail.textContent = 'No pudimos comprobar esta sección. Volvé a verificar el acceso antes de continuar.';\n    errorCard.append(title, detail);",
      "    errorCard.append(title, detail);\n    const retry = describeRead(detail, error, '" + scope + "', () => {\n      if (generation !== authGeneration || !accessToken || readToken() !== accessToken || document.body.classList.contains('manager-auth-pending')) return;\n      loadManager" + name + "(accessToken).catch(next => { if (generation === authGeneration) render" + name + "Error(next, accessToken, generation); });\n    });\n    if (retry) errorCard.append(retry);");
    s = once(s, portion, replacement);
    const lstart = s.indexOf('  async function loadManager' + name + '(');
    const tail = s.indexOf('\n  }\n', lstart) + 5;
    const load = s.slice(lstart, tail);
    s = once(s, load, once(load, '      e.code = error;', '      e.code = error;\n      e.p010HttpStatus = response.status;'));
    for (const token of ['accessToken','existingToken']) {
      s = once(s, '      loadManager' + name + '(' + token + ').catch(() => { if (generation === authGeneration) render' + name + 'Error(); });',
        '      loadManager' + name + '(' + token + ').catch(error => { if (generation === authGeneration) render' + name + 'Error(error, ' + token + ', generation); });');
    }
  }
  s = once(s, '  function toggleRecovery(open) {', '  function toggleRecovery(open, { restoreFocus = true } = {}) {');
  s = once(s, '      email.focus();', '      if (restoreFocus) email.focus();');
  s = once(s, '  function showLogin(message) {\n    authGeneration += 1;', '  function showLogin(message) {\n    const wasPrivate = !document.body.classList.contains("manager-auth-pending");\n    authGeneration += 1;');
  s = once(s, '    authScreen.hidden = false;\n    toggleRecovery(false);', '    authScreen.hidden = false;\n    toggleRecovery(false, { restoreFocus: false });');
  s = once(s, '    setTimeout(() => email.focus(), 0);',
    '    if (wasPrivate) document.getElementById("manager-login-title")?.focus();');
  s = once(s, '  function showPanel(session) {', '  function showPanel(session, { focusHeading = false } = {}) {\n    const focusWasInLogin = authScreen.contains?.(document.activeElement);');
  s = once(s, "    accountLabel.textContent = 'Che Vení Concierge · ' + role;",
    "    accountLabel.textContent = 'Che Vení Concierge · ' + role;\n    if (focusHeading || focusWasInLogin) document.getElementById('p010-panel-heading')?.focus();");
  s = once(s, "      showPanel(managerSession);\n      loadManagerProperties(accessToken)",
    "      showPanel(managerSession, { focusHeading: true });\n      loadManagerProperties(accessToken)");
  s = once(s, '  function clearPanelData() {',
    '  function clearPanelData() {\n    for (const id of ["properties","stays","requests","incidents","knowledge","decision"]) {\n      const status = document.getElementById("p010-read-" + id);\n      if (status) status.textContent = "";\n    }');
  return s;
}
function patchSection(source, name, scope) {
  let s = once(source, '  function render' + name + 'Error(',
    readHelpers + '  function render' + name + 'Error(');
  const renderHead = '  function render' + name + '(items) {';
  s = once(s, renderHead, renderHead + "\n    clearReadNote('" + scope + "');");
  const start = s.indexOf('  function render' + name + 'Error(');
  const end = s.indexOf('\n  }\n', start) + 5;
  if (start < 0 || end < 5) throw Error('P010_SECTION_BOUNDARY');
  const part = s.slice(start, end);
  let render = once(part, 'Error(' + (scope === 'knowledge' ? 'code' : '') + ') {',
    'Error(error, sequence, accessToken) {');
  const messageStart = render.indexOf('    detail.textContent = ');
  const append = render.indexOf('    errorCard.append(title, detail);', messageStart);
  if (messageStart < 0 || append < 0) throw Error('P010_SECTION_COPY');
  render = render.slice(0, messageStart) + '    errorCard.append(title, detail);\n' +
    "    const retry = describeRead(detail, error, '" + scope + "', () => {\n" +
    "      if (sequence !== loadSequence || readSectionToken() !== accessToken || document.body.classList.contains('manager-auth-pending')" +
    (scope === 'knowledge' ? ' || knowledgeMutationPending' : '') +
    ") return;\n      lastLoadedToken = null;\n      maybeLoad" + name + "();\n    });\n    if (retry) errorCard.append(retry);" +
    render.slice(append + '    errorCard.append(title, detail);'.length);
  s = once(s, part, render);
  if (scope === 'knowledge') {
    s = once(s, '          error.code = result && result.error;', '          error.code = result && result.error;\n          error.p010HttpStatus = response.status;');
    return once(s, '      renderKnowledgeError(error && error.code);', '      renderKnowledgeError(error, sequence, accessToken);');
  }
  s = once(s, '      e.code = error;', '      e.code = error;\n      e.p010HttpStatus = response.status;');
  return once(s, '    } catch (_) {\n      if (sequence !== loadSequence || readSectionToken() !== accessToken || document.body.classList.contains(\'manager-auth-pending\')) return;\n      render' + name + 'Error();',
    '    } catch (error) {\n      if (sequence !== loadSequence || readSectionToken() !== accessToken || document.body.classList.contains(\'manager-auth-pending\')) return;\n      render' + name + 'Error(error, sequence, accessToken);');
}
function patchKnowledge(s) {
  s = patchSection(s, 'Knowledge', 'knowledge');
  s = once(s, '    knowledgeMutationPending = true;\n    const mutationSequence = ++loadSequence;\n    list.replaceChildren();',
    '    knowledgeMutationPending = true;\n    const mutationSequence = ++loadSequence;\n    const decisionStatus = document.getElementById("p010-read-decision");\n    if (decisionStatus) {\n      decisionStatus.textContent = "Verificando resultado de la decisión…";\n      if (document.activeElement === button) decisionStatus.focus();\n    }\n    list.replaceChildren();');
  s = once(s, "      window.alert('No pudimos confirmar el resultado de la decisión. No la repitas: verificá el estado antes de continuar.');",
    '      if (decisionStatus) decisionStatus.textContent = "Resultado sin confirmar. No repitas la decisión. Consultá el estado con soporte.";\n' +
    "      else window.alert('No pudimos confirmar el resultado de la decisión. No la repitas: verificá el estado antes de continuar.');");
  s = once(s, "        const code = body && body.error ? String(body.error) : 'KNOWLEDGE_DECISION_FAILED';",
    "        const code = body && body.error ? String(body.error) : 'KNOWLEDGE_DECISION_FAILED';\n        if (decisionStatus) decisionStatus.textContent = 'La decisión no se completó.';");
  return once(s, '      confirmed = true; knowledgeUncertain.add(mutationKey);',
    '      confirmed = true; knowledgeUncertain.add(mutationKey);\n      if (decisionStatus) decisionStatus.textContent = "Resultado recibido. Consultá la lista antes de continuar.";');
}
function patchInvite(s) {
  s = once(s, '  function showReview(stayId, button, action) {',
    '  const p010InviteStatus = new WeakMap();\n  function inviteNote(action, text) {\n    const region = p010InviteStatus.get(action);\n    if (region) region.textContent = text;\n  }\n  function showReview(stayId, button, action) {');
  s = once(s, "    const message = document.createElement('span');\n    message.className = 'manager-invite-error';\n    message.setAttribute('role', 'status');\n    message.textContent = 'El envío pudo haberse procesado. No lo repitas hasta revisar el registro con soporte.';\n    action.replaceChildren(button, message);",
    "    inviteNote(action, 'Resultado sin confirmar. No vuelvas a enviar la invitación. Consultá su estado con soporte.');");
  s = once(s, "      action.replaceChildren();\n      const message = document.createElement('span');\n      message.className = 'manager-invite-error';\n      message.textContent = 'La sesión o la estadía cambió. Recargá y verificá el acceso antes de continuar.';\n      action.appendChild(message);",
    "      inviteNote(action, 'La sesión o la estadía cambió. Volvé a verificar el acceso.');");
  s = once(s, "    const accessToken = binding.token;\n\n    button.disabled = true;",
    '    const accessToken = binding.token;\n    inviteNote(action, "Verificando resultado de la invitación…");\n    if (document.activeElement === button) p010InviteStatus.get(action)?.focus();\n\n    button.disabled = true;');
  s = once(s, "      const message = document.createElement('span');\n      message.className = 'manager-invite-error';\n      message.textContent = errorCopy(body && body.error);\n      action.replaceChildren(button, message);",
    '      inviteNote(action, errorCopy(body && body.error));');
  s = once(s, "      : 'Envío registrado';", "      : 'Envío registrado';\n    inviteNote(action, button.textContent);");
  return once(s, '      if (needsReview(stayId)) { showReview(stayId, button, action); row.appendChild(action); return; }\n\n      action.appendChild(button);',
    '      const region = document.createElement("span");\n      region.className = "manager-invite-error p010-invite-status";\n      region.setAttribute("role", "status");\n      region.setAttribute("aria-atomic", "true");\n      region.setAttribute("tabindex", "-1");\n      p010InviteStatus.set(action, region);\n      action.appendChild(button);\n      action.appendChild(region);\n      if (needsReview(stayId)) showReview(stayId, button, action);');
}
const status = (scope, visible = false) =>
  '<p role="status" aria-atomic="true" id="p010-read-' + scope + '"' +
  (visible ? ' tabindex="-1" class="p010-decision"' : ' class="p010-sr-only"') + '></p>';
export function patchP010(graph) {
  const prefix = 'manager/';
  let html = graph[prefix + 'index.html'];
  html = once(html, 'href="#inicio">Ir al contenido</a>', 'href="#p010-panel-heading">Ir al contenido</a>');
  html = once(html, '<h1 id="manager-login-title">', '<h1 id="manager-login-title" tabindex="-1">');
  html = once(html, '<h1>Todo lo importante, sin leer chats completos.</h1>', '<h1 id="p010-panel-heading" tabindex="-1">Todo lo importante, sin leer chats completos.</h1>');
  for (const [target, label] of [['solicitudes','Ver todas'],['incidencias','Ver historial'],['knowledge','Versiones']])
    html = once(html, '<a href="#' + target + '">' + label + '</a>', '<span class="muted">Vista limitada a esta sección</span>');
  html = once(html, '<div class="content">', '<div class="content">' + ['properties','stays','requests','incidents','knowledge'].map(scope => status(scope)).join(''));
  const knowledgeList = /<div\b[^>]*\bid="manager-knowledge-list"[^>]*>/g;
  const list = html.match(knowledgeList);
  if (list?.length !== 1) throw Error('P010_KNOWLEDGE_STATUS_TARGET');
  html = once(html, list[0], status('decision', true) + list[0]);
  graph[prefix + 'index.html'] = html;
  for (const path of Object.keys(graph).filter(p => p.endsWith('.html') && p !== prefix + 'index.html')) {
    let source = graph[path];
    // Give retained planning templates a stable bypass target, without lifting inert.
    if (source.includes('<main>') && source.includes('href="/manager/qa-planning.css"')) {
      source = once(source, '<main>', '<main id="p010-content" tabindex="-1">');
      source = source.replace(/<body(?:\s[^>]*)?>/, opening =>
        opening + '<a class="qa-skip-link" href="#p010-content">Ir al contenido</a>');
    }
    source = source.replace(/<a href="\/manager\/#(estadias|solicitudes|incidencias)">([^<]+)<\/a>/g,
      (_, section, caption) => '<a href="/manager/">' + caption + ' (requiere acceso al panel)</a>');
    graph[path] = source;
  }
  graph[prefix + 'manager.css'] += '\n/* P0-10: visible focus and reflow, QA only */\n' +
    '.side a:focus-visible{outline:3px solid #fff;outline-offset:3px}\n' +
    '.p010-sr-only{position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}\n' +
    '.p010-decision:empty,.p010-invite-status:empty{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}\n' +
    '.p010-decision,.p010-invite-status{overflow-wrap:anywhere}\n' +
    '@media(max-width:720px){html{scroll-padding-top:0}.top{position:static}#estadias .manager-invite-action{display:grid;grid-template-columns:minmax(0,1fr);min-width:0;gap:6px}#estadias .manager-invite-button{white-space:normal;overflow-wrap:anywhere}#estadias .p010-invite-status{max-width:100%}.section-head>a,.card>a{display:inline-flex;align-items:center;min-height:44px}}\n' +
    '@media(prefers-reduced-motion:reduce){html{scroll-behavior:auto}}\n';
  graph[prefix + 'manager-auth.js'] = patchAuth(graph[prefix + 'manager-auth.js']);
  graph[prefix + 'manager-invite.js'] = patchInvite(graph[prefix + 'manager-invite.js']);
  graph[prefix + 'manager-knowledge.js'] = patchKnowledge(graph[prefix + 'manager-knowledge.js']);
  for (const [name, scope] of [['Requests','requests'],['Incidents','incidents']])
    graph[prefix + 'manager-' + scope + '.js'] = patchSection(graph[prefix + 'manager-' + scope + '.js'], name, scope);
}
