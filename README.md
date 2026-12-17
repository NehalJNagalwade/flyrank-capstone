# Niexcord

**An element of connection.**  
Niexcord brings encrypted-style team chats, community docks, workspace productivity, and a streaming AI assistant into one minimalist OLED web app. Built with React 19, TypeScript, Express, and Vercel Serverless Functions.

[Live App](https://niexcord.vercel.app) · [GitHub Repo](https://github.com/NehalJNagalwade/flyrank-capstone)

---

## Project Overview

| Attribute | Details |
| --- | --- |
| **Project Name** | Niexcord |
| **Type** | Capstone |
| **Track** | Frontend AI Engineering |
| **Program** | FlyRank Internship |
| **Week** | Week 8 |
| **Frontend** | React 19, TypeScript, Tailwind CSS v4, Three.js / WebGL |
| **Backend** | Express (`server.ts`), Vercel Serverless (`api/niex-ai.ts`) |
| **AI** | Google Gemini (`gemini-2.5-flash`) SSE Streaming + Zod Tools |
| **Testing** | Jest, React Testing Library, Playwright E2E, GitHub Actions CI |
| **Deployment** | Vercel & Docker |

---

## Who It Is For & Project Brief

- **Who it is for:** Students, developers, creators, and small teams who want messaging, community spaces, workspace tools, and an AI assistant in one place.
- **Problem it solves:** Eliminates constant tab-switching between separate tools for direct messaging, tasks/calendar notes, and AI Q&A.
- **Demo & Auth Note:** Seeded with realistic mock data and optional Supabase wiring so reviewers can test every user and admin flow immediately without creating an account.

---

## Key Features

- **Chats (`/chats`):** Direct conversations with reactions, attachments, search, and unread filtering.
- **Docks (`/docks`):** Topic communities featuring masked Proxy Channels (`CipherFox`, `NightOwl`) and integrated Deep Work Radio.
- **Moments (`/moments`):** Social stream with stories, likes, bookmarks, replies, and topic filters.
- **Workspace (`/workspace`):** Today task checklist, Notes scratchpad, and interactive December 2026 calendar.
- **Niex AI (`/niex-ai`):** Multi-thread SSE streaming chat with `zod`-validated Workspace tool cards, confirmation gates, and mid-stream error recovery.
- **Motion Lab (`/motion-lab`):** Choreographed 6-state interactive button (`StatefulActionButton`) sandbox honoring `prefers-reduced-motion`.
- **3D Lab (`/3d-lab`):** Lazy-loaded interactive Three.js `"Niexcord Core Artifact"` with orbit controls, material sliders, and an accessible static SVG fallback.
- **Signature Shader Hero (`/hero`):** Lazy-loaded fullscreen WebGL aurora fragment shader (`u_time`, `u_resolution`, `u_mouse`) with reduced-motion CSS fallback.

---

## Engineering Proof

| Area | Verified Result | Details |
| --- | --- | --- |
| **Lighthouse (Mobile)** | **75 → 97** Performance · **100** A11y · **100** Best Practices · **91** SEO | Code-split via `React.lazy()`, locked image ratios, ARIA landmarks ([`AUDIT.md`](./AUDIT.md)) |
| **Unit & Component Tests** | **29 / 29 Passing** | Role/label Jest + RTL tests across AI streaming, forms, tools, ARIA widgets & 3D/Shader routes |
| **End-to-End Flow** | Primary flow automated | Playwright script (`tests/e2e/primary-flow.spec.ts`) covering Login → Niex AI → Workspace |
| **CI Pipeline** | **Green on push / PR** | GitHub Actions (`.github/workflows/ci.yml`) runs `npm run lint`, `npm test`, and `npm run build` |
| **API Safeguards** | Hardened `/api/niex-ai` | Per-IP `429` rate limiting, `2,000`-char input cap, sanitized history, and `maxDuration: 30` |

---

## Quick Setup & Environment Variables

```bash
npm install
cp .env.example .env
npm run dev      # Express + Vite at http://localhost:3000
npm test         # Run Jest + React Testing Library suite
npm run build    # Build production bundle
```

| Variable | Scope | Purpose |
| --- | --- | --- |
| `GEMINI_API_KEY` | Server | Live Gemini SSE streaming on `/api/niex-ai` (uses smart offline fallback if unset) |
| `ADMIN_PASSCODE` | Server | Optional constant-time checked passcode for the Admin portal |
| `SESSION_SECRET` | Server | HMAC key for server session tokens (auto-generated if omitted) |
| `VITE_SUPABASE_URL` | Client | Optional Supabase project URL (defaults to local demo auth if unset) |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | Client | Optional Supabase publishable key |
| `VITE_API_BASE_URL` | Client | Optional external API base URL (defaults to same-origin) |
| `APP_URL` | Server | Public deployment URL |

---

## How AI Tools Were Used

- **Rapid Scaffolding:** Used Google AI Studio (Gemini) to scaffold initial page layouts, Zod tool contracts, procedural Three.js geometry, and GLSL aurora shaders cleanly across modular files.
- **Manual Debugging & Hardening:** Verified and fixed real build and runtime issues by hand—including Vercel React 19 peer dependency configuration (`.npmrc`), a permanent Jest `moduleNameMapper` stub (`src/__tests__/threeMock.cjs`) for `three.js` ESM imports, screen-reader `aria-live` stream hygiene, Lighthouse mobile bundle splitting, and GitHub Actions CI verification.

---

*This project is intended for educational, portfolio, and demonstration purposes.*
