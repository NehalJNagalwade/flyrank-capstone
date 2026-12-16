import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { PlaygroundDemo } from "../../playground/PlaygroundDemo";
import { ErrorBoundary } from "../components/ErrorBoundary";
import { StatefulActionButton } from "../components/StatefulActionButton";
import { StreamingMarkdown } from "../components/StreamingMarkdown";
import { ToolCallCard } from "../components/ToolCallCard";
import App from "../App";

function createJsonResponse(payload: unknown, ok = true, status = 200): Response {
  return {
    ok,
    status,
    text: async () => JSON.stringify(payload),
    json: async () => payload,
  } as unknown as Response;
}

describe("Niexcord Security, RBAC, and Feature Integration Suite", () => {
  beforeEach(() => {
    window.localStorage.clear();
    window.history.pushState({}, "", "/chats");
    document.documentElement.classList.add("dark");

    global.fetch = jest.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = typeof input === "string" ? input : input.toString();

      if (url.includes("/api/auth/login")) {
        const body = init?.body ? (JSON.parse(String(init.body)) as { portal?: string }) : {};
        const portal = body.portal === "admin" ? "admin" : "user";
        return createJsonResponse({
          user:
            portal === "admin"
              ? {
                  id: "user-admin",
                  handle: "admin_neix",
                  displayName: "Niexcord Admin",
                  email: "admin@niexcord.app",
                  role: "admin",
                }
              : {
                  id: "user-neix",
                  handle: "neix",
                  displayName: "Nehal Nagalwade",
                  email: "neix@niexcord.app",
                  role: "user",
                },
          token: `mock-${portal}-token`,
          provider: "local",
        });
      }

      if (url.includes("/api/auth/forgot-password")) {
        return createJsonResponse({ ok: true });
      }

      if (url.includes("/api/auth/logout")) {
        return createJsonResponse({ ok: true });
      }

      if (url.includes("/api/health")) {
        return createJsonResponse({
          status: "OK",
          service: "niexcord-web",
          version: "1.5.0",
          uptimeSeconds: 42,
          timestamp: "2026-12-14T00:00:00.000Z",
          geminiConfigured: false,
          supabaseConfigured: false,
          apiLatencyMs: 3,
          environment: "test",
        });
      }

      if (url.includes("/api/niex-ai")) {
        return createJsonResponse({
          reply: "Here is a focused schedule for @neix in Niexcord.",
          model: "niex-offline-demo",
          demoMode: true,
        });
      }

      return createJsonResponse({}, false, 404);
    }) as jest.Mock;
  });

  it("protects private routes behind /login and never exposes private DMs while unauthenticated", () => {
    render(<App />);

    expect(screen.getByText("Sign in to Niexcord")).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: "User Portal" })).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: "Admin Portal" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Demo User" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Demo Admin" })).toBeInTheDocument();
    expect(screen.queryByText("@lucifer_ux")).not.toBeInTheDocument();
    expect(screen.queryByText("Your next conversation starts here")).not.toBeInTheDocument();
  });

  it("keeps /health unlisted from user sidebar yet accessible via direct URL", async () => {
    window.history.pushState({}, "", "/health");
    render(<App />);

    await waitFor(() => {
      expect(screen.getByText("System Health")).toBeInTheDocument();
    });
    expect(screen.getByText("OK")).toBeInTheDocument();
    expect(screen.getByText("1.5.0")).toBeInTheDocument();
    expect(screen.getByLabelText("Health telemetry JSON")).toBeInTheDocument();
  });

  it("enforces User vs Admin RBAC: blocks /admin for standard users, allows logout, and unlocks /admin for admins", async () => {
    render(<App />);

    fireEvent.click(screen.getByRole("button", { name: "Demo User" }));
    await waitFor(() => {
      expect(screen.getByText("© 2026 Nehal Nagalwade")).toBeInTheDocument();
    });

    // Standard user must NOT see Admin or Health links in the sidebar
    expect(screen.queryByRole("button", { name: "Navigate to Admin" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Navigate to Health" })).not.toBeInTheDocument();

    // Direct navigation to /admin for non-admin renders 403 Access Restricted
    window.history.pushState({}, "", "/admin");
    fireEvent(window, new PopStateEvent("popstate"));
    await waitFor(() => {
      expect(screen.getByText("403 Access Restricted")).toBeInTheDocument();
    });

    // Return to Chats, open Settings, verify proxy email + alias toggle, and Log out
    fireEvent.click(screen.getByRole("button", { name: "Return to Chats" }));
    fireEvent.click(screen.getByRole("button", { name: "Navigate to Settings" }));
    expect(await screen.findByText("neix@niexcord.app")).toBeInTheDocument();
    expect(document.body.textContent).not.toMatch(/@gmail\.com/i);

    const proxyToggle = screen.getByRole("switch", { name: "Toggle proxy email alias" });
    fireEvent.click(proxyToggle);
    expect(proxyToggle).toHaveAttribute("aria-checked", "true");
    expect(screen.getByText("neix.proxy@relay.niexcord.app")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Log out @neix" }));

    await waitFor(() => {
      expect(screen.getByText("Sign in to Niexcord")).toBeInTheDocument();
    });

    // Sign in via Demo Admin and verify full Admin Control Panel access
    fireEvent.click(screen.getByRole("button", { name: "Demo Admin" }));
    await waitFor(() => {
      expect(screen.getByText("Admin Control Panel")).toBeInTheDocument();
    });
    expect(screen.getByRole("button", { name: "Navigate to Admin" })).toBeInTheDocument();
    expect(screen.getByText("User & Role Directory")).toBeInTheDocument();
    expect(screen.getByText("Security Audit Logs")).toBeInTheDocument();
  });

  it("supports real-time 2-way DMs in /chats and interactive Notifications Center", async () => {
    render(<App />);
    fireEvent.click(screen.getByRole("button", { name: "Demo User" }));

    await waitFor(() => {
      expect(screen.getByRole("heading", { name: "Chats" })).toBeInTheDocument();
    });

    // Default active thread (@lucifer_ux) displays history and accepts new messages
    expect(screen.getByRole("heading", { name: "lucifer_ux" })).toBeInTheDocument();
    const dmInput = screen.getByLabelText("Direct message input");
    fireEvent.change(dmInput, {
      target: { value: "Reviewing the dark mode contrast tokens now." },
    });
    fireEvent.click(screen.getByRole("button", { name: "Send direct message" }));

    expect(
      screen.getAllByText("Reviewing the dark mode contrast tokens now.").length
    ).toBeGreaterThanOrEqual(2);

    // Notifications Center opens and marks items read
    fireEvent.click(screen.getByRole("button", { name: /Navigate to Notifications/i }));
    expect(screen.getByRole("heading", { name: "Notifications" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Mark all as read" }));
    expect(screen.queryByText(/· \d+ unread/)).not.toBeInTheDocument();
  });

  it("opens PostDetailModal in /docks, reports a post, and surfaces it in the Admin moderation queue", async () => {
    render(<App />);
    fireEvent.click(screen.getByRole("button", { name: "Demo User" }));
    await waitFor(() => {
      expect(screen.getByRole("button", { name: "Navigate to Docks" })).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole("button", { name: "Navigate to Docks" }));
    fireEvent.click(screen.getByRole("button", { name: "Open The Ace Base channels" }));
    expect(screen.getByText("Active Proxy Mask")).toBeInTheDocument();

    fireEvent.click(
      screen.getByRole("button", {
        name: /Open post details: Shipping a zero-dependency WebSocket/i,
      })
    );

    expect(screen.getByText("Threaded Replies")).toBeInTheDocument();
    const replyInput = screen.getByLabelText("Reply text");
    fireEvent.change(replyInput, {
      target: { value: "Tested 15s keepalive frames and battery usage stayed flat." },
    });
    fireEvent.click(screen.getByRole("button", { name: "Send reply" }));
    expect(
      screen.getByText("Tested 15s keepalive frames and battery usage stayed flat.")
    ).toBeInTheDocument();

    // Report post to admin queue
    fireEvent.click(
      screen.getByRole("button", { name: "Report post to admin moderation queue" })
    );
    expect(screen.getByText("Reported to Admin")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Close post details" }));

    // Switch to Admin account (React state preserves reported queue across same shell session)
    fireEvent.click(screen.getByRole("button", { name: "Navigate to Settings" }));
    fireEvent.click(await screen.findByRole("button", { name: "Log out @neix" }));
    await waitFor(() => {
      expect(screen.getByRole("button", { name: "Demo Admin" })).toBeInTheDocument();
    });
    fireEvent.click(screen.getByRole("button", { name: "Demo Admin" }));

    await waitFor(() => {
      expect(screen.getByText("Admin Control Panel")).toBeInTheDocument();
    });
    expect(
      screen.getByText(/Shipping a zero-dependency WebSocket presence layer/i)
    ).toBeInTheDocument();
  });

  it("toggles between Dark OLED and Pure Light themes and calls server-safe Niex AI", async () => {
    render(<App />);
    expect(document.documentElement.classList.contains("dark")).toBe(true);

    const lightButtons = screen.getAllByRole("button", {
      name: /Switch to light theme/i,
    });
    fireEvent.click(lightButtons[0]);
    expect(document.documentElement.classList.contains("dark")).toBe(false);

    const darkButtons = screen.getAllByRole("button", {
      name: /Switch to dark theme/i,
    });
    fireEvent.click(darkButtons[0]);
    expect(document.documentElement.classList.contains("dark")).toBe(true);

    fireEvent.click(screen.getByRole("button", { name: "Demo User" }));
    await waitFor(() => {
      expect(screen.getByRole("button", { name: "Navigate to Niex AI" })).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole("button", { name: "Navigate to Niex AI" }));
    const composer = screen.getByLabelText("Message Niex AI");
    fireEvent.change(composer, { target: { value: "Plan my week" } });
    fireEvent.click(screen.getByRole("button", { name: "Send message to Niex AI" }));

    await waitFor(() => {
      expect(
        screen.getByText("Here is a focused schedule for @neix in Niexcord.")
      ).toBeInTheDocument();
    });
  });

  it("supports Forgot Password reset link flow on User and Admin portals with zero personal Gmail addresses rendered", async () => {
    const { container } = render(<App />);

    expect(container.textContent).not.toMatch(/@gmail\.com/i);

    // User portal Forgot Password flow
    fireEvent.click(screen.getByRole("button", { name: "Forgot password?" }));
    expect(screen.getByText("Reset your password")).toBeInTheDocument();

    const resetInput = screen.getByLabelText("Reset email address");
    fireEvent.change(resetInput, { target: { value: "invalid-email" } });
    fireEvent.click(screen.getByRole("button", { name: "Send Reset Link" }));
    expect(screen.getByText("Please enter a valid email address.")).toBeInTheDocument();

    fireEvent.change(resetInput, { target: { value: "neix@niexcord.app" } });
    fireEvent.click(screen.getByRole("button", { name: "Send Reset Link" }));

    await waitFor(() => {
      expect(
        screen.getByText("Password reset link sent to neix@niexcord.app. Check your inbox.")
      ).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole("button", { name: "Back to Login" }));
    expect(screen.getByText("Sign in to Niexcord")).toBeInTheDocument();

    // Admin portal Forgot Password flow
    fireEvent.click(screen.getByRole("tab", { name: "Admin Portal" }));
    fireEvent.click(screen.getByRole("button", { name: "Forgot password?" }));
    fireEvent.change(screen.getByLabelText("Reset email address"), {
      target: { value: "admin@niexcord.app" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Send Reset Link" }));

    await waitFor(() => {
      expect(
        screen.getByText("Password reset link sent to admin@niexcord.app. Check your inbox.")
      ).toBeInTheDocument();
    });

    expect(container.textContent).not.toMatch(/@gmail\.com/i);
  });

  it("handles non-JSON /api/niex-ai responses gracefully and persists authenticated user + created Moment across refresh", async () => {
    global.fetch = jest.fn(async (input: RequestInfo | URL) => {
      const url = typeof input === "string" ? input : input.toString();
      if (url.includes("/api/auth/login")) {
        return createJsonResponse({
          user: {
            id: "user-neix",
            handle: "neix",
            displayName: "Nehal Nagalwade",
            email: "neix@niexcord.app",
            role: "user",
          },
          token: "mock-token",
          provider: "local",
        });
      }
      if (url.includes("/api/niex-ai")) {
        return {
          ok: false,
          status: 404,
          text: async () => "The page could not be found",
          json: async () => {
            throw new SyntaxError("Unexpected token 'T'");
          },
        } as unknown as Response;
      }
      return createJsonResponse({}, false, 404);
    }) as jest.Mock;

    const firstRender = render(<App />);
    fireEvent.click(screen.getByRole("button", { name: "Demo User" }));
    await waitFor(() => {
      expect(screen.getByRole("button", { name: "Navigate to Niex AI" })).toBeInTheDocument();
    });

    // Niex AI never crashes on non-JSON 404 HTML/text body
    fireEvent.click(screen.getByRole("button", { name: "Navigate to Niex AI" }));
    fireEvent.change(screen.getByLabelText("Message Niex AI"), {
      target: { value: "Plan my week" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Send message to Niex AI" }));

    await waitFor(() => {
      expect(
        screen.getByText(/Focused Sprint Plan for @neix/i)
      ).toBeInTheDocument();
    });

    // Create a Moment post and open mobile Search & Trending drawer
    fireEvent.click(screen.getByRole("button", { name: "Navigate to Moments" }));
    fireEvent.change(screen.getByLabelText("Share a moment"), {
      target: { value: "Persisted across browser reload." },
    });
    fireEvent.click(screen.getByRole("button", { name: "Post Moment" }));
    expect(screen.getByText("Persisted across browser reload.")).toBeInTheDocument();

    fireEvent.click(
      screen.getByRole("button", { name: "Open Moments search and trending drawer" })
    );
    expect(
      screen.getByRole("dialog", { name: "Search Moments and Trending" })
    ).toBeInTheDocument();
    fireEvent.click(
      screen.getByRole("button", { name: "Close search and trending drawer" })
    );

    // Check Chats mobile master-detail back control
    fireEvent.click(screen.getByRole("button", { name: "Navigate to Chats" }));
    fireEvent.click(screen.getByRole("button", { name: /@lucifer_ux/i }));
    expect(
      screen.getByRole("button", { name: "Back to conversations" })
    ).toBeInTheDocument();

    // Unmount and remount to simulate browser reload on /moments
    firstRender.unmount();
    window.history.pushState({}, "", "/moments");
    render(<App />);

    expect(screen.getAllByText("@neix").length).toBeGreaterThanOrEqual(2);
    expect(screen.getByText("Persisted across browser reload.")).toBeInTheDocument();
  });

  it("validates W3C ARIA Playground Modal, Tabs, and Disclosure keyboard interactions", () => {
    render(<PlaygroundDemo />);

    // Tabs: roving tabIndex and ArrowRight / End / Home
    const dialogTab = screen.getByRole("tab", { name: "Dialog Pattern" });
    const tabsTab = screen.getByRole("tab", { name: "Tabs Pattern" });
    const disclosureTab = screen.getByRole("tab", { name: "Disclosure Pattern" });

    expect(dialogTab).toHaveAttribute("aria-selected", "true");
    expect(dialogTab).toHaveAttribute("tabindex", "0");
    expect(tabsTab).toHaveAttribute("tabindex", "-1");

    dialogTab.focus();
    fireEvent.keyDown(dialogTab, { key: "ArrowRight" });
    expect(tabsTab).toHaveAttribute("aria-selected", "true");
    expect(document.activeElement).toBe(tabsTab);

    fireEvent.keyDown(tabsTab, { key: "End" });
    expect(disclosureTab).toHaveAttribute("aria-selected", "true");

    fireEvent.keyDown(disclosureTab, { key: "Home" });
    expect(dialogTab).toHaveAttribute("aria-selected", "true");

    // Disclosure: Enter/Space toggles aria-expanded
    const disclosureBtn = screen.getByRole("button", {
      name: /Inspect keyboard and focus guarantees/i,
    });
    expect(disclosureBtn).toHaveAttribute("aria-expanded", "false");
    fireEvent.keyDown(disclosureBtn, { key: "Enter" });
    expect(disclosureBtn).toHaveAttribute("aria-expanded", "true");
    fireEvent.keyDown(disclosureBtn, { key: " " });
    expect(disclosureBtn).toHaveAttribute("aria-expanded", "false");

    // Modal: opens, focuses inside, closes on Escape, and restores focus to trigger
    const openModalBtn = screen.getByRole("button", { name: "Open Accessible Modal" });
    openModalBtn.focus();
    fireEvent.click(openModalBtn);

    const dialog = screen.getByRole("dialog", { name: "Accessible Focus-Trapped Dialog" });
    expect(dialog).toHaveAttribute("aria-modal", "true");
    expect(document.activeElement).toBe(
      screen.getByRole("button", { name: "Close modal" })
    );

    fireEvent.keyDown(document, { key: "Escape" });
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(document.activeElement).toBe(openModalBtn);
  });

  it("streams SSE tokens in Niex AI with thinking handoff, Stop cancellation preserving partial tokens, Jump to latest, and mobile Settings Back button", async () => {
    const encoder = new TextEncoder();
    let releaseFirstChunk!: () => void;
    let releaseSecondChunk!: () => void;
    const firstChunkGate = new Promise<void>((resolve) => {
      releaseFirstChunk = resolve;
    });
    const secondChunkGate = new Promise<void>((resolve) => {
      releaseSecondChunk = resolve;
    });
    let aiCallCount = 0;

    global.fetch = jest.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = typeof input === "string" ? input : input.toString();
      if (url.includes("/api/auth/login")) {
        return createJsonResponse({
          user: {
            id: "user-neix",
            handle: "neix",
            displayName: "Nehal Nagalwade",
            email: "neix@niexcord.app",
            role: "user",
          },
          token: "mock-token",
          provider: "local",
        });
      }

      if (url.includes("/api/niex-ai")) {
        aiCallCount += 1;
        if (aiCallCount === 1) {
          let readStep = 0;
          const mockReader = {
            read: jest.fn(async (): Promise<{ done: boolean; value?: Uint8Array }> => {
              if (readStep === 0) {
                readStep += 1;
                await firstChunkGate;
                return {
                  done: false,
                  value: encoder.encode('data: {"token":"Streaming **partial"}\n\n'),
                };
              }
              if (readStep === 1) {
                readStep += 1;
                await secondChunkGate;
                if (init?.signal?.aborted) {
                  return { done: true };
                }
                return {
                  done: false,
                  value: encoder.encode('data: {"token":" response**"}\n\ndata: [DONE]\n\n'),
                };
              }
              return { done: true };
            }),
            cancel: jest.fn(async () => undefined),
          };
          return {
            ok: true,
            status: 200,
            body: {
              getReader: () => mockReader,
            },
          } as unknown as Response;
        }

        return createJsonResponse({
          reply: "Follow-up **complete** right away.",
          model: "gemini-2.5-flash",
          demoMode: false,
        });
      }

      return createJsonResponse({}, false, 404);
    }) as jest.Mock;

    render(<App />);
    fireEvent.click(screen.getByRole("button", { name: "Demo User" }));
    await waitFor(() => {
      expect(screen.getByRole("button", { name: "Navigate to Niex AI" })).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole("button", { name: "Navigate to Niex AI" }));
    const composer = screen.getByLabelText("Message Niex AI");
    fireEvent.change(composer, { target: { value: "Stream sprint checklist" } });
    fireEvent.click(screen.getByRole("button", { name: "Send message to Niex AI" }));

    // 1. Thinking indicator & Stop button immediately visible before first token arrives
    expect(screen.getByText("Niex AI is thinking...")).toBeInTheDocument();
    const stopBtn = screen.getByRole("button", { name: "Stop AI response" });
    expect(stopBtn).toBeInTheDocument();

    // 2. Emit first SSE chunk with partial bold delimiter and verify handoff
    releaseFirstChunk();
    await waitFor(() => {
      expect(screen.queryByText("Niex AI is thinking...")).not.toBeInTheDocument();
    });
    expect(screen.getByText(/Streaming/)).toBeInTheDocument();

    // 3. Stop mid-stream -> preserves partial tokens and re-enables Send immediately
    fireEvent.click(stopBtn);
    releaseSecondChunk();
    await waitFor(() => {
      expect(screen.getByRole("button", { name: "Send message to Niex AI" })).toBeInTheDocument();
    });
    expect(screen.getByText(/Streaming/)).toBeInTheDocument();

    // 4. Send a follow-up prompt immediately
    fireEvent.change(composer, { target: { value: "Send next item" } });
    fireEvent.click(screen.getByRole("button", { name: "Send message to Niex AI" }));
    await waitFor(() => {
      expect(screen.getByText("complete")).toBeInTheDocument();
    });

    // 5. Smart auto-scroll releases pin and reveals "Jump to latest" when user scrolls up
    const scrollRegion = screen.getByLabelText("Niex AI message history");
    Object.defineProperty(scrollRegion, "scrollHeight", { value: 1200, configurable: true });
    Object.defineProperty(scrollRegion, "clientHeight", { value: 400, configurable: true });
    Object.defineProperty(scrollRegion, "scrollTop", {
      value: 100,
      writable: true,
      configurable: true,
    });
    fireEvent.scroll(scrollRegion);

    const jumpBtn = screen.getByRole("button", { name: "Jump to latest" });
    expect(jumpBtn).toBeInTheDocument();
    fireEvent.click(jumpBtn);
    expect(screen.queryByRole("button", { name: "Jump to latest" })).not.toBeInTheDocument();

    // 6. Mobile Settings master-detail Back button
    fireEvent.click(screen.getByRole("button", { name: "Navigate to Settings" }));
    fireEvent.click(await screen.findByRole("button", { name: "Appearance" }));
    const backSettingsBtn = screen.getByRole("button", { name: "Back to settings menu" });
    expect(backSettingsBtn).toBeInTheDocument();
    fireEvent.click(backSettingsBtn);
    expect(screen.getByRole("heading", { name: "Settings" })).toBeInTheDocument();
  });

  it("renders partial markdown bold and unclosed code fences safely while streaming", () => {
    const { rerender } = render(
      <StreamingMarkdown
        content={"### Sprint Plan\n- Check **incomplete bold\n```ts\nconst ok = true;"}
        isStreaming={true}
      />
    );

    expect(screen.getByText("Sprint Plan")).toBeInTheDocument();
    expect(screen.getByText("streaming...")).toBeInTheDocument();
    expect(screen.getByText("const ok = true;")).toBeInTheDocument();

    rerender(
      <StreamingMarkdown
        content={"### Sprint Plan\n- Check **complete bold**\n```ts\nconst ok = true;\n```"}
        isStreaming={false}
      />
    );
    expect(screen.queryByText("streaming...")).not.toBeInTheDocument();
    expect(screen.getByText("complete bold")).toBeInTheDocument();
  });

  it("renders all 4 ToolCallCard lifecycle states cleanly without raw JSON", () => {
    const onRetry = jest.fn();
    const onOpenWorkspace = jest.fn();

    const { rerender } = render(
      <ToolCallCard
        part={{
          toolCallId: "t-1",
          toolName: "queryWorkspaceOverviewTool",
          state: "input-streaming",
          partialInputText: 'Preparing scope="all"...',
        }}
        onRetryTool={onRetry}
        onOpenWorkspace={onOpenWorkspace}
      />
    );
    expect(screen.getByText("Building parameters")).toBeInTheDocument();
    expect(screen.getByText('Preparing scope="all"...')).toBeInTheDocument();

    rerender(
      <ToolCallCard
        part={{
          toolCallId: "t-1",
          toolName: "queryWorkspaceOverviewTool",
          state: "input-available",
          input: { scope: "all", simulateError: false },
        }}
        onRetryTool={onRetry}
        onOpenWorkspace={onOpenWorkspace}
      />
    );
    expect(screen.getByText("Running validated tool")).toBeInTheDocument();
    expect(screen.getByText("all")).toBeInTheDocument();

    rerender(
      <ToolCallCard
        part={{
          toolCallId: "t-1",
          toolName: "queryWorkspaceOverviewTool",
          state: "output-available",
          input: { scope: "all", simulateError: false },
          output: {
            scope: "all",
            generatedAt: "Just now",
            metrics: {
              dueTasksCount: 2,
              completedTasksCount: 1,
              upcomingEventsCount: 3,
              activeDocksCount: 2,
            },
            tasks: [
              {
                id: "task-1",
                title: "Ship FE-07 Zod tool cards",
                dueLabel: "Today",
                status: "Due",
                workspace: "Personal",
              },
            ],
            events: [
              {
                id: "evt-1",
                title: "Design Critique",
                date: "2026-12-14",
                time: "02:00 PM",
                category: "Focus",
              },
            ],
            dockActivity: [
              {
                dockId: "dock-1",
                dockName: "Niexcord Official",
                unreadLabel: "10 new messages",
                lastActivity: "2w",
              },
            ],
          },
        }}
        onRetryTool={onRetry}
        onOpenWorkspace={onOpenWorkspace}
      />
    );
    expect(screen.getByText("Workspace Overview")).toBeInTheDocument();
    expect(screen.getByText("Ship FE-07 Zod tool cards")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Open Workspace from tool result" }));
    expect(onOpenWorkspace).toHaveBeenCalledTimes(1);

    rerender(
      <ToolCallCard
        part={{
          toolCallId: "t-1",
          toolName: "queryWorkspaceOverviewTool",
          state: "output-error",
          input: { scope: "all", simulateError: true },
          errorText: "Workspace telemetry sync failed (simulated).",
        }}
        onRetryTool={onRetry}
      />
    );
    expect(screen.getByRole("alert")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Retry tool execution" }));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it("moves Notifications to the top header Bell, supports Workspace Today/Calendar/Notes tabs, and runs Niex AI tools with Retry & Confirm gating", async () => {
    const encoder = new TextEncoder();
    global.fetch = jest.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = typeof input === "string" ? input : input.toString();
      if (url.includes("/api/auth/login")) {
        return createJsonResponse({
          user: {
            id: "user-neix",
            handle: "neix",
            displayName: "Nehal Nagalwade",
            email: "neix@niexcord.app",
            role: "user",
          },
          token: "mock-token",
          provider: "local",
        });
      }

      if (url.includes("/api/niex-ai")) {
        const body = init?.body ? (JSON.parse(String(init.body)) as { message?: string }) : {};
        const msg = (body.message ?? "").toLowerCase();

        const sseFrames = msg.includes("error")
          ? [
              'data: {"toolPart":{"toolCallId":"tool-err-1","toolName":"queryWorkspaceOverviewTool","state":"input-streaming","partialInputText":"Preparing scope=\\"all\\", simulateError=true..."}}\n\n',
              'data: {"toolPart":{"toolCallId":"tool-err-1","toolName":"queryWorkspaceOverviewTool","state":"input-available","input":{"scope":"all","simulateError":true}}}\n\n',
              'data: {"toolPart":{"toolCallId":"tool-err-1","toolName":"queryWorkspaceOverviewTool","state":"output-error","input":{"scope":"all","simulateError":true},"errorText":"Workspace telemetry sync failed (simulated)."}}\n\n',
              'data: {"token":"Tool failed. Use **Retry Tool** above."}\n\n',
              "data: [DONE]\n\n",
            ]
          : [
              'data: {"toolPart":{"toolCallId":"tool-task-1","toolName":"createWorkspaceTaskTool","state":"input-streaming","partialInputText":"Staging task..."}}\n\n',
              'data: {"toolPart":{"toolCallId":"tool-task-1","toolName":"createWorkspaceTaskTool","state":"input-available","input":{"title":"Finalize December 2026 release checklist","priority":"high","dueDate":"Dec 16, 2026"}}}\n\n',
              'data: {"toolPart":{"toolCallId":"tool-task-1","toolName":"createWorkspaceTaskTool","state":"output-available","input":{"title":"Finalize December 2026 release checklist","priority":"high","dueDate":"Dec 16, 2026"},"output":{"taskId":"staged-1","title":"Finalize December 2026 release checklist","priority":"high","dueDate":"Dec 16, 2026","confirmationState":"awaiting"}}}\n\n',
              'data: {"token":"Confirm or cancel the staged task above."}\n\n',
              "data: [DONE]\n\n",
            ];

        let idx = 0;
        const mockReader = {
          read: jest.fn(async (): Promise<{ done: boolean; value?: Uint8Array }> => {
            if (idx >= sseFrames.length) return { done: true };
            const frame = sseFrames[idx++];
            return { done: false, value: encoder.encode(frame) };
          }),
          cancel: jest.fn(async () => undefined),
        };

        return {
          ok: true,
          status: 200,
          body: { getReader: () => mockReader },
        } as unknown as Response;
      }

      return createJsonResponse({}, false, 404);
    }) as jest.Mock;

    render(<App />);
    fireEvent.click(screen.getByRole("button", { name: "Demo User" }));
    await waitFor(() => {
      expect(screen.getByLabelText("Primary sidebar")).toBeInTheDocument();
    });

    // 1. Notifications removed from left sidebar, placed in top header bar Bell icon
    const sidebar = screen.getByLabelText("Primary sidebar");
    expect(within(sidebar).queryByRole("button", { name: /Notifications/i })).not.toBeInTheDocument();

    const topBar = screen.getByLabelText("Top application bar");
    const bellBtn = within(topBar).getByRole("button", { name: /Navigate to Notifications/i });
    expect(bellBtn).toBeInTheDocument();

    // 2. Navigate to Workspace and verify Today | Calendar | Notes sub-tabs
    fireEvent.click(within(sidebar).getByRole("button", { name: "Navigate to Workspace" }));
    const workspaceTabs = screen.getByRole("tablist", { name: "Workspace sections" });
    expect(within(workspaceTabs).getByRole("tab", { name: "Today" })).toBeInTheDocument();
    expect(within(workspaceTabs).getByRole("tab", { name: "Calendar" })).toBeInTheDocument();
    expect(within(workspaceTabs).getByRole("tab", { name: "Notes" })).toBeInTheDocument();
    fireEvent.click(within(workspaceTabs).getByRole("tab", { name: "Calendar" }));
    expect(within(workspaceTabs).getByRole("tab", { name: "Calendar" })).toHaveAttribute(
      "aria-selected",
      "true"
    );

    // 3. Open Niex AI and run error simulation preset + Retry Tool + Confirmation-gated task tool
    fireEvent.click(within(sidebar).getByRole("button", { name: "Navigate to Niex AI" }));
    fireEvent.click(screen.getByRole("button", { name: "Test Tool Error State" }));

    await waitFor(() => {
      expect(screen.getByRole("button", { name: "Retry tool execution" })).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole("button", { name: "Retry tool execution" }));
    await waitFor(() => {
      expect(screen.getByText("Workspace Overview")).toBeInTheDocument();
    });

    // 4. Confirmation-gated createWorkspaceTaskTool adds task to Workspace only after clicking Confirm
    fireEvent.click(screen.getByRole("button", { name: "Add Workspace Task" }));
    await waitFor(() => {
      expect(screen.getByText("Confirm New Workspace Task")).toBeInTheDocument();
    });

    fireEvent.click(
      screen.getByRole("button", { name: /Confirm and add task/i })
    );
    expect(screen.getByText("Workspace Task Added")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Open Workspace" }));
    expect(
      screen.getByText("Finalize December 2026 release checklist")
    ).toBeInTheDocument();
  });

  it("handles mid-stream SSE failure and 429 rate limits by preserving partial tokens and recovering via guarded Retry this message", async () => {
    const encoder = new TextEncoder();
    let callCount = 0;

    global.fetch = jest.fn(async (input: RequestInfo | URL) => {
      const url = typeof input === "string" ? input : input.toString();
      if (url.includes("/api/auth/login")) {
        return createJsonResponse({
          user: {
            id: "user-neix",
            handle: "neix",
            displayName: "Nehal Nagalwade",
            email: "neix@niexcord.app",
            role: "user",
          },
          token: "mock-token",
          provider: "local",
        });
      }

      if (url.includes("/api/niex-ai")) {
        callCount += 1;
        // Call 1: Mid-stream SSE drop after partial tokens
        if (callCount === 1) {
          const frames = [
            'data: {"token":"Inspecting workspace context... "}\n\n',
            'data: {"token":"streaming **partial"}\n\n',
            'data: {"error":"Stream interrupted mid-response (simulated connection drop).","code":"MID_STREAM_DROP"}\n\n',
          ];
          let idx = 0;
          const mockReader = {
            read: jest.fn(async (): Promise<{ done: boolean; value?: Uint8Array }> => {
              if (idx >= frames.length) return { done: true };
              return { done: false, value: encoder.encode(frames[idx++]) };
            }),
            cancel: jest.fn(async () => undefined),
          };
          return {
            ok: true,
            status: 200,
            body: { getReader: () => mockReader },
          } as unknown as Response;
        }

        // Call 2: Retry succeeds
        if (callCount === 2) {
          return createJsonResponse({
            reply: "Recovered **full plan** cleanly.",
            model: "gemini-2.5-flash",
            demoMode: false,
          });
        }

        // Call 3: HTTP 429 rate limit
        return createJsonResponse(
          {
            error:
              "Rate limit reached (429). Too many requests — please wait a moment and retry.",
          },
          false,
          429
        );
      }

      return createJsonResponse({}, false, 404);
    }) as jest.Mock;

    render(<App />);
    fireEvent.click(screen.getByRole("button", { name: "Demo User" }));
    await waitFor(() => {
      expect(screen.getByRole("button", { name: "Navigate to Niex AI" })).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole("button", { name: "Navigate to Niex AI" }));
    fireEvent.click(screen.getByRole("button", { name: "Test Mid-Stream Drop" }));

    // Asserts partial tokens preserved + error UI + Retry this message button rendered
    await waitFor(() => {
      expect(
        screen.getByRole("button", { name: "Retry this message" })
      ).toBeInTheDocument();
    });
    expect(screen.getByText(/Inspecting workspace context/)).toBeInTheDocument();
    expect(
      screen.getByText("Stream interrupted mid-response (simulated connection drop).")
    ).toBeInTheDocument();

    // Retry replaces failed message in place without duplicating user prompt
    const retryBtn = screen.getByRole("button", { name: "Retry this message" });
    fireEvent.click(retryBtn);
    await waitFor(() => {
      expect(screen.getByText("full plan")).toBeInTheDocument();
    });
    expect(screen.queryByRole("button", { name: "Retry this message" })).not.toBeInTheDocument();
    const messageHistory = screen.getByLabelText("Niex AI message history");
    expect(within(messageHistory).getAllByText("Stream sprint checklist")).toHaveLength(1);

    // 429 rate limit renders dedicated rate-limit alert and Retry button
    fireEvent.click(screen.getByRole("button", { name: "Test 429 Limit" }));
    await waitFor(() => {
      expect(screen.getByText("Rate Limit Reached (429)")).toBeInTheDocument();
    });
    expect(
      screen.getByRole("button", { name: "Retry this message" })
    ).toBeInTheDocument();
  });

  it("supports ChatGPT-style multi-thread history, mobile drawer, thread deletion with Undo, ErrorBoundary fallback, and actionable empty states", async () => {
    render(<App />);
    fireEvent.click(screen.getByRole("button", { name: "Demo User" }));
    await waitFor(() => {
      expect(screen.getByRole("button", { name: "Navigate to Niex AI" })).toBeInTheDocument();
    });

    // Multi-thread creation, auto-titling, switching, mobile drawer, and delete + undo
    fireEvent.click(screen.getByRole("button", { name: "Navigate to Niex AI" }));
    fireEvent.change(screen.getByLabelText("Message Niex AI"), {
      target: { value: "First saved thread topic" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Send message to Niex AI" }));
    await waitFor(() => {
      expect(
        screen.getByText("Here is a focused schedule for @neix in Niexcord.")
      ).toBeInTheDocument();
    });

    // Open mobile History drawer and create a new thread
    fireEvent.click(screen.getByRole("button", { name: "Open conversation history" }));
    const historyDrawer = screen.getByRole("dialog", { name: "Conversation history" });
    fireEvent.click(within(historyDrawer).getByRole("button", { name: "New Chat" }));
    expect(screen.queryByRole("dialog", { name: "Conversation history" })).not.toBeInTheDocument();

    // Send prompt in second thread, then delete it and verify Undo restores it
    fireEvent.change(screen.getByLabelText("Message Niex AI"), {
      target: { value: "Second thread topic" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Send message to Niex AI" }));
    await waitFor(() => {
      expect(
        screen.getByRole("button", { name: "Delete conversation Second thread topic" })
      ).toBeInTheDocument();
    });

    fireEvent.click(
      screen.getByRole("button", { name: "Delete conversation Second thread topic" })
    );
    expect(screen.getByText(/Deleted “Second thread topic”/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Undo" }));
    expect(
      screen.getByRole("button", { name: "Delete conversation Second thread topic" })
    ).toBeInTheDocument();

    // Actionable empty states in Chats and Moments
    fireEvent.click(screen.getByRole("button", { name: "Navigate to Chats" }));
    fireEvent.change(screen.getByLabelText("Search chats"), {
      target: { value: "nonexistent-user-xyz" },
    });
    expect(screen.getByText("No matching conversations")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Clear filters" }));
    expect(screen.getByRole("button", { name: /@lucifer_ux/i })).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Navigate to Moments" }));
    fireEvent.change(screen.getByLabelText("Search Moments"), {
      target: { value: "nonexistent-moment-xyz" },
    });
    expect(screen.getByText("No Moments match this filter")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Clear filters" }));
    expect(screen.queryByText("No Moments match this filter")).not.toBeInTheDocument();

    // ErrorBoundary catches runtime child render errors cleanly
    const consoleErrorSpy = jest.spyOn(console, "error").mockImplementation(() => undefined);
    const ThrowingChild = ({ shouldThrow }: { shouldThrow: boolean }) => {
      if (shouldThrow) throw new Error("Simulated render crash");
      return <div>Recovered child view</div>;
    };
    const onReturnToChats = jest.fn();
    const { rerender } = render(
      <ErrorBoundary onReturnToChats={onReturnToChats}>
        <ThrowingChild shouldThrow={true} />
      </ErrorBoundary>
    );
    expect(screen.getByText("Something went wrong in this view")).toBeInTheDocument();
    expect(screen.getByText("Simulated render crash")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Return to Chats" }));
    expect(onReturnToChats).toHaveBeenCalledTimes(1);

    rerender(
      <ErrorBoundary onReturnToChats={onReturnToChats}>
        <ThrowingChild shouldThrow={false} />
      </ErrorBoundary>
    );
    fireEvent.click(screen.getByRole("button", { name: "Reload View" }));
    expect(screen.getByText("Recovered child view")).toBeInTheDocument();
    consoleErrorSpy.mockRestore();
  });

  it("renders StatefulActionButton across all 6 states with spam-click locking", () => {
    const onClick = jest.fn();
    const onBlockedClick = jest.fn();

    const { rerender } = render(
      <StatefulActionButton
        state="idle"
        idleLabel="Publish"
        loadingLabel="Publishing..."
        successLabel="Published"
        errorLabel="Error"
        onClick={onClick}
        onBlockedClick={onBlockedClick}
      />
    );

    const btn = screen.getByRole("button", { name: "Publish" });
    expect(btn).toHaveAttribute("data-state", "idle");

    fireEvent.mouseEnter(btn);
    expect(btn).toHaveAttribute("data-state", "hover");

    fireEvent.click(btn);
    expect(onClick).toHaveBeenCalledTimes(1);

    rerender(
      <StatefulActionButton
        state="loading"
        idleLabel="Publish"
        loadingLabel="Publishing..."
        successLabel="Published"
        errorLabel="Error"
        onClick={onClick}
        onBlockedClick={onBlockedClick}
      />
    );
    const loadingBtn = screen.getByRole("button", { name: "Publishing..." });
    expect(loadingBtn).toHaveAttribute("data-state", "loading");
    expect(loadingBtn).toHaveAttribute("aria-busy", "true");
    fireEvent.click(loadingBtn);
    fireEvent.click(loadingBtn);
    expect(onClick).toHaveBeenCalledTimes(1);
    expect(onBlockedClick).toHaveBeenCalledTimes(2);

    rerender(
      <StatefulActionButton
        state="success"
        idleLabel="Publish"
        loadingLabel="Publishing..."
        successLabel="Published"
        errorLabel="Error"
      />
    );
    expect(screen.getByRole("button", { name: "Published" })).toHaveAttribute(
      "data-state",
      "success"
    );

    rerender(
      <StatefulActionButton
        state="error"
        idleLabel="Publish"
        loadingLabel="Publishing..."
        successLabel="Published"
        errorLabel="Error"
      />
    );
    expect(screen.getByRole("button", { name: "Error" })).toHaveAttribute(
      "data-state",
      "error"
    );

    rerender(
      <StatefulActionButton
        state="idle"
        disabled
        idleLabel="Publish"
        loadingLabel="Publishing..."
        successLabel="Published"
        errorLabel="Error"
      />
    );
    const disabledBtn = screen.getByRole("button", { name: "Publish" });
    expect(disabledBtn).toBeDisabled();
    expect(disabledBtn).toHaveAttribute("data-state", "disabled");
  });

  it("navigates to /motion-lab from Niex AI, verifies on-demand triggers & spam-click simulation, and reflects Send success state", async () => {
    render(<App />);
    fireEvent.click(screen.getByRole("button", { name: "Demo User" }));
    await waitFor(() => {
      expect(screen.getByRole("button", { name: "Navigate to Niex AI" })).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole("button", { name: "Navigate to Niex AI" }));
    fireEvent.change(screen.getByLabelText("Message Niex AI"), {
      target: { value: "Verify button state choreography" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Send message to Niex AI" }));

    await waitFor(() => {
      expect(
        screen.getByRole("button", { name: "Send message to Niex AI" })
      ).toHaveAttribute("data-state", "success");
    });

    fireEvent.click(screen.getByRole("button", { name: "Open Motion Lab" }));
    expect(
      await screen.findByRole("heading", { name: /Motion Lab — Buttons with a Brain/i })
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Toggle Disabled" }));
    expect(screen.getByTestId("motion-lab-active-state")).toHaveTextContent("disabled");
    fireEvent.click(screen.getByRole("button", { name: "Toggle Disabled" }));
    expect(screen.getByTestId("motion-lab-active-state")).toHaveTextContent("idle");

    fireEvent.click(screen.getByRole("button", { name: "Trigger Success Flow" }));
    expect(screen.getByTestId("motion-lab-active-state")).toHaveTextContent("loading");
    await waitFor(() => {
      expect(screen.getByTestId("motion-lab-active-state")).toHaveTextContent("success");
    });

    fireEvent.click(screen.getByRole("button", { name: "Trigger Error Flow" }));
    expect(screen.getByTestId("motion-lab-active-state")).toHaveTextContent("loading");
    await waitFor(() => {
      expect(screen.getByTestId("motion-lab-active-state")).toHaveTextContent("error");
    });

    fireEvent.click(screen.getByRole("button", { name: "Simulate Spam-Click" }));
    expect(screen.getByTestId("motion-lab-blocked-clicks")).toHaveTextContent("4");
  });

  it("wires StatefulActionButton, overflow guards, and tactile Like/Bookmark micro-interactions in ChatsPage and MomentsPage", async () => {
    render(<App />);
    fireEvent.click(screen.getByRole("button", { name: "Demo User" }));
    await waitFor(() => {
      expect(screen.getByRole("heading", { name: "Chats" })).toBeInTheDocument();
    });

    // 1. ChatsPage: StatefulActionButton idle -> loading -> success and overflow-safe wrapping
    const dmInput = screen.getByLabelText("Direct message input");
    expect(dmInput.className).toContain("min-w-0");

    const longWord = "supercalifragilisticexpialidocious-overflow-check-token-2026";
    fireEvent.change(dmInput, { target: { value: longWord } });
    const sendDmBtn = screen.getByRole("button", { name: "Send direct message" });
    fireEvent.click(sendDmBtn);

    expect(sendDmBtn).toHaveAttribute("data-state", "loading");
    expect(sendDmBtn).toHaveAttribute("aria-busy", "true");

    await waitFor(() => {
      expect(sendDmBtn).toHaveAttribute("data-state", "success");
    });

    const bubbles = screen.getAllByText(longWord);
    const messageBubble = bubbles.find((el) => el.closest("div.rounded-xl"));
    expect(messageBubble?.closest("div.rounded-xl")?.className).toContain(
      "[overflow-wrap:anywhere]"
    );

    // 2. MomentsPage: Post Moment StatefulActionButton + tactile Like & Bookmark transitions
    fireEvent.click(screen.getByRole("button", { name: "Navigate to Moments" }));
    const momentInput = screen.getByLabelText("Share a moment");
    expect(momentInput.className).toContain("min-w-0");

    fireEvent.change(momentInput, {
      target: { value: "Micro-interaction polish shipped to Moments." },
    });
    const postMomentBtn = screen.getByRole("button", { name: "Post Moment" });
    fireEvent.click(postMomentBtn);

    expect(postMomentBtn).toHaveAttribute("data-state", "loading");
    await waitFor(() => {
      expect(postMomentBtn).toHaveAttribute("data-state", "success");
    });
    expect(
      screen.getByText("Micro-interaction polish shipped to Moments.")
    ).toBeInTheDocument();

    const likeButtons = screen.getAllByRole("button", { name: /^Like \(/i });
    const firstLikeBtn = likeButtons[0];
    expect(firstLikeBtn.className).toContain("niex-btn-choreo");
    expect(firstLikeBtn).toHaveAttribute("aria-pressed", "false");
    fireEvent.click(firstLikeBtn);
    expect(firstLikeBtn).toHaveAttribute("aria-pressed", "true");
    expect(firstLikeBtn.querySelector("svg")?.getAttribute("class")).toContain(
      "scale-110"
    );

    const bookmarkButtons = screen.getAllByRole("button", { name: "Bookmark moment" });
    const firstBookmarkBtn = bookmarkButtons[0];
    expect(firstBookmarkBtn.className).toContain("niex-btn-choreo");
    expect(firstBookmarkBtn).toHaveAttribute("aria-pressed", "false");
    fireEvent.click(firstBookmarkBtn);
    expect(firstBookmarkBtn).toHaveAttribute("aria-pressed", "true");
    expect(firstBookmarkBtn.querySelector("svg")?.getAttribute("class")).toContain(
      "scale-110"
    );
  });
});

