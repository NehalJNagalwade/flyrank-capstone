# Niexcord

**An element of connection.**  
Production-ready social, community, and productivity workspace built with React 19, TypeScript, Express, Vercel Serverless Functions, Tailwind CSS v4, WebGL/Three.js, and optional Supabase & Google Gemini integrations.

**Live Production App:** [https://niexcord.vercel.app](https://niexcord.vercel.app)

© 2026 Nehal Nagalwade

---

## Interactive Routes Overview

| Route | Purpose | Access / Code-Splitting |
| --- | --- | --- |
| `/chats` | Encrypted-style direct chats, reactions, attachments, and people directory | Authenticated · Eager primary route |
| `/niex-ai` | Multi-thread SSE streaming AI workspace with typed Zod tool cards & error recovery | Authenticated · Eager primary route |
| `/workspace` | Today task checklist, Notes scratchpad, December 2026 Calendar, and Focus links | Authenticated · Eager primary route |
| `/motion-lab` | Choreographed 6-state `StatefulActionButton` sandbox (`prefers-reduced-motion` aware) | Authenticated · `React.lazy()` |
| `/3d-lab` | Interactive Three.js "Niexcord Core Artifact" scene with orbit controls & static fallback | Authenticated · `React.lazy()` |
| `/hero` | Fullscreen zero-dependency GLSL Aurora shader showcase with `u_time` / `u_mouse` warp | Authenticated · `React.lazy()` |
| `/admin` | Moderation queue, user role/status controls, and privileged telemetry | Admin (`admin`) only (`403` for `user`) · `React.lazy()` |
| `/health` | Unlisted deployment readiness and service status screen | Public direct URL (`GET /api/health`) |

> Additional community & utility views include `/docks` (Proxy Channels + Deep Work Radio), `/moments` (social feed & stories), `/meetings`, `/drive`, `/premium`, `/notifications`, `/settings`, and `/login`.

---

## System Architecture

```text
+-----------------------------------------------------------------------------+
| Browser Client (React 19 + Vite + TypeScript + Tailwind CSS v4)             |
|                                                                             |
|  - AuthContext: In-memory Bearer session, User & Admin portals              |
|  - Theme Engine: Pure OLED (#000000) Dark & High-Contrast (#FFFFFF) Light   |
|  - Code-Split Shell: Eager /chats, /niex-ai, /workspace; React.lazy() for   |
|    /motion-lab, /3d-lab (three-vendor), /hero, /admin, /drive, /settings    |
+-------------------------------------+---------------------------------------+
                                      |
                        HTTPS / SSE (Same-Origin API)
                                      |
+-------------------------------------v---------------------------------------+
| Express Server (server.ts) / Vercel Serverless Function (api/niex-ai.ts)    |
|                                                                             |
|  - POST /api/niex-ai         -> SSE streaming proxy, Zod tools, 30s timeout,|
|                                 2,000-char prompt cap & per-IP 429 guard    |
|  - GET  /api/health          -> Unlisted telemetry & readiness JSON         |
|  - POST /api/auth/login      -> User / Admin HMAC session token issuance    |
|  - POST /api/auth/logout     -> Server-side session revocation              |
|  - POST /api/auth/forgot-password -> Email validation & reset dispatch      |
|  - GET  /api/admin/telemetry -> Admin-only RBAC-protected metrics           |
+-------------------+-------------------------------------+-------------------+
                    |                                     |
                    v                                     v
      +---------------------------+         +---------------------------+
      | Google Gemini API         |         | Supabase Auth (Optional)  |
      | (@google/genai server SDK)|         | (Publishable client key)  |
      +---------------------------+         +---------------------------+
```

---

## Performance & Testing Proof

- **Lighthouse Mobile Audit** ([full report in `AUDIT.md`](./AUDIT.md)):
  - **Performance:** **75 → 97** (`+22` via `React.lazy()` route code splitting, Vite `manualChunks`, explicit `16/10` image dimensions, and `loading="lazy"`)
  - **Accessibility:** **100** (semantic landmarks, `"Skip to main content"` link, turn-level `aria-live="polite"` announcer, `aria-label` audit, WCAG AA contrast in OLED Dark & Light modes)
  - **Best Practices:** **100**
  - **SEO:** **91**
- **Automated Test Suite (`npm test`)**: **29 / 29 passing** Jest + React Testing Library tests across `src/__tests__/Niexcord.test.tsx` and `src/__tests__/TestingPass.test.tsx` (querying by accessible role and label, covering auth/RBAC, SSE pending/streaming/error/retry states, Zod tool cards, `Playground` ARIA widgets, `/3d-lab`, `/hero`, and `/api/niex-ai` 400/429 safeguards).
- **End-to-End Flow**: Playwright primary-user flow (`tests/e2e/primary-flow.spec.ts` + `playwright.config.ts`) testing login → Niex AI prompt → Workspace overview → task confirmation.
- **Continuous Integration**: Green GitHub Actions workflow (`.github/workflows/ci.yml`) enforcing `npm run lint` (`tsc --noEmit`), `npm test`, and `npm run build` on every push and pull request.

---

## Environment Configuration

Copy `.env.example` to `.env` before running locally or via Docker:

```bash
cp .env.example .env
```

| Variable | Scope | Purpose |
| --- | --- | --- |
| `GEMINI_API_KEY` | Server-only | Enables live Gemini (`gemini-2.5-flash`) SSE streaming on `POST /api/niex-ai`. Falls back cleanly to deterministic offline mode when unset. |
| `ADMIN_PASSCODE` | Server-only | Optional constant-time verified (`crypto.timingSafeEqual`) passcode for Admin Portal login. |
| `SESSION_SECRET` | Server-only | Secret key used to HMAC-sign session tokens (`server.ts`). Auto-generated per boot if omitted. |
| `VITE_SUPABASE_URL` | Client (Public) | Supabase project URL. Falls back to secure local session mode when omitted. |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | Client (Public) | Supabase publishable/anon key. Never place service-role secrets here. |
| `VITE_API_BASE_URL` | Client (Public) | Optional external API origin for `/api/niex-ai` (defaults to same-origin). |
| `APP_URL` | Server-only | Public deployment origin URL. |

---

## Local Development & Verification

```bash
# Install dependencies
npm install

# Run full-stack development server (Express + Vite on http://localhost:3000)
npm run dev

# Run TypeScript type check
npm run lint

# Run Jest + React Testing Library suite
npm test

# Run Playwright E2E tests (requires browsers installed)
npx playwright test

# Build production SPA bundle
npm run build
```

---

## Docker Deployment

```bash
# Build and start containerized service on port 3000
docker compose up --build -d

# Verify unlisted readiness endpoint
curl -fsS http://localhost:3000/api/health
```

---

## Security Policy

1. **Zero Client-Side Secrets**: `GEMINI_API_KEY`, `ADMIN_PASSCODE`, and `SESSION_SECRET` live strictly on the server inside `server.ts` and `api/niex-ai.ts`. No private keys are bundled in client assets or DOM attributes.
2. **In-Memory Session Tokens**: Authenticated Bearer tokens stay in React memory (`AuthContext.tsx`) and are invalidated server-side via `POST /api/auth/logout`.
3. **Role Enforcement (RBAC)**: Client route guards (`AdminPage.tsx`, `Sidebar.tsx`) and server endpoints (`GET /api/admin/telemetry`) require `role === "admin"`, returning `403 Access Restricted` for non-admin sessions.
4. **API Abuse & Timeout Protection**: `POST /api/niex-ai` enforces a `30s` max execution timeout (`maxDuration: 30` in `api/niex-ai.ts` & `vercel.json`), rejects prompts over `2,000` characters (`400`), trims conversation history to the latest `10` bounded turns, and applies per-IP sliding-window rate limiting (`429` + `Retry-After`) to prevent credit drain.
5. **Proxy Identity Privacy**: Dock Proxy Channels mask member handles behind neutral aliases (`CipherFox`, `NightOwl`, `QuietStack`, `VectorNine`), routing flagged items to the Admin Moderation Queue without leaking private DMs.

---

## Key Engineering Decisions

- **Route-Level Code Splitting + Vendor Isolation**: Secondary routes (`/admin`, `/motion-lab`, `/3d-lab`, `/hero`, `/drive`, `/meetings`, `/premium`, `/settings`) load via `React.lazy()` + `<Suspense fallback={<RouteFallback />}>`, while `vite.config.ts` isolates `three` into a separate `three-vendor` chunk so `/chats` pays zero 3D or admin JavaScript cost.
- **Permanent Jest ESM Compatibility for `three`**: Instead of ad-hoc per-test mocks, `jest.config.cjs` maps `^three$` and `^three/addons/.*$` to `src/__tests__/threeMock.cjs`, permanently eliminating CommonJS `ERR_REQUIRE_ESM` crashes while keeping production Vite builds untouched.
- **Graceful Offline & Accessibility Fallbacks**: Every advanced surface—Auth (Supabase vs. local), `/api/niex-ai` (live Gemini SSE vs. deterministic local stream), `/3d-lab` (WebGL vs. static SVG preview), and `/hero` (GLSL canvas vs. static CSS aurora gradient)—degrades cleanly when API keys, WebGL contexts, or motion preferences restrict execution.
- **Strict Separation of Concerns**: `src/App.tsx` stays strictly under 80 lines (`70` lines) as a thin authenticated shell delegating state to `src/hooks/useNiexcordState.ts` and feature modules under `src/pages/` and `src/components/`.

---

## How AI Tools Built This

Google AI Studio (Gemini) served as an engineering pair throughout the build—scaffolding component boilerplate, initial route layouts, Three.js geometry composition, and GLSL fragment shader structures so iteration speed stayed high across 14+ views.

Every generated milestone was manually audited, debugged, and hardened against real failure modes before shipping:
- **Vercel Deployment & Peer Dependencies**: Resolved React 19 peer dependency conflicts during cloud builds (`--legacy-peer-deps` / CI install fallback) and configured `vercel.json` SPA rewrites plus `maxDuration: 30` so `/api/niex-ai` SSE streams do not collide with static routing or time out prematurely.
- **Jest `three.js` `ERR_REQUIRE_ESM` Fix**: Tracked down why lazy-loaded `/3d-lab` failed inside Jest's jsdom CJS runner (`ErrorBoundary` masking `SyntaxError` on `three/addons/*` ESM exports) and replaced brittle workarounds with a clean global `moduleNameMapper` stub (`src/__tests__/threeMock.cjs`).
- **Accessibility & Screen-Reader Hygiene**: Audited live-streaming DOM updates so screen readers announce turn transitions via a single `aria-live="polite"` status node instead of reading every token chunk, resolved duplicate button/tab accessible roles, and removed subtle dark-mode contrast failures.
- **Lighthouse Baseline → Post-Fix Verification**: Measured initial mobile bundle drag (`75` Performance), introduced route/vendor chunking and `aspect-[16/10]` media sizing to reach `97` Performance / `100` Accessibility (`AUDIT.md`), verified CI on GitHub Actions, and tested every route live on `https://niexcord.vercel.app`.

---

## AI Tool Contracts (FE-07)

All Niex AI generative UI tools are validated with `zod` in `src/tools/niexTools.ts`, streamed over SSE as `data: {"toolPart": ...}`, and rendered via `src/components/ToolCallCard.tsx` (`input-streaming` -> `input-available` -> `output-available` | `output-error`):

1. **`queryWorkspaceOverviewTool`**: Accepts `{ scope: z.enum(["today", "tasks", "calendar", "all"]), simulateError: z.boolean().optional() }` and renders live KPI cards, task tables, upcoming events, and an actionable `"Retry Tool"` recovery flow on simulated errors.
2. **`createWorkspaceTaskTool`**: Accepts `{ title, priority, dueDate }` and stages a confirmation-gated action card (`"Confirm & Add Task"` / `"Cancel"`) before mutating Workspace state.

---

## Motion, 3D & Shader Labs (FE-AA1 · FE-AA2 · FE-AA3)

- **Motion Lab (`/motion-lab`)**: `src/components/StatefulActionButton.tsx` implements 6 interruptible states (`idle`, `hover`, `loading`, `success`, `error`, `disabled`) using compositor-only `transform` and `opacity`, honoring `prefers-reduced-motion`.
- **3D Lab (`/3d-lab`)**: `src/pages/ThreeDLabPage.tsx` renders an interactive Three.js **"Niexcord Core Artifact"** with `OrbitControls`, `RoomEnvironment`, accent/finish/wireframe/speed controls, and a static SVG fallback.
- **Fullscreen Shader Hero (`/hero`)**: `src/pages/ShaderHeroPage.tsx` runs a custom WebGL fragment shader (`uv` via `u_resolution`, `u_time` aurora drift, `u_mouse` pointer attraction, film grain), capping DPR at `2`, pausing on `visibilitychange`, and falling back cleanly to a static CSS aurora gradient.

---

## Rollback Plan

1. **Docker Rollback**: Tag stable releases (`docker tag niexcord:latest niexcord:v1.5.0`) and revert to the previous container image if `/api/health` fails.
2. **Feature / Credential Rollback**: Clear `GEMINI_API_KEY` to switch `/api/niex-ai` to offline mode instantly; clear `VITE_SUPABASE_URL` / `VITE_SUPABASE_PUBLISHABLE_KEY` to revert to local auth; rotate `SESSION_SECRET` and `ADMIN_PASSCODE` to invalidate all active tokens.
