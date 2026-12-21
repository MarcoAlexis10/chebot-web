# P0-10 · ASUS visual review — partial observed evidence

Date: 2026-12-21. Candidate source: 08ce3eec5f3dbe2f8fe569daff01d3f4a9fedef1. Prior 12/12 focused synthetic tests and compositor/readback remain unchanged; no suites rerun.

**Disposition: visual review partial PASS for the observations below; P0-10 OPEN, integrated Beta NO-GO.** This is a documentary checkpoint only, not an acceptance of Auth, authorization, revocation or persistence.

## Provenance and limits

Owner opened the extracted inert QA candidate in Microsoft Edge on ASUS/Windows, file-local. Browser version not captured. Private ZIP cheveni-p010-revision-visual-20261218.zip: retained assistant-side archive SHA-256 181c5c3f8462ca986f82e3e99026479aeb045697a308a5a07894f25ff4658309 rechecked; the extracted ASUS copy was not independently rehashed. Evidence is the owner's screenshots and explicit reports, not automated browser logs or a remote session. Screenshots remain private; no personal paths, credentials or captures committed. No submission authorized.

## Observations (local review only)

| Check | Evidence | Disposition |
| --- | --- | --- |
| Recorrido desktop | Screenshot; visible content legible | observed |
| Recorrido 320×800 and 390×800 | Screenshots of responsive view; visible portions legible, no apparent horizontal clipping | partial PASS |
| First property 390×800 and 320×800 | Screenshots of empty address fields, labels, unavailable create button and retained result copy; owner explicitly reports Calle remained blocked | partial PASS; other field/button interactivity not individually tested |
| Keyboard | Screenshot visible focus on “Revisar la planificación de una estadía” at 320×800; owner pressed Enter, next screenshot showed local planning page | PASS for this link only |
| Stay planning 320×800 | Screenshots show property selection without source, empty/visibly unavailable dates, CABA time labels, unavailable operation, retained checkout and unknown-outcome guidance | partial PASS visual only |
| Pre-arrival 320×800 | Navigation worked; screenshots show invitation, public-only information, check-in pending, stay, checkout separation and Che Vení Free copy; no private data in captured portions | partial PASS visual only |
| Guest link 320×800 | Routed to local manager sign-in screen with empty email/password fields, no private content visible | PASS for observed navigation, not Auth enforcement |
| Login at 320×800 | Card fits visible width; fields, button, recovery control and QA warning visible | partial PASS |
| Login at desktop 200% | Owner confirmed zoom; screenshot of Edge menu explicitly displays 200%; preceding and final screens show enlarged legible form and vertically reachable button/recovery/warning. Menu overlays part of final screenshot; no apparent overlap between page controls in visible regions | partial PASS, not a full WCAG verdict |

## Addendum — observed public skip link and keyboard focus

Additional owner screenshots on 2026-12-21 in Edge, file-local public recorrido route after restoring normal view:

- Tab after the instructed reload/top-of-page sequence: “Ir al contenido” visible in upper left with a high-visibility outline.
- Enter: URL includes `#p010-content`; main content displays a visible outline. PASS for activation and visible focus transfer.
- Next Tab: visible focus outline on “Invitación y verificación de identidad”, the first link inside main.
- Next Shift+Tab: visible focus outline on preceding “Recorrido QA retenido” header link (the programmatically focusable main uses tabindex=-1, so it is not in sequential tab order). PASS for the observed forward/backward sequence only.
- No link to a private session was activated by this check. No screen-reader or full keyboard traversal asserted.

This completes the targeted owner-side visual/keyboard session for the recorded scope. Other routes and integrated behavior remain pending.

## Findings to correct / verify

1. At 320 px the retained navigation on planning and pre-arrival takes almost a full viewport and separator dots wrap onto standalone lines. At 390 px it still consumes considerable vertical space. Compact responsive navigation without losing route labels, focus or accessibility; avoid unrelated redesign.
2. In login preview, the saturated “Ingresar” button and white fields look actionable (both mobile and enlarged desktop). Retained local HTML declares the login and recovery forms inert and CSP connect-src/form-action none; this is a visual affordance gap, not evidence of a successful submit. Make the held state unmistakable without changing permissions, transport, or production login behavior.
3. Source review of retained login HTML/CSS: skip link targets the panel heading and is deliberately hidden when manager-auth-pending, with the panel shell hidden too. Consider a separate visible-on-focus skip target for the sign-in heading; do not expose the hidden panel. This is a source-based improvement candidate, not an observed browser failure.

## Remaining

- Skip links on other routes, Tab/Shift+Tab order beyond the observed sequence, full horizontal overflow checks, keyboard/focus for other routes, 200% on other pages, version capture, screen-reader/live announcements.
- Actual connected browser scenarios: authenticated access and real server refusal, in-flight revocation, network errors, UNKNOWN reload/back/duplicate safety, durable property and consecutive stays, and authorization at checkout. These cannot be claimed from inert screenshots or existing simulated tests.
- Native17 and runtime symbol proof separate and held. No live data, credentials, SQL, services, deployments, production changes, or new test execution in this documentary checkpoint.

Next: retain the recorded public keyboard/skip pass and address mobile navigation/held-control affordance with a separately reviewed narrowly scoped QA successor. No real session or launch authorization.
