export interface NiexAIReply {
  reply: string;
  model: string;
  demoMode: boolean;
}

function getApiBaseUrl(): string {
  const env = import.meta.env as Record<string, string | undefined>;
  return (env.VITE_API_BASE_URL ?? "").trim().replace(/\/$/, "");
}

function buildContextAwareFallback(message: string, userHandle: string): NiexAIReply {
  const lower = message.toLowerCase();

  if (lower.includes("plan") || lower.includes("schedule") || lower.includes("week")) {
    return {
      reply: `Here is a focused schedule for @${userHandle}:\n1. Prioritize deep work blocks in Workspace -> Today.\n2. Catch up on Proxy Channel threads in The Ace Base.\n3. Schedule upcoming syncs cleanly in Meetings.`,
      model: "niex-context-fallback",
      demoMode: true,
    };
  }

  if (lower.includes("remind") || lower.includes("task") || lower.includes("todo")) {
    return {
      reply: `Got it, @${userHandle}. I logged "${message}" locally in this session—you can also track it in Workspace -> Today.`,
      model: "niex-context-fallback",
      demoMode: true,
    };
  }

  if (lower.includes("summarize") || lower.includes("summary") || lower.includes("explain")) {
    return {
      reply: `Summary helper for @${userHandle}: "${message}". Connect GEMINI_API_KEY in server environment secrets for live Gemini synthesis.`,
      model: "niex-context-fallback",
      demoMode: true,
    };
  }

  return {
    reply: `Niex AI received "${message}" for @${userHandle}. Live model streaming activates automatically once GEMINI_API_KEY is configured on the server.`,
    model: "niex-context-fallback",
    demoMode: true,
  };
}

export async function sendNiexAIPrompt(params: {
  message: string;
  userHandle: string;
  history: { role: "user" | "assistant"; content: string }[];
  authToken?: string;
}): Promise<NiexAIReply> {
  const baseUrl = getApiBaseUrl();
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };
  if (params.authToken) {
    headers.Authorization = `Bearer ${params.authToken}`;
  }

  try {
    const response = await fetch(`${baseUrl}/api/niex-ai`, {
      method: "POST",
      headers,
      body: JSON.stringify({
        message: params.message,
        userHandle: params.userHandle,
        history: params.history,
      }),
    });

    const rawText =
      typeof response.text === "function"
        ? await response.text()
        : JSON.stringify(await response.json());

    let parsed: {
      reply?: string;
      model?: string;
      demoMode?: boolean;
      error?: string;
    } | null = null;

    try {
      parsed = JSON.parse(rawText) as {
        reply?: string;
        model?: string;
        demoMode?: boolean;
        error?: string;
      };
    } catch {
      // Server returned non-JSON (e.g., plain text 404/500 page); return context-aware fallback cleanly
      return buildContextAwareFallback(params.message, params.userHandle);
    }

    if (!response.ok || !parsed?.reply) {
      return buildContextAwareFallback(params.message, params.userHandle);
    }

    return {
      reply: parsed.reply,
      model: parsed.model || "gemini-2.5-flash",
      demoMode: Boolean(parsed.demoMode),
    };
  } catch {
    return buildContextAwareFallback(params.message, params.userHandle);
  }
}
