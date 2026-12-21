# Che Vení · P0-10 visual follow-up · 2026-12-21

**P010_VISUAL_OVERLAY_STATIC_PASS_BROWSER_PENDING** — QA/offline only. Beta NO-GO.

Parent: `96e1d82d85cce6267450fdcfaf3a58411f5077b2` (ASUS documented visual evidence). Dot patch exact SHA256: `dad0db83cc6d7f9b2b5f28b36d2a6f317a05b98704dca4c80e5ca60f403fbbfb`, 5431 bytes. Applied with git apply after an exact check in a separate private copy, with no edit to the submitted patch. Source commits: `dd1146f502d2f68bc3aa362805ff8e97e5c42bd3` (overlay), `dbb2f7f8946d432e81bc681a178e95b7f248017e` (composition).

## Results

16/16 focused Node assertions passed inside a fresh kernel network namespace, different from parent, with no IPv4 routes, external-connect ENETUNREACH (101), and no inherited credentials. The default composition matches the exact Dot overlay applied to the prior graph; baseline and p010:false are unchanged. 18 materialized assets verified by SHA-256. Exactly five generated presentation assets changed: manager/index.html, manager/manager.css, manager/propiedad/index.html, manager/planificar-estadia/index.html and manager/prearrival/index.html. All script assets, existing form contents, inert attributes, CSPs and route destinations remain unchanged. Legal publication remains unapproved. No live login, reservations, service, SQL, Native17, or real data. No claim of effective backend authorization.

- Three menu routes: same nine ordered links with list semantics, no separator dots. CSS specifies 2-column layout <=420px, 44px minimum link height and a visible focus indication. Login menu is not part of this compaction.
- Login: new pending-state skip link targets existing focusable login heading; existing panel skip is preserved. Held notices are outside the inert subtrees; recovery remains hidden/inert. CSS changes are scoped to retained controls.
- Three negative source-drift checks rejected changed nav, held-form ID and login target.
- 18 local files read back; local href/src targets resolved inside package, no external destinations. CSP maintains connect-src none and form-action none.

No browser executed here: chromium wrapper present but underlying /usr/lib/chromium/chromium absent. Do not interpret static CSS assertions as layout, accessible name, actual keyboard or WCAG proof. Original browser observations only apply to the parent package. An existing Node module-type warning does not invalidate the successful checks.

## Reproduction

Use independently verified sources with the same sibling layout as the prior retained composition (workspace/web and workspace/backend, including the source-pinned predecessor trees; no service start). Copy the exact parent composer to web/qa/launch-experience-20261201-v1/compose-prior.mjs, then use the successor composer and overlay. Copy the exact VERIFY-VISUAL.mjs.txt to workspace/verify-visual.mjs. From workspace run the existing verified run-isolated.py with node and this script; a fresh workspace/visual-review output must not preexist. The test creates the manifest; all 18 asset hashes are included in OUTPUT-MANIFEST.json. TEST-EVIDENCE.txt records the isolated execution.

## Next gate — focused ASUS file-local review

No credentials or personal data; never remove inert attributes. Use the new extracted QA folder, not the old one. In Edge:

1. Open manager/planificar-estadia/index.html and set responsive width 320×800. Inspect the top menu (no isolated dots or horizontal scrolling), then width 390. The property and prearrival pages use the same overlay; verify each still navigates.
2. Open manager/index.html, confirm the new notice and visibly retained form. At top, Tab reveals “Ir al inicio de sesión”; Enter transfers focus visibly to the login heading. Check at 320px and desktop. Do not enter anything or attempt real authentication.
3. Capture observations. Keep P0-10 open until actual focused browser evidence is reviewed. Native17 remains separately held; no security-policy change, deployment, real account or launch is authorized.
