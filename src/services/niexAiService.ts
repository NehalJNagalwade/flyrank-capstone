import { NIEX_AI_MODEL_CONFIG, buildNiexFallbackMarkdown } from "../config/niexAiConfig";
import {
  createWorkspaceTaskTool,
  detectRequestedTool,
  queryWorkspaceOverviewTool,
  type WorkspaceToolExecutionContext,
} from "../tools/niexTools";
import type { NiexToolPart, SimulateFailureMode } from "../types/niexcord";

export interface NiexAIReply {
  reply: string;
  model: string;
  demoMode: boolean;
  aborted?: boolean;
}

export class NiexAIStreamError extends Error {
  public readonly partialReply: string;
  public readonly code?: string;
  public readonly statusCode?: number;

  public constructor(
    message: string,
    options?: {
      partialReply?: string;
      code?: string;
      statusCode?: number;
    }
  ) {
    super(message);
    this.name = "NiexAIStreamError";
    this.partialReply = options?.partialReply ?? "";
    this.code = options?.code;
    this.statusCode = options?.statusCode;
  }
}

export interface StreamNiexAIParams {
  message: string;
  userHandle: string;
  history: { role: "user" | "assistant"; content: string }[];
  authToken?: string;
  signal?: AbortSignal;
  simulateFailure?: SimulateFailureMode;
  toolContext?: WorkspaceToolExecutionContext;
  onToken: (token: string) => void;
  onToolPart?: (toolPart: NiexToolPart) => void;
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

async function runSimulatedClientFailure(
  mode: SimulateFailureMode,
  onToken: (token: string) => void,
  signal?: AbortSignal
): Promise<never> {
  if (mode === "rate-limit") {
    throw new NiexAIStreamError(
      "Rate limit reached (429). Too many requests — please wait a moment and retry.",
      { partialReply: "", code: "RATE_LIMIT", statusCode: 429 }
    );
  }
  if (mode === "network") {
    throw new NiexAIStreamError(
      "Network connection lost before response completed.",
      { partialReply: "", code: "NETWORK_ERROR", statusCode: 503 }
    );
  }

  let partial = "";
  const sampleChunks = ["Inspecting workspace context... ", "streaming **partial"];
  for (const chunk of sampleChunks) {
    if (signal?.aborted) break;
    partial += chunk;
    onToken(chunk);
    await new Promise<void>((resolve) => setTimeout(resolve, 25));
  }
  throw new NiexAIStreamError(
    "Stream interrupted mid-response (simulated connection drop).",
    { partialReply: partial, code: "MID_STREAM_DROP" }
  );
}

async function emitLocalToolLifecycle(
  params: StreamNiexAIParams
): Promise<NiexAIReply | null> {
  const detected = detectRequestedTool(params.message);
  if (!detected || !params.onToolPart) return null;

  const toolCallId = `tool-local-${Date.now()}`;

  if (detected.toolName === "queryWorkspaceOverviewTool") {
    params.onToolPart({
      toolCallId,
      toolName: "queryWorkspaceOverviewTool",
      state: "input-streaming",
      partialInputText: `Preparing scope="${detected.input.scope}"${
        detected.input.simulateError ? ', simulateError=true' : ""
      }...`,
    });

    if (params.signal?.aborted) {
      return { reply: "", model: "niex-tool-runtime", demoMode: true, aborted: true };
    }

    const validatedInput = queryWorkspaceOverviewTool.inputSchema.parse(detected.input);
    params.onToolPart({
      toolCallId,
      toolName: "queryWorkspaceOverviewTool",
      state: "input-available",
      input: validatedInput,
    });

    try {
      const output = await queryWorkspaceOverviewTool.execute(
        validatedInput,
        params.toolContext
      );
      params.onToolPart({
        toolCallId,
        toolName: "queryWorkspaceOverviewTool",
        state: "output-available",
        input: validatedInput,
        output,
      });
      const summary = `Loaded **${output.metrics.dueTasksCount} due tasks** and **${output.metrics.upcomingEventsCount} upcoming events** in your Workspace Overview.`;
      return emitFallbackTokens(summary, params.onToken, params.signal);
    } catch (err: unknown) {
      params.onToolPart({
        toolCallId,
        toolName: "queryWorkspaceOverviewTool",
        state: "output-error",
        input: validatedInput,
        errorText:
          err instanceof Error
            ? err.message
            : "Workspace tool execution failed unexpectedly.",
      });
      return emitFallbackTokens(
        "The Workspace telemetry query hit an error. Use **Retry Tool** on the card above to re-run without simulation.",
        params.onToken,
        params.signal
      );
    }
  }

  params.onToolPart({
    toolCallId,
    toolName: "createWorkspaceTaskTool",
    state: "input-streaming",
    partialInputText: `Staging task title="${detected.input.title}", priority="${detected.input.priority}"...`,
  });

  const validatedTask = createWorkspaceTaskTool.inputSchema.parse(detected.input);
  params.onToolPart({
    toolCallId,
    toolName: "createWorkspaceTaskTool",
    state: "input-available",
    input: validatedTask,
  });

  const output = await createWorkspaceTaskTool.execute(validatedTask);
  params.onToolPart({
    toolCallId,
    toolName: "createWorkspaceTaskTool",
    state: "output-available",
    input: validatedTask,
    output,
  });

  return emitFallbackTokens(
    "Review the staged task above and click **Confirm & Add Task** to add it to Workspace.",
    params.onToken,
    params.signal
  );
}

async function parseErrorMessageFromResponse(
  response: Response,
  fallbackMessage: string
): Promise<string> {
  try {
    const raw =
      typeof response.text === "function"
        ? await response.text()
        : JSON.stringify(await response.json());
    const parsed = JSON.parse(raw) as { error?: string };
    if (typeof parsed.error === "string" && parsed.error.trim()) {
      return parsed.error;
    }
  } catch {
    // Ignore non-JSON error payloads
  }
  return fallbackMessage;
}

export async function streamNiexAIPrompt(
  params: StreamNiexAIParams
): Promise<NiexAIReply> {
  if (params.simulateFailure === "network") {
    return runSimulatedClientFailure("network", params.onToken, params.signal);
  }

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
        ...(params.simulateFailure ? { simulateFailure: params.simulateFailure } : {}),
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
      if (response.status === 429) {
        const msg = await parseErrorMessageFromResponse(
          response,
          "Rate limit reached (429). Too many requests — please wait a moment and retry."
        );
        throw new NiexAIStreamError(msg, {
          partialReply: "",
          code: "RATE_LIMIT",
          statusCode: 429,
        });
      }

      if (response.status >= 500) {
        const msg = await parseErrorMessageFromResponse(
          response,
          `Niex AI server error (${response.status}). Please retry in a moment.`
        );
        throw new NiexAIStreamError(msg, {
          partialReply: "",
          code: "SERVER_ERROR",
          statusCode: response.status,
        });
      }

      if (params.simulateFailure) {
        return runSimulatedClientFailure(
          params.simulateFailure,
          params.onToken,
          params.signal
        );
      }

      const localToolReply = await emitLocalToolLifecycle(params);
      if (localToolReply) return localToolReply;
      const fallbackText = buildNiexFallbackMarkdown(params.message, params.userHandle);
      return emitFallbackTokens(fallbackText, params.onToken, params.signal);
    }

    if (response.body && typeof response.body.getReader === "function") {
      const reader = response.body.getReader();
      const decoder = new TextDecoder("utf-8");
      let buffer = "";
      let accumulated = "";
      let sawToolPart = false;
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
            let parsed: {
              token?: string;
              toolPart?: NiexToolPart;
              error?: string;
              code?: string;
            };
            try {
              parsed = JSON.parse(payload) as {
                token?: string;
                toolPart?: NiexToolPart;
                error?: string;
                code?: string;
              };
            } catch {
              continue;
            }

            if (typeof parsed.error === "string" && parsed.error.trim()) {
              throw new NiexAIStreamError(parsed.error, {
                partialReply: accumulated,
                code: parsed.code ?? "STREAM_ERROR",
              });
            }

            if (parsed.toolPart && params.onToolPart) {
              sawToolPart = true;
              if (
                parsed.toolPart.toolName === "queryWorkspaceOverviewTool" &&
                parsed.toolPart.state === "output-available" &&
                parsed.toolPart.input &&
                params.toolContext
              ) {
                const syncedOutput = await queryWorkspaceOverviewTool.execute(
                  parsed.toolPart.input,
                  params.toolContext
                );
                params.onToolPart({
                  ...parsed.toolPart,
                  output: syncedOutput,
                });
              } else {
                params.onToolPart(parsed.toolPart);
              }
            }

            if (typeof parsed.token === "string" && parsed.token.length > 0) {
              accumulated += parsed.token;
              params.onToken(parsed.token);
            }
          }
        }
      } catch (err: unknown) {
        if (err instanceof NiexAIStreamError) {
          throw err;
        }
        if (
          (err instanceof DOMException && err.name === "AbortError") ||
          (err instanceof Error && err.name === "AbortError")
        ) {
          return {
            reply: accumulated,
            model: NIEX_AI_MODEL_CONFIG.model,
            demoMode: false,
            aborted: true,
          };
        }
        throw new NiexAIStreamError(
          err instanceof Error
            ? err.message
            : "Connection interrupted while streaming response.",
          {
            partialReply: accumulated,
            code: "MID_STREAM_DROP",
          }
        );
      }

      if (accumulated.length > 0 || sawToolPart) {
        return {
          reply: accumulated,
          model: NIEX_AI_MODEL_CONFIG.model,
          demoMode: false,
          aborted: Boolean(params.signal?.aborted),
        };
      }
    }

    const rawText =
      typeof response.text === "function"
        ? await response.text()
        : JSON.stringify(await response.json());

    try {
      const parsedJson = JSON.parse(rawText) as {
        reply?: string;
        model?: string;
        demoMode?: boolean;
        error?: string;
      };
      if (parsedJson.error) {
        throw new NiexAIStreamError(parsedJson.error, {
          partialReply: "",
          code: "STREAM_ERROR",
        });
      }
      if (parsedJson.reply) {
        params.onToken(parsedJson.reply);
        return {
          reply: parsedJson.reply,
          model: parsedJson.model || NIEX_AI_MODEL_CONFIG.model,
          demoMode: Boolean(parsedJson.demoMode),
          aborted: false,
        };
      }
    } catch (err: unknown) {
      if (err instanceof NiexAIStreamError) {
        throw err;
      }
      // Non-JSON response falls through to local tool/context fallback
    }

    if (params.simulateFailure) {
      return runSimulatedClientFailure(
        params.simulateFailure,
        params.onToken,
        params.signal
      );
    }

    const localToolReply = await emitLocalToolLifecycle(params);
    if (localToolReply) return localToolReply;

    const fallbackText = buildNiexFallbackMarkdown(params.message, params.userHandle);
    return emitFallbackTokens(fallbackText, params.onToken, params.signal);
  } catch (err: unknown) {
    if (err instanceof NiexAIStreamError) {
      throw err;
    }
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
    if (params.simulateFailure) {
      return runSimulatedClientFailure(
        params.simulateFailure,
        params.onToken,
        params.signal
      );
    }
    const localToolReply = await emitLocalToolLifecycle(params);
    if (localToolReply) return localToolReply;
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
