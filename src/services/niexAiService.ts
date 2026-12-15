import { NIEX_AI_MODEL_CONFIG, buildNiexFallbackMarkdown } from "../config/niexAiConfig";

export interface NiexAIReply {
  reply: string;
  model: string;
  demoMode: boolean;
  aborted?: boolean;
}

export interface StreamNiexAIParams {
  message: string;
  userHandle: string;
  history: { role: "user" | "assistant"; content: string }[];
  authToken?: string;
  signal?: AbortSignal;
  onToken: (token: string) => void;
}

function getApiBaseUrl(): string {
  const env = import.meta.env as Record<string, string | undefined>;
  return (env.VITE_API_BASE_URL ?? "").trim().replace(/\/$/, "");
}

async function emitFallbackTokens(
  text: string,
  onToken: (token: string) => void,
  signal?: AbortSignal
): Promise<NiexAIReply> {
  const chunks = text.match(/\S+\s*|\n+/g) ?? [text];
  let accumulated = "";

  for (const chunk of chunks) {
    if (signal?.aborted) {
      return {
        reply: accumulated,
        model: "niex-context-fallback",
        demoMode: true,
        aborted: true,
      };
    }
    accumulated += chunk;
    onToken(chunk);
  }

  return {
    reply: accumulated,
    model: "niex-context-fallback",
    demoMode: true,
    aborted: false,
  };
}

export async function streamNiexAIPrompt(
  params: StreamNiexAIParams
): Promise<NiexAIReply> {
  const baseUrl = getApiBaseUrl();
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    Accept: "text/event-stream",
  };
  if (params.authToken) {
    headers.Authorization = `Bearer ${params.authToken}`;
  }

  try {
    const response = await fetch(`${baseUrl}/api/niex-ai`, {
      method: "POST",
      headers,
      signal: params.signal,
      body: JSON.stringify({
        message: params.message,
        userHandle: params.userHandle,
        history: params.history,
      }),
    });

    if (params.signal?.aborted) {
      return {
        reply: "",
        model: NIEX_AI_MODEL_CONFIG.model,
        demoMode: false,
        aborted: true,
      };
    }

    if (!response.ok) {
      const fallbackText = buildNiexFallbackMarkdown(params.message, params.userHandle);
      return emitFallbackTokens(fallbackText, params.onToken, params.signal);
    }

    if (response.body && typeof response.body.getReader === "function") {
      const reader = response.body.getReader();
      const decoder = new TextDecoder("utf-8");
      let buffer = "";
      let accumulated = "";
      let doneReceived = false;

      try {
        while (!doneReceived) {
          if (params.signal?.aborted) {
            await reader.cancel().catch(() => undefined);
            return {
              reply: accumulated,
              model: NIEX_AI_MODEL_CONFIG.model,
              demoMode: false,
              aborted: true,
            };
          }

          const { value, done } = await reader.read();
          if (done) break;

          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split("\n");
          buffer = lines.pop() ?? "";

          for (const rawLine of lines) {
            const line = rawLine.trim();
            if (!line.startsWith("data:")) continue;
            const payload = line.slice(5).trim();
            if (payload === "[DONE]") {
              doneReceived = true;
              break;
            }
            try {
              const parsed = JSON.parse(payload) as { token?: string };
              if (typeof parsed.token === "string" && parsed.token.length > 0) {
                accumulated += parsed.token;
                params.onToken(parsed.token);
              }
            } catch {
              // Ignore malformed partial SSE frames
            }
          }
        }
      } catch (err: unknown) {
        if (err instanceof DOMException && err.name === "AbortError") {
          return {
            reply: accumulated,
            model: NIEX_AI_MODEL_CONFIG.model,
            demoMode: false,
            aborted: true,
          };
        }
        if (err instanceof Error && err.name === "AbortError") {
          return {
            reply: accumulated,
            model: NIEX_AI_MODEL_CONFIG.model,
            demoMode: false,
            aborted: true,
          };
        }
      }

      if (accumulated.length > 0) {
        return {
          reply: accumulated,
          model: NIEX_AI_MODEL_CONFIG.model,
          demoMode: false,
          aborted: Boolean(params.signal?.aborted),
        };
      }
    }

    // Handle non-streaming JSON or plain-text mocks cleanly
    const rawText =
      typeof response.text === "function"
        ? await response.text()
        : JSON.stringify(await response.json());

    try {
      const parsedJson = JSON.parse(rawText) as {
        reply?: string;
        model?: string;
        demoMode?: boolean;
      };
      if (parsedJson.reply) {
        params.onToken(parsedJson.reply);
        return {
          reply: parsedJson.reply,
          model: parsedJson.model || NIEX_AI_MODEL_CONFIG.model,
          demoMode: Boolean(parsedJson.demoMode),
          aborted: false,
        };
      }
    } catch {
      // Non-JSON response falls through to context-aware fallback
    }

    const fallbackText = buildNiexFallbackMarkdown(params.message, params.userHandle);
    return emitFallbackTokens(fallbackText, params.onToken, params.signal);
  } catch (err: unknown) {
    if (
      (err instanceof DOMException && err.name === "AbortError") ||
      (err instanceof Error && err.name === "AbortError") ||
      params.signal?.aborted
    ) {
      return {
        reply: "",
        model: NIEX_AI_MODEL_CONFIG.model,
        demoMode: false,
        aborted: true,
      };
    }
    const fallbackText = buildNiexFallbackMarkdown(params.message, params.userHandle);
    return emitFallbackTokens(fallbackText, params.onToken, params.signal);
  }
}

export async function sendNiexAIPrompt(params: {
  message: string;
  userHandle: string;
  history: { role: "user" | "assistant"; content: string }[];
  authToken?: string;
}): Promise<NiexAIReply> {
  return streamNiexAIPrompt({
    ...params,
    onToken: () => undefined,
  });
}
