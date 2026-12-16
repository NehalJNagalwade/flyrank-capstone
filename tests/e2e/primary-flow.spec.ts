import { expect, test } from "@playwright/test";

test.describe("Niexcord Primary AI & Navigation Flow", () => {
  test("visits /niex-ai, streams mocked SSE response, and navigates to /motion-lab and /chats", async ({
    page,
  }) => {
    await page.addInitScript(() => {
      window.localStorage.setItem(
        "niexcord_auth_profile_v1",
        JSON.stringify({
          id: "user-neix",
          displayName: "Nehal Nagalwade",
          username: "neix",
          role: "user",
          initials: "NE",
          email: "neix@niexcord.app",
          shareUrl: "niexcord.app/u/neix",
          verified: true,
        })
      );
    });

    await page.route("**/api/niex-ai", async (route) => {
      const sseBody = [
        'data: {"token":"Sprint **focus"}\n\n',
        'data: {"token":" plan** ready for @neix."}\n\n',
        "data: [DONE]\n\n",
      ].join("");

      await route.fulfill({
        status: 200,
        contentType: "text/event-stream; charset=utf-8",
        body: sseBody,
      });
    });

    await page.goto("/niex-ai");

    const promptInput = page.getByLabel("Message Niex AI");
    await expect(promptInput).toBeVisible();

    await promptInput.fill("Build a focused sprint plan");
    await page.getByRole("button", { name: "Send message to Niex AI" }).click();

    const history = page.getByLabel("Niex AI message history");
    await expect(history).toContainText("Sprint focus plan ready for @neix.");

    await page.getByRole("button", { name: "Open Motion Lab" }).click();
    await expect(
      page.getByRole("heading", { name: /Motion Lab/i })
    ).toBeVisible();

    await page.getByRole("button", { name: "Navigate to Chats" }).click();
    await expect(page.getByRole("heading", { name: "Chats" })).toBeVisible();
  });
});
