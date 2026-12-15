import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { PlaygroundDemo } from "../../playground/PlaygroundDemo";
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
    expect(screen.getByText("neix@niexcord.app")).toBeInTheDocument();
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
    fireEvent.click(screen.getByRole("button", { name: "Log out @neix" }));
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
        screen.getByText(/Here is a focused schedule for @neix:/i)
      ).toBeInTheDocument();
    });

    // Create a Moment post and open mobile Search & Trending drawer
    fireEvent.click(screen.getByRole("button", { name: "Navigate to Moments" }));
    fireEvent.change(screen.getByLabelText("Share a moment"), {
      target: { value: "Persisted across browser reload." },
    });
    fireEvent.click(screen.getByRole("button", { name: "Post" }));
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
});
