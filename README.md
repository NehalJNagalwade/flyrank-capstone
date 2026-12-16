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

---

## AI Tool Contracts (FE-07)

All Niex AI generative UI tools are defined with strict `zod` validation in `src/tools/niexTools.ts`, streamed as `data: {"toolPart": ...}` events from `POST /api/niex-ai` (`api/niex-ai.ts` & `server.ts`), and rendered through the 4-state lifecycle component `src/components/ToolCallCard.tsx` (`input-streaming` -> `input-available` -> `output-available` | `output-error`).

### 1. `queryWorkspaceOverviewTool`
Queries due tasks, completed tasks, upcoming December 2026 calendar events, and active Dock activity.

- **Zod Input Schema (`queryWorkspaceOverviewInputSchema`)**:
```ts
z.object({
  scope: z.enum(["today", "tasks", "calendar", "all"]),
  simulateError: z.boolean().optional(),
})
```
- **Return Shape (`WorkspaceOverviewOutput`)**:
```ts
{
  scope: "today" | "tasks" | "calendar" | "all";
  generatedAt: string;
  metrics: {
    dueTasksCount: number;
    completedTasksCount: number;
    upcomingEventsCount: number;
    activeDocksCount: number;
  };
  tasks: Array<{
    id: string;
    title: string;
    dueLabel: string;
    status: "Due" | "Completed";
    workspace: "Personal" | "Team";
  }>;
  events: Array<{
    id: string;
    title: string;
    date: string;
    time: string;
    category: "Focus" | "Meeting" | "Personal";
  }>;
  dockActivity: Array<{
    dockId: string;
    dockName: string;
    unreadLabel: string;
    lastActivity: string;
  }>;
}
```
- **Error & Retry**: Passing `simulateError: true` (or clicking `"Test Tool Error State"`) transitions the tool card to `output-error` with an actionable `"Retry Tool"` button that re-executes the validated tool cleanly with `simulateError: false`.

### 2. `createWorkspaceTaskTool`
Confirmation-gated action tool that stages a new Workspace task before mutating client state.

- **Zod Input Schema (`createWorkspaceTaskInputSchema`)**:
```ts
z.object({
  title: z.string().trim().min(2).max(120),
  priority: z.enum(["high", "medium", "low"]),
  dueDate: z.string().trim().min(1).max(40),
})
```
- **Return Shape (`CreateTaskToolOutput`)**:
```ts
{
  taskId: string;
  title: string;
  priority: "high" | "medium" | "low";
  dueDate: string;
  confirmationState: "awaiting" | "confirmed" | "cancelled";
}
```
- **Confirmation Gate**: Renders inline `"Confirm & Add Task"` and `"Cancel"` buttons inside `ToolCallCard.tsx` before calling `onAddTask` on `Workspace` state.

---

## Motion & State Micro-interactions (FE-AA1)

- **Choreographed Component**: `src/components/StatefulActionButton.tsx` implements 6 interruptible states (`idle`, `hover`, `loading`, `success`, `error`, `disabled`) using CSS grid-stacked layers and compositor-only `transform` and `opacity` properties (`160ms cubic-bezier(0.22, 1, 0.36, 1)` press/hover, `220ms ease-out` label-to-spinner crossfade, `240ms` checkmark/error morph).
- **Reduced Motion**: Honors `@media (prefers-reduced-motion: reduce)` (`src/index.css`) by removing spatial transforms while preserving instant `90ms` opacity/color feedback.
- **Interactive Motion Lab (`/motion-lab`)**: Linked subtly in the Niex AI top bar (`src/pages/MotionLabPage.tsx`), providing on-demand triggers for **Trigger Success Flow**, **Trigger Error Flow**, **Toggle Disabled**, and **Simulate Spam-Click**, alongside a timing/easing rationale table.

---

## 3D Experience on the Web (FE-AA2)

- **Scene & Interactions (`src/pages/ThreeDLabPage.tsx`)**: Renders an interactive **"Niexcord Core Artifact"** at `/3d-lab` built with raw `three` (`OrbitControls`, procedural `RoomEnvironment`, 3-point `HemisphereLight` + `DirectionalLight` rig, `CanvasTexture` radial contact shadow, faceted `IcosahedronGeometry` outer shell, inner emissive `OctahedronGeometry` core, twin orbital/gimbal torus rings, satellite nodes, and damped pointer parallax). Full mobile touch drag/pinch-to-zoom is enabled via `touch-none` on the canvas.
- **Floating Configurator Dock**: Collapsible bottom control panel (`Hide Controls` / `Show Controls`) adjusting **Material Accent Color** (`OLED Violet`, `Cyan`, `Emerald`, `Amber`), **Wireframe** toggle, **Metalness** & **Roughness** sliders, and **Auto-Rotate Speed** + **Pause/Play**.
- **Accessible Static Fallback**: Automatically switches to a static SVG/CSS Core Artifact preview when `@media (prefers-reduced-motion: reduce)` is enabled or WebGL context creation is unavailable, keeping every configurator control functional and keyboard-accessible.
- **Zero Impact on Core Routes**: Both `ThreeDLabPage` and `three` (`three-vendor` manual chunk) are isolated via `React.lazy()` + `<Suspense>` on `/3d-lab`, and all geometry/materials are synthesized procedurally (zero `.glb` or HDRI network fetches), so `/chats` loads zero 3D bytes and retains its 97 Lighthouse mobile performance score.
- **Future Enhancements**: Add an optional client-side GLTF/DRACO drag-and-drop model inspector and custom equirectangular `.hdr` environment map uploader without adding weight to the primary chat bundle.

---

## Fullscreen Shader Hero (FE-AA3)

- **Shader Mental Model (`src/pages/ShaderHeroPage.tsx`)**: The `/hero` route runs a zero-dependency WebGL fragment shader over a fullscreen quad, painting an **OLED Aurora / Neural Flow** field using deep obsidian (`#050508`), electric indigo (`#4f46e5`), cyan (`#06b6d4`), subtle violet (`#9333ea`), and a fine film-grain dithering pass:
  - **`uv` (`u_resolution`)**: Normalizes `gl_FragCoord.xy` into centered, aspect-ratio-corrected coordinates so aurora waves never stretch across desktop or mobile viewports.
  - **`u_time`**: Drives smooth trigonometric + value-noise phase drift for calm, continuous fluid motion.
  - **`u_mouse`**: Tracks eased normalized pointer/touch coordinates so nearby neural filaments gently warp and brighten toward the cursor.
- **Performance & Accessibility Safeguards**: Caps `devicePixelRatio` at `2`, pauses `requestAnimationFrame` automatically when `document.hidden` is true (`visibilitychange`), swaps cleanly to a matching static CSS radial-gradient backdrop under `prefers-reduced-motion: reduce` or missing WebGL, and isolates the page via `React.lazy()` so `/chats` pays zero initial bundle cost.


