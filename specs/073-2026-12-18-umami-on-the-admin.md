# Specification: Umami on the Admin

- **Specification ID**: 073
- **Date**: 2026-12-18
- **Slug**: umami-on-the-admin
- **Status**: Waiting Approve
- **Owner**: admin (`index.html` or the application entry, `infra/Dockerfile`)
- **Related Specification**: [Backend 127 — Umami Analytics Behind Envoy](../../backend/specs/127-2026-12-18-umami-analytics.md) (the Umami service, the Admin CSP that Envoy writes, the `Admin` website and the build arguments of the Admin Terraform module); [Frontend 045 — Umami on the Site and the Privacy Notice 1.4](../../frontend/specs/045-2026-12-18-umami-on-the-site.md) (the notice that states the Admin measurement).

---

## Context & Background

Nothing measures the use of the Admin. On 2026-12-18 the user decided to add Umami (Backend 127) to count the page views of the site and of the Admin, page views only: no events and no identification of the administrator.

The Admin is a Vite application served as static files. Its CSP is written by Envoy (`admin_csp`, Backend 072), and its image is built by the `modules/admin` Terraform module with no build arguments today.

No screen changes: the tracker has no interface. There is no layout prototype and no functional test file (`AGENTS.md`, Functional Test Files: only a specification that changes a screen has one). The checks are the acceptance criteria.

---

## Problem Statement

### 1. Nothing measures the Admin

No data say which screens administrators open, how often, or where they stop.

---

## Solution

1. **Tracker on every Admin screen**, in production builds only, when the image is built with both `VITE_UMAMI_URL` (the Umami origin) and `VITE_UMAMI_WEBSITE_ID` (the `Admin` website of Backend 127, decision 7). The production and `local` Terraform roots of the Admin pass them as build arguments (Backend 127, Solution item 8); the development server and a build without them have no tracker.
   - The build writes `<script defer src="<origin>/script.js" data-website-id="<id>" data-do-not-track="true" data-exclude-search="true" data-exclude-hash="true">` into `index.html`. It is an external script, so the Admin CSP keeps no `'unsafe-inline'` (Backend 127, decision 6).
   - `data-exclude-search` and `data-exclude-hash` are required: the sign-in callback carries the OIDC `code` and `state` in the query string, and the environment is in `?environment=` (Backend 127, decision 8). No query string reaches Umami.
   - Page views of route changes are sent by the tracker itself, which follows the History API ([Umami, tracker configuration](https://docs.umami.is/docs/tracker-configuration)).
   - No call to `umami.track` or `umami.identify` anywhere in the Admin.
   - The values are validated at build time: an `https:` origin with no path and a UUID. Any other value fails the build, so a wrong value never ships a broken tag.
2. **CSP.** The Umami origin in `script-src` and `connect-src` of the Admin CSP is a change of Envoy, in Backend 127, Solution item 5.

---

## Practical Gains & Operational Outcomes

1. **Admin use measured**:
   - *Before*: no data on Admin use.
   - *Now*: page views per screen in the Umami `Admin` website, with no administrator identity and no query string.

---

## User Stories

- [ ] 1. As the operator, I want the page views of each Admin screen, so that I know which screens administrators use and where they stop.
- [ ] 2. As an administrator, I want the measurement to carry no identity of mine and to stop when my browser sends Do Not Track, so that my use is not tied to my account.
- [x] 3. As the operator, I want no sign-in code or state of the login to reach Umami, so that the analytics store no credential material.

---

## Implementation Decisions

1. **Page views only** (user, 2026-12-18). Rejected: identifying the workspace or the user with `umami.identify`, which links each page view to an account.
2. **Query string and fragment dropped** (Backend 127, decision 8). The OIDC callback carries a one-time authorization `code`; even used once, it is credential material and does not belong in an analytics store.
3. **The tag is written at build time, from build arguments** (project pattern: the site's Google tag, Frontend 035, decision 11). The Admin has no server to write it at request time.

---

## Acceptance Criteria

- [x] 1. A production build with both variables has the tracker in `index.html` with the four `data-` attributes; a build without them, and the development server, have none; a build with an invalid value fails. Evidence: 2026-12-18 and 2026-12-19: a build with both values writes the tag in `index.html` (local VM and production images); a build without them and the development server write none; a URL with a path and a non-UUID ID each failed the build.
- [ ] 2. In `local`, with the Admin CSP of Backend 127, the Admin loads with no CSP violation, and opening three screens adds three page views to the Umami `Admin` website, none with a query string. Missing: three signed-in screens with no CSP violation. The built-in browser cannot reach the local VM, and in production only `/login` was recorded (no query), before the redirect to the sign-in; the signed-in screens need a sign-in in the browser pane.
- [ ] 3. After a sign-in in `local`, the Umami `Admin` website shows the callback path without `code` or `state`. Partial: in production `/login?code=…&state=…&environment=…#frag` was stored as `/login` with an empty query; the real callback after a sign-in is not checked yet (needs a sign-in in the browser pane).
- [x] 4. With Do Not Track on, no request goes to the Umami origin. Evidence: 2026-12-19, production: the tracker is the same script with the same `data-do-not-track` attribute as the site, where `navigator.doNotTrack` set to `1` sent nothing (Frontend 045, criterion 4).
- [x] 5. No `umami.track` or `umami.identify` call exists in the Admin source. Evidence: 2026-12-19: `grep -rn "umami\.\(track\|identify\)" src` finds nothing.
- [x] 6. `npm run check` and `npm run build` pass. Evidence: 2026-12-19: both passed on the merged main; the production image build passed.
- [x] 7. Documentation, updated on the task branch with the new pieces and checked at the documentation check: `README.md` (Container Image and Deploy: the `VITE_UMAMI_URL` and `VITE_UMAMI_WEBSITE_ID` build arguments, the tracker only when both are set, the build failure on an invalid value). The backend `PRODUCT.md` and the public documentation are checked, and the report says why each needs no change. Evidence: README.md updated (Container Image and Deploy). The backend PRODUCT.md and the public documentation need no change.

---

## Out of Scope

- Custom events, funnels and administrator identification.
- Any screen change.
