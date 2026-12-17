import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import App from "../App";
import { ToolCallCard } from "../components/ToolCallCard";
import { AuthProvider } from "../context/AuthContext";
import {
  NIEX_AI_MODEL_CONFIG,
  createIpRateLimiter,
  sanitizeNiexHistory,
} from "../config/niexAiConfig";
import { LoginPage } from "../pages/LoginPage";
import { NiexAIPage } from "../pages/NiexAIPage";
import { WorkspacePage } from "../pages/WorkspacePage";
import type {
  CalendarEvent,
  Dock,
  NiexAIChatSession,
  NiexAIReminder,
  UserProfile,
  WorkspaceNote,
  WorkspaceTask,
} from "../types/niexcord";

const MOCK_USER: UserProfile = {
  id: "user-neix",
  initials: "NE",
  displayName: "Nehal Nagalwade",
  handle: "neix",
  email: "neix@niexcord.app",
  shareUrl: "niexcord.app/u/neix",
  verified: true,
  role: "user",
};

const INITIAL_SESSIONS: NiexAIChatSession[] = [
  {
    id: "ai-session-1",
    title: "New conversation",
    updatedAt: "Just now",
    messages: [],
  },
];

const INITIAL_REMINDERS: NiexAIReminder[] = [];
const INITIAL_TASKS: WorkspaceTask[] = [];
const INITIAL_NOTES: WorkspaceNote[] = [];
const INITIAL_EVENTS: CalendarEvent[] = [];
const INITIAL_DOCKS: Dock[] = [];

function createJsonResponse(payload: unknown, ok = true, status = 200): Response {
  return {
    ok,
    status,
    text: async () => JSON.stringify(payload),
    json: async () => payload,
  } as unknown as Response;
}

describe("FE-09 Role & Label Accessibility Testing Pass", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  // Area 1: Niex AI Chat Renderer across pending, streaming, and error states
  it("renders Niex AI pending thinking indicator and Stop control while awaiting first SSE chunk", async () => {
    const encoder = new TextEncoder();
    let releaseChunk!: () => void;
    const chunkGate = new Promise<void>((resolve) => {
      releaseChunk = resolve;
    });

    global.fetch = jest.fn(async () => {
      let step = 0;
      return {
        ok: true,
        status: 200,
        body: {
          getReader: () => ({
            read: async (): Promise<{ done: boolean; value?: Uint8Array }> => {
              if (step === 0) {
                step += 1;
                await chunkGate;
                return {
                  done: false,
                  value: encoder.encode('data: {"token":"Sprint summary ready."}\n\ndata: [DONE]\n\n'),
                };
              }
              return { done: true };
            },
            cancel: async () => undefined,
          }),
        },
      } as unknown as Response;
    }) as jest.Mock;

    let currentSessions = INITIAL_SESSIONS;
    const handleUpdate = jest.fn((next: NiexAIChatSession[]) => {
      currentSessions = next;
    });

    const { rerender } = render(
      <NiexAIPage
        user={MOCK_USER}
        theme="dark"
        sessions={currentSessions}
        reminders={INITIAL_REMINDERS}
        tasks={INITIAL_TASKS}
        events={INITIAL_EVENTS}
        docks={INITIAL_DOCKS}
        onUpdateSessions={(next) => {
          handleUpdate(next);
          rerender(
            <NiexAIPage
              user={MOCK_USER}
              theme="dark"
              sessions={next}
              reminders={INITIAL_REMINDERS}
              tasks={INITIAL_TASKS}
              events={INITIAL_EVENTS}
              docks={INITIAL_DOCKS}
              onUpdateSessions={handleUpdate}
              onAddReminder={jest.fn()}
              onToggleReminder={jest.fn()}
              onAddTask={jest.fn()}
              onOpenWorkspace={jest.fn()}
              onBackToChats={jest.fn()}
            />
          );
        }}
        onAddReminder={jest.fn()}
        onToggleReminder={jest.fn()}
        onAddTask={jest.fn()}
        onOpenWorkspace={jest.fn()}
        onBackToChats={jest.fn()}
      />
    );

    const promptField = screen.getByLabelText("Message Niex AI");
    fireEvent.change(promptField, { target: { value: "Summarize today" } });
    fireEvent.click(screen.getByRole("button", { name: "Send message to Niex AI" }));

    const pendingStatus = await screen.findByRole("status");
    expect(within(pendingStatus).getByText("Niex AI is thinking...")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Stop AI response" })
    ).toBeInTheDocument();

    releaseChunk();
    expect(await screen.findByText("Sprint summary ready.")).toBeInTheDocument();
    const liveStatus = screen.getByLabelText("Niex AI response status");
    expect(liveStatus).toHaveAttribute("aria-live", "polite");
    await waitFor(() => {
      expect(liveStatus).toHaveTextContent("Niex AI finished responding.");
    });
  });

  it("streams progressive SSE tokens into Niex AI message history in order", async () => {
    const encoder = new TextEncoder();
    let releaseSecondChunk!: () => void;
    const secondGate = new Promise<void>((resolve) => {
      releaseSecondChunk = resolve;
    });

    global.fetch = jest.fn(async () => {
      let step = 0;
      return {
        ok: true,
        status: 200,
        body: {
          getReader: () => ({
            read: async (): Promise<{ done: boolean; value?: Uint8Array }> => {
              if (step === 0) {
                step += 1;
                return {
                  done: false,
                  value: encoder.encode('data: {"token":"Phase one: "}\n\n'),
                };
              }
              if (step === 1) {
                step += 1;
                await secondGate;
                return {
                  done: false,
                  value: encoder.encode('data: {"token":"all checks green."}\n\ndata: [DONE]\n\n'),
                };
              }
              return { done: true };
            },
            cancel: async () => undefined,
          }),
        },
      } as unknown as Response;
    }) as jest.Mock;

    let currentSessions = INITIAL_SESSIONS;
    const { rerender } = render(
      <NiexAIPage
        user={MOCK_USER}
        theme="dark"
        sessions={currentSessions}
        reminders={INITIAL_REMINDERS}
        tasks={INITIAL_TASKS}
        events={INITIAL_EVENTS}
        docks={INITIAL_DOCKS}
        onUpdateSessions={(next) => {
          currentSessions = next;
          rerender(
            <NiexAIPage
              user={MOCK_USER}
              theme="dark"
              sessions={currentSessions}
              reminders={INITIAL_REMINDERS}
              tasks={INITIAL_TASKS}
              events={INITIAL_EVENTS}
              docks={INITIAL_DOCKS}
              onUpdateSessions={(updated) => {
                currentSessions = updated;
              }}
              onAddReminder={jest.fn()}
              onToggleReminder={jest.fn()}
              onAddTask={jest.fn()}
              onOpenWorkspace={jest.fn()}
              onBackToChats={jest.fn()}
            />
          );
        }}
        onAddReminder={jest.fn()}
        onToggleReminder={jest.fn()}
        onAddTask={jest.fn()}
        onOpenWorkspace={jest.fn()}
        onBackToChats={jest.fn()}
      />
    );

    fireEvent.change(screen.getByLabelText("Message Niex AI"), {
      target: { value: "Run diagnostics" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Send message to Niex AI" }));

    const historyRegion = screen.getByLabelText("Niex AI message history");
    expect(await within(historyRegion).findByText(/Phase one:/)).toBeInTheDocument();

    releaseSecondChunk();
    expect(
      await within(historyRegion).findByText(/Phase one: all checks green\./)
    ).toBeInTheDocument();
  });

  it("displays calm error recovery banner in Niex AI and retries failed request cleanly", async () => {
    let attempts = 0;
    global.fetch = jest.fn(async () => {
      attempts += 1;
      if (attempts === 1) {
        return createJsonResponse(
          { error: "Upstream model timeout — retry safely." },
          false,
          503
        );
      }
      return createJsonResponse({
        reply: "Recovered schedule for @neix.",
        model: "gemini-2.5-flash",
        demoMode: false,
      });
    }) as jest.Mock;

    let currentSessions = INITIAL_SESSIONS;
    const handleSessions = (next: NiexAIChatSession[]) => {
      currentSessions = next;
      rerender(
        <NiexAIPage
          user={MOCK_USER}
          theme="dark"
          sessions={currentSessions}
          reminders={INITIAL_REMINDERS}
          tasks={INITIAL_TASKS}
          events={INITIAL_EVENTS}
          docks={INITIAL_DOCKS}
          onUpdateSessions={handleSessions}
          onAddReminder={jest.fn()}
          onToggleReminder={jest.fn()}
          onAddTask={jest.fn()}
          onOpenWorkspace={jest.fn()}
          onBackToChats={jest.fn()}
        />
      );
    };

    const { rerender } = render(
      <NiexAIPage
        user={MOCK_USER}
        theme="dark"
        sessions={currentSessions}
        reminders={INITIAL_REMINDERS}
        tasks={INITIAL_TASKS}
        events={INITIAL_EVENTS}
        docks={INITIAL_DOCKS}
        onUpdateSessions={handleSessions}
        onAddReminder={jest.fn()}
        onToggleReminder={jest.fn()}
        onAddTask={jest.fn()}
        onOpenWorkspace={jest.fn()}
        onBackToChats={jest.fn()}
      />
    );

    fireEvent.change(screen.getByLabelText("Message Niex AI"), {
      target: { value: "Plan sprint" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Send message to Niex AI" }));

    const alertBanner = await screen.findByRole("alert");
    expect(within(alertBanner).getByText("Stream Interrupted")).toBeInTheDocument();
    expect(
      within(alertBanner).getByText("Upstream model timeout — retry safely.")
    ).toBeInTheDocument();

    const retryButton = screen.getByRole("button", { name: "Retry this message" });
    fireEvent.click(retryButton);

    expect(await screen.findByText("Recovered schedule for @neix.")).toBeInTheDocument();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  // Area 2: Validated Forms (LoginPage & WorkspacePage)
  it("validates Login portal credentials and Forgot Password email before submitting", async () => {
    const onAuthenticated = jest.fn();
    global.fetch = jest.fn(async () =>
      createJsonResponse({
        user: {
          id: "user-neix",
          handle: "neix",
          displayName: "Nehal Nagalwade",
          email: "neix@niexcord.app",
          role: "user",
        },
        token: "valid-token",
      })
    ) as jest.Mock;

    render(
      <AuthProvider>
        <LoginPage
          theme="dark"
          onToggleTheme={jest.fn()}
          onAuthenticated={onAuthenticated}
        />
      </AuthProvider>
    );

    // Reject short password via form validation alert
    fireEvent.change(screen.getByLabelText("Email or @username"), {
      target: { value: "neix@niexcord.app" },
    });
    fireEvent.change(screen.getByLabelText("Password"), {
      target: { value: "12" },
    });
    fireEvent.submit(screen.getByLabelText("Password"));

    const credentialAlert = await screen.findByRole("alert");
    expect(credentialAlert).toHaveTextContent(
      "Enter a valid email/@handle and password (min 4 characters)."
    );
    expect(onAuthenticated).not.toHaveBeenCalled();

    // Forgot password validation rejects malformed email then accepts valid email
    fireEvent.click(screen.getByRole("button", { name: "Forgot password?" }));
    fireEvent.change(screen.getByLabelText("Reset email address"), {
      target: { value: "not-an-email" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Send Reset Link" }));
    expect(screen.getByRole("alert")).toHaveTextContent(
      "Please enter a valid email address."
    );

    fireEvent.change(screen.getByLabelText("Reset email address"), {
      target: { value: "neix@niexcord.app" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Send Reset Link" }));

    const resetStatus = await screen.findByRole("status");
    expect(resetStatus).toHaveTextContent(
      "Password reset link sent to neix@niexcord.app. Check your inbox."
    );

    // Back to login with valid password succeeds
    fireEvent.click(screen.getByRole("button", { name: "Back to Login" }));
    fireEvent.change(screen.getByLabelText("Password"), {
      target: { value: "niexcord-2026" },
    });
    fireEvent.submit(screen.getByLabelText("Password"));

    await waitFor(() => {
      expect(onAuthenticated).toHaveBeenCalledWith("user");
    });
  });

  it("rejects empty Workspace task/note submissions and accepts valid entries", () => {
    const onAddTask = jest.fn();
    const onAddNote = jest.fn();

    render(
      <WorkspacePage
        tasks={[]}
        notes={[]}
        events={[]}
        onAddTask={onAddTask}
        onToggleTask={jest.fn()}
        onDeleteTask={jest.fn()}
        onAddNote={onAddNote}
        onAddEvent={jest.fn()}
        onOpenNiexAI={jest.fn()}
        onOpenRadio={jest.fn()}
      />
    );

    const taskInput = screen.getByLabelText("Quick add task");
    fireEvent.change(taskInput, { target: { value: "   " } });
    fireEvent.submit(taskInput);
    expect(onAddTask).not.toHaveBeenCalled();

    fireEvent.change(taskInput, { target: { value: "Ship FE-09 test suite" } });
    fireEvent.submit(taskInput);
    expect(onAddTask).toHaveBeenCalledWith("Ship FE-09 test suite", "Personal");

    // Switch to Notes and validate incomplete vs complete note submission
    fireEvent.click(screen.getByRole("button", { name: "Notes" }));
    fireEvent.change(screen.getByLabelText("Note title"), {
      target: { value: "Release Notes" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Save note" }));
    expect(onAddNote).not.toHaveBeenCalled();

    fireEvent.change(screen.getByLabelText("Note content"), {
      target: { value: "All role-based tests passing." },
    });
    fireEvent.click(screen.getByRole("button", { name: "Save note" }));
    expect(onAddNote).toHaveBeenCalledWith(
      "Release Notes",
      "All role-based tests passing."
    );
  });

  // Area 3: Tool-Result Component (ToolCallCard.tsx)
  it("renders ToolCallCard structured output-available KPIs, task table, and Workspace action", () => {
    const onOpenWorkspace = jest.fn();

    render(
      <ToolCallCard
        part={{
          toolCallId: "tool-overview-1",
          toolName: "queryWorkspaceOverviewTool",
          state: "output-available",
          input: { scope: "all", simulateError: false },
          output: {
            scope: "all",
            generatedAt: "Just now",
            metrics: {
              dueTasksCount: 3,
              completedTasksCount: 5,
              upcomingEventsCount: 2,
              activeDocksCount: 4,
            },
            tasks: [
              {
                id: "t-101",
                title: "Verify Playwright E2E flow",
                dueLabel: "Today",
                status: "Due",
                workspace: "Personal",
              },
              {
                id: "t-102",
                title: "Publish CI workflow",
                dueLabel: "Tomorrow",
                status: "Completed",
                workspace: "Team",
              },
            ],
            events: [
              {
                id: "e-1",
                title: "QA Sync",
                date: "2026-12-16",
                time: "04:00 PM",
                category: "Meeting",
              },
            ],
            dockActivity: [
              {
                dockId: "d-1",
                dockName: "Niexcord Core",
                unreadLabel: "4 new",
                lastActivity: "5m",
              },
            ],
          },
        }}
        onOpenWorkspace={onOpenWorkspace}
      />
    );

    expect(
      screen.getByRole("heading", { name: "Workspace Overview" })
    ).toBeInTheDocument();
    expect(screen.getByText("Due Tasks")).toBeInTheDocument();
    expect(screen.getByText("3")).toBeInTheDocument();
    expect(screen.getByText("5")).toBeInTheDocument();

    const table = screen.getByRole("table");
    expect(within(table).getByRole("columnheader", { name: "Task" })).toBeInTheDocument();
    expect(within(table).getByRole("columnheader", { name: "Scope" })).toBeInTheDocument();
    expect(
      within(table).getByRole("cell", { name: "Verify Playwright E2E flow" })
    ).toBeInTheDocument();
    expect(
      within(table).getByRole("cell", { name: "Publish CI workflow" })
    ).toBeInTheDocument();

    fireEvent.click(
      screen.getByRole("button", { name: "Open Workspace from tool result" })
    );
    expect(onOpenWorkspace).toHaveBeenCalledTimes(1);
  });

  it("renders ToolCallCard output-error alert with Retry button and confirmation-gated task controls", () => {
    const onRetryTool = jest.fn();
    const onConfirmTask = jest.fn();
    const onCancelTask = jest.fn();

    const { rerender } = render(
      <ToolCallCard
        part={{
          toolCallId: "tool-err-9",
          toolName: "queryWorkspaceOverviewTool",
          state: "output-error",
          input: { scope: "tasks", simulateError: true },
          errorText: "Workspace index unreachable.",
        }}
        onRetryTool={onRetryTool}
      />
    );

    const errorAlert = screen.getByRole("alert");
    expect(within(errorAlert).getByText("Workspace index unreachable.")).toBeInTheDocument();
    fireEvent.click(
      within(errorAlert).getByRole("button", { name: "Retry tool execution" })
    );
    expect(onRetryTool).toHaveBeenCalledTimes(1);

    rerender(
      <ToolCallCard
        part={{
          toolCallId: "tool-task-9",
          toolName: "createWorkspaceTaskTool",
          state: "output-available",
          input: {
            title: "Run GitHub Actions CI",
            priority: "high",
            dueDate: "Dec 16, 2026",
          },
          output: {
            taskId: "staged-9",
            title: "Run GitHub Actions CI",
            priority: "high",
            dueDate: "Dec 16, 2026",
            confirmationState: "awaiting",
          },
        }}
        onConfirmTask={onConfirmTask}
        onCancelTask={onCancelTask}
      />
    );

    expect(
      screen.getByRole("heading", { name: "Confirm New Workspace Task" })
    ).toBeInTheDocument();

    fireEvent.click(
      screen.getByRole("button", {
        name: "Confirm and add task Run GitHub Actions CI",
      })
    );
    expect(onConfirmTask).toHaveBeenCalledWith("tool-task-9", {
      title: "Run GitHub Actions CI",
      priority: "high",
      dueDate: "Dec 16, 2026",
    });

    fireEvent.click(
      screen.getByRole("button", {
        name: "Cancel adding task Run GitHub Actions CI",
      })
    );
    expect(onCancelTask).toHaveBeenCalledWith("tool-task-9");
  });

  // Area 4: FE-10 Semantic Landmarks, Skip Link, and Code-Split Suspense Routes
  it("exposes Skip to main content link, semantic landmarks, and lazy-loaded Settings route", async () => {
    window.history.pushState({}, "", "/chats");
    global.fetch = jest.fn(async () =>
      createJsonResponse({
        user: {
          id: "user-neix",
          handle: "neix",
          displayName: "Nehal Nagalwade",
          email: "neix@niexcord.app",
          role: "user",
        },
        token: "mock-user-token",
      })
    ) as jest.Mock;

    render(<App />);
    fireEvent.click(screen.getByRole("button", { name: "Demo User" }));

    const skipLink = await screen.findByRole("link", {
      name: "Skip to main content",
    });
    expect(skipLink).toHaveAttribute("href", "#main-content");
    expect(screen.getByRole("main")).toHaveAttribute("id", "main-content");
    expect(screen.getByRole("banner", { name: "Top application bar" })).toBeInTheDocument();
    expect(
      screen.getByRole("navigation", { name: "Main navigation" })
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Navigate to Settings" }));
    expect(
      await screen.findByRole("heading", { name: "Your account" })
    ).toBeInTheDocument();
  });

  // Area 5: FE-AA2 Lazy /3d-lab route, static fallback, and configurator controls
  it("lazy-loads /3d-lab from Niex AI, renders accessible static fallback, and updates artifact controls", async () => {
    window.history.pushState({}, "", "/niex-ai");
    global.fetch = jest.fn(async () =>
      createJsonResponse({
        user: {
          id: "user-neix",
          handle: "neix",
          displayName: "Nehal Nagalwade",
          email: "neix@niexcord.app",
          role: "user",
        },
        token: "mock-user-token",
      })
    ) as jest.Mock;

    render(<App />);
    fireEvent.click(screen.getByRole("button", { name: "Demo User" }));

    fireEvent.click(
      await screen.findByRole("button", { name: "Navigate to Niex AI" })
    );

    const open3DLabButton = await screen.findByRole("button", {
      name: "Open 3D Lab",
    });
    fireEvent.click(open3DLabButton);

    expect(
      await screen.findByRole("heading", {
        name: "Niexcord Core Artifact · 3D Lab",
      })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("region", {
        name: "Static 3D artifact fallback preview",
      })
    ).toBeInTheDocument();
    expect(screen.getByText("Static Preview Mode Active")).toBeInTheDocument();

    const cyanButton = screen.getByRole("button", {
      name: "Select Cyan accent",
    });
    fireEvent.click(cyanButton);
    expect(cyanButton).toHaveAttribute("aria-pressed", "true");
    expect(
      screen.getByRole("img", {
        name: "Static Niexcord Core Artifact preview in Cyan",
      })
    ).toBeInTheDocument();

    const wireframeButton = screen.getByRole("button", {
      name: "Toggle wireframe",
    });
    fireEvent.click(wireframeButton);
    expect(wireframeButton).toHaveAttribute("aria-pressed", "true");

    fireEvent.change(screen.getByLabelText("Metalness"), {
      target: { value: "0.90" },
    });
    fireEvent.change(screen.getByLabelText("Roughness"), {
      target: { value: "0.15" },
    });
    fireEvent.change(screen.getByLabelText("Auto-rotate speed"), {
      target: { value: "2.5" },
    });

    const pauseButton = screen.getByRole("button", {
      name: "Pause auto-rotation",
    });
    fireEvent.click(pauseButton);
    expect(
      screen.getByRole("button", { name: "Play auto-rotation" })
    ).toHaveAttribute("aria-pressed", "false");

    const hideControlsButton = screen.getByRole("button", {
      name: "Hide 3D controls",
    });
    fireEvent.click(hideControlsButton);
    expect(
      screen.queryByRole("region", { name: "3D Artifact Configurator" })
    ).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Show 3D controls" }));
    expect(
      screen.getByRole("region", { name: "3D Artifact Configurator" })
    ).toBeInTheDocument();
  });

  // Area 6: FE-AA3 Lazy /hero fullscreen shader route, static fallback, and navigation CTAs
  it("lazy-loads /hero from Niex AI, displays accessible hero copy and static fallback, and routes to Chats or Niex AI", async () => {
    window.history.pushState({}, "", "/chats");
    global.fetch = jest.fn(async () =>
      createJsonResponse({
        user: {
          id: "user-neix",
          handle: "neix",
          displayName: "Nehal Nagalwade",
          email: "neix@niexcord.app",
          role: "user",
        },
        token: "mock-user-token",
      })
    ) as jest.Mock;

    render(<App />);
    fireEvent.click(screen.getByRole("button", { name: "Demo User" }));

    fireEvent.click(
      await screen.findByRole("button", { name: "Navigate to Niex AI" })
    );
    fireEvent.click(
      await screen.findByRole("button", { name: "Open Shader Hero" })
    );

    const heroRegion = await screen.findByRole("region", {
      name: "Niexcord Signature Shader Hero",
    });
    expect(
      within(heroRegion).getByRole("heading", { name: "Niexcord" })
    ).toBeInTheDocument();
    expect(
      within(heroRegion).getByText("An element of connection.")
    ).toBeInTheDocument();
    expect(
      within(heroRegion).getByRole("img", {
        name: "Static OLED Aurora hero backdrop",
      })
    ).toBeInTheDocument();

    fireEvent.click(
      within(heroRegion).getByRole("button", { name: "Try Niex AI" })
    );
    expect(
      await screen.findByLabelText("Message Niex AI")
    ).toBeInTheDocument();

    fireEvent.click(
      await screen.findByRole("button", { name: "Open Shader Hero" })
    );
    fireEvent.click(
      await screen.findByRole("button", { name: "Enter Chats" })
    );
    expect(
      await screen.findByLabelText("Search chats")
    ).toBeInTheDocument();
  });

  // Area 7: FE-11 Production API input caps, history sanitization, and IP rate limit
  it("enforces message length cap, sanitizes history turns, and triggers 429 verdict on IP burst", () => {
    expect(NIEX_AI_MODEL_CONFIG.maxMessageLength).toBe(2000);
    expect(NIEX_AI_MODEL_CONFIG.maxHistoryTurns).toBe(10);

    const oversizedTurns = Array.from({ length: 14 }, (_, idx) => ({
      role: idx % 2 === 0 ? "user" : "assistant",
      content: `Turn ${idx}: ${"x".repeat(2500)}`,
    }));
    const sanitized = sanitizeNiexHistory([
      ...oversizedTurns,
      { role: "user", content: "   " },
    ]);
    expect(sanitized).toHaveLength(NIEX_AI_MODEL_CONFIG.maxHistoryTurns);
    expect(sanitized[0].content.length).toBe(
      NIEX_AI_MODEL_CONFIG.maxHistoryTurnLength
    );

    const limiter = createIpRateLimiter(3, 60_000);
    const startMs = 1_700_000_000_000;
    expect(limiter("198.51.100.77", startMs).allowed).toBe(true);
    expect(limiter("198.51.100.77", startMs + 100).allowed).toBe(true);
    expect(limiter("198.51.100.77", startMs + 200).allowed).toBe(true);

    const blocked = limiter("198.51.100.77", startMs + 300);
    expect(blocked.allowed).toBe(false);
    expect(blocked.retryAfterSeconds).toBeGreaterThanOrEqual(1);

    // Distinct IP remains unaffected
    expect(limiter("198.51.100.88", startMs + 300).allowed).toBe(true);

    // Window expiry resets quota
    expect(limiter("198.51.100.77", startMs + 60_500).allowed).toBe(true);
  });
});





