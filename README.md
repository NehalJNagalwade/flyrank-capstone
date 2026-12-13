# Niexcord

**An element of connection.**  
Production-ready social, community, and workspace web application built with React 19, TypeScript, Express, Tailwind CSS v4, and optional Supabase & Gemini integrations.

© 2026 Nehal Nagalwade

---

## System Architecture

```text
+-----------------------------------------------------------------------+
| Browser Client (React 19 + TypeScript + Tailwind CSS v4)              |
|                                                                       |
|  - AuthContext (In-memory Bearer session, User & Admin portals)       |
|  - Theme Engine (Pure OLED #000000 Dark / High-Contrast #FFFFFF Light)|
|  - Screens: /login, /chats, /docks, /moments, /workspace, /meetings,  |
|             /niex-ai, /notifications, /drive, /premium, /settings,    |
|             /admin (Admin-only), /health (Unlisted diagnostics)       |
+-----------------------------------+-----------------------------------+
                                    |
                          HTTPS / Same-Origin API
                                    |
+-----------------------------------v-----------------------------------+
| Express Server (server.ts, Port 3000)                                 |
|                                                                       |
|  - GET  /api/health          -> Unlisted telemetry & readiness JSON   |
|  - POST /api/auth/login      -> User / Admin HMAC token issuance      |
|  - POST /api/auth/logout     -> Server-side session revocation        |
|  - GET  /api/admin/telemetry -> Admin-only RBAC-protected metrics     |
|  - POST /api/niex-ai         -> Server-side @google/genai proxy       |
|  - Static SPA serving (dist/) in production; Vite middleware in dev   |
+-------------------+-----------------------------------+---------------+
                    |                                   |
                    v                                   v
      +---------------------------+       +---------------------------+
      | Google Gemini API         |       | Supabase Auth (Optional)  |
      | (Server-side secret key)  |       | (Publishable client key)  |
      +---------------------------+       +---------------------------+
```

---

## Route & Role-Based Access Control (RBAC) Matrix

| Route | Visibility in Sidebar | Unauthenticated | Standard User (`user`) | Admin (`admin`) |
| --- | --- | --- | --- | --- |
| `/login` | Hidden | Allowed | Redirects/Enters App | Redirects/Enters App |
| `/health` | **Unlisted** (direct URL only) | Allowed (JSON telemetry) | Allowed | Allowed |
| `/chats`, `/docks`, `/moments`, `/workspace`, `/meetings`, `/niex-ai`, `/notifications`, `/drive`, `/premium`, `/settings` | Visible | Redirects to `/login` | Allowed | Allowed |
| `/admin` | Visible **only to `admin`** | Redirects to `/login` | **403 Access Restricted** | Full Control Panel |

---

## Environment Configuration

Copy `.env.example` to `.env` before running locally or via Docker:

```bash
cp .env.example .env
```

| Variable | Scope | Purpose |
| --- | --- | --- |
| `GEMINI_API_KEY` | Server-only | Enables live Gemini responses on `POST /api/niex-ai`. Falls back cleanly to offline demo mode if unset. |
| `ADMIN_PASSCODE` | Server-only | Optional constant-time checked (`crypto.timingSafeEqual`) passcode for Admin Portal sign-ins. |
| `SESSION_SECRET` | Server-only | Secret key used to HMAC-sign session tokens (`server.ts`). Auto-generated per boot if omitted. |
| `VITE_SUPABASE_URL` | Client (Public) | Supabase project URL. Falls back to secure local session mode when omitted. |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | Client (Public) | Supabase anonymous/publishable key. Never place service-role secrets here. |
| `VITE_API_BASE_URL` | Client (Public) | Optional external API origin for `/api/niex-ai` (defaults to same-origin). |
| `APP_URL` | Server-only | Public deployment URL. |

---

## Local Development & Verification

```bash
# Install dependencies
npm install

# Run full-stack development server (Express + Vite on http://localhost:3000)
npm run dev

# Run TypeScript type check
npm run lint

# Run Jest + React Testing Library integration suite
npm test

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

1. **Zero Client-Side Secrets**: `GEMINI_API_KEY`, `ADMIN_PASSCODE`, and `SESSION_SECRET` are strictly read server-side inside `server.ts`. No API keys or passwords are embedded in client bundles or DOM attributes.
2. **In-Memory Session Tokens**: Authenticated Bearer tokens live exclusively in React memory (`AuthContext.tsx`) and are invalidated server-side on `POST /api/auth/logout`.
3. **Role Enforcement**: Both client UI guards (`AdminPage.tsx`, `Sidebar.tsx`) and server endpoints (`GET /api/admin/telemetry`) enforce `admin` role checks before returning privileged telemetry or controls.
4. **Proxy Identity Privacy**: Dock Proxy Channels mask member handles behind selected aliases (`CipherFox`, `NightOwl`, `QuietStack`, `VectorNine`) and route flagged posts into the Admin Moderation Queue without leaking private DMs.

---

## Rollback Plan

1. **Application Rollback (Docker)**:
   - Tag every release image before deploy (`docker tag niexcord:latest niexcord:v1.5.0`).
   - If `/api/health` fails or elevated error rates appear, redeploy the prior stable image tag (`docker compose down && docker run -d -p 3000:3000 niexcord:previous`) and inspect server logs.
2. **Feature / Credential Rollback**:
   - Clear `GEMINI_API_KEY` to instantly revert `/api/niex-ai` to deterministic offline demo mode without code changes.
   - Clear `VITE_SUPABASE_URL` / `VITE_SUPABASE_PUBLISHABLE_KEY` to revert authentication to local session mode.
   - Rotate `SESSION_SECRET` and `ADMIN_PASSCODE` to invalidate all active server tokens immediately.
