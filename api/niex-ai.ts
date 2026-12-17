import { GoogleGenAI } from "@google/genai";
import {
  NIEX_AI_MODEL_CONFIG,
  NIEX_AI_SYSTEM_PROMPT,
  buildNiexFallbackMarkdown,
  createIpRateLimiter,
  sanitizeNiexHistory,
} from "../src/config/niexAiConfig";
import {
  createWorkspaceTaskTool,
  detectRequestedTool,
  queryWorkspaceOverviewTool,
} from "../src/tools/niexTools";
import type { NiexToolPart } from "../src/types/niexcord";

export const config = {
  maxDuration: 30,
};

interface ServerlessRequest {
  method?: string;
  body?: unknown;
  headers?: Record<string, string | string[] | undefined>;
  socket?: { remoteAddress?: string };
  on?: (event: string, listener: () => void) => void;
}

interface ServerlessResponse {
  status: (code: number) => ServerlessResponse;
  setHeader: (name: string, value: string) => void;
  write: (chunk: string) => boolean;
  end: (chunk?: string) => void;
  json: (payload: unknown) => void;
}

const checkRateLimit = createIpRateLimiter();

function resolveClientIp(req: ServerlessRequest): string {
  const forwarded = req.headers?.["x-forwarded-for"];
  if (typeof forwarded === "string" && forwarded.trim()) {
    return forwarded.split(",")[0].trim();
  }
  if (Array.isArray(forwarded) && forwarded[0]) {
    return forwarded[0].split(",")[0].trim();
  }
  return req.socket?.remoteAddress || "unknown";
}

function hasValidGeminiKey(): boolean {
  const key = process.env.GEMINI_API_KEY?.trim();
  return Boolean(key && key !== "MY_GEMINI_API_KEY" && key.length > 10);
}

function writeSseToken(res: ServerlessResponse, token: string): void {
  res.write(`data: ${JSON.stringify({ token })}\n\n`);
}

function writeSseToolPart(res: ServerlessResponse, toolPart: NiexToolPart): void {
  res.write(`data: ${JSON.stringify({ toolPart })}\n\n`);
}

async function streamFallbackTokens(
  res: ServerlessResponse,
  fullText: string,
  isAborted: () => boolean
): Promise<void> {
  const tokens = fullText.match(/\S+\s*|\n+/g) ?? [fullText];
  for (const token of tokens) {
    if (isAborted()) return;
    writeSseToken(res, token);
    await new Promise<void>((resolve) => setTimeout(resolve, 14));
  }
}

async function streamDetectedTool(
  res: ServerlessResponse,
  rawMessage: string,
  isAborted: () => boolean
): Promise<boolean> {
  const detected = detectRequestedTool(rawMessage);
  if (!detected) return false;

  const toolCallId = `tool-${Date.now()}`;

  if (detected.toolName === "queryWorkspaceOverviewTool") {
    writeSseToolPart(res, {
      toolCallId,
      toolName: "queryWorkspaceOverviewTool",
      state: "input-streaming",
      partialInputText: `Preparing scope="${detected.input.scope}"${
        detected.input.simulateError ? ', simulateError=true' : ""
      }...`,
    });
    await new Promise<void>((resolve) => setTimeout(resolve, 55));
    if (isAborted()) return true;

    const validatedInput = queryWorkspaceOverviewTool.inputSchema.parse(detected.input);
    writeSseToolPart(res, {
      toolCallId,
      toolName: "queryWorkspaceOverviewTool",
      state: "input-available",
      input: validatedInput,
    });
    await new Promise<void>((resolve) => setTimeout(resolve, 55));
    if (isAborted()) return true;

    try {
      const output = await queryWorkspaceOverviewTool.execute(validatedInput);
      writeSseToolPart(res, {
        toolCallId,
        toolName: "queryWorkspaceOverviewTool",
        state: "output-available",
        input: validatedInput,
        output,
      });
      await streamFallbackTokens(
        res,
        `Loaded **${output.metrics.dueTasksCount} due tasks** and **${output.metrics.upcomingEventsCount} upcoming events** in your Workspace Overview.`,
        isAborted
      );
    } catch (err: unknown) {
      writeSseToolPart(res, {
        toolCallId,
        toolName: "queryWorkspaceOverviewTool",
        state: "output-error",
        input: validatedInput,
        errorText:
          err instanceof Error
            ? err.message
            : "Workspace tool execution failed unexpectedly.",
      });
      await streamFallbackTokens(
        res,
        "The Workspace telemetry query hit an error. Use **Retry Tool** on the card above to re-run without simulation.",
        isAborted
      );
    }
    return true;
  }

  writeSseToolPart(res, {
    toolCallId,
    toolName: "createWorkspaceTaskTool",
    state: "input-streaming",
    partialInputText: `Staging task title="${detected.input.title}", priority="${detected.input.priority}"...`,
  });
  await new Promise<void>((resolve) => setTimeout(resolve, 55));
  if (isAborted()) return true;

  const validatedTask = createWorkspaceTaskTool.inputSchema.parse(detected.input);
  writeSseToolPart(res, {
    toolCallId,
    toolName: "createWorkspaceTaskTool",
    state: "input-available",
    input: validatedTask,
  });
  await new Promise<void>((resolve) => setTimeout(resolve, 55));
  if (isAborted()) return true;

  const output = await createWorkspaceTaskTool.execute(validatedTask);
  writeSseToolPart(res, {
    toolCallId,
    toolName: "createWorkspaceTaskTool",
    state: "output-available",
    input: validatedTask,
    output,
  });
  await streamFallbackTokens(
    res,
    "Review the staged task above and click **Confirm & Add Task** to add it to Workspace.",
    isAborted
  );
  return true;
}

export default async function handler(
  req: ServerlessRequest,
  res: ServerlessResponse
): Promise<void> {
  if (req.method !== "POST") {
    res.setHeader("Content-Type", "application/json; charset=utf-8");
    res.status(405).json({ error: "Method not allowed. Use POST." });
    return;
  }

  const rateVerdict = checkRateLimit(resolveClientIp(req));
  if (!rateVerdict.allowed) {
    res.setHeader("Content-Type", "application/json; charset=utf-8");
    res.setHeader("Retry-After", String(rateVerdict.retryAfterSeconds));
    res.status(429).json({
      error: `Rate limit reached (429). Too many requests — please retry in ${rateVerdict.retryAfterSeconds}s.`,
      retryAfterSeconds: rateVerdict.retryAfterSeconds,
    });
    return;
  }

  let parsedBody: Record<string, unknown> = {};
  if (typeof req.body === "string") {
    try {
      parsedBody = JSON.parse(req.body) as Record<string, unknown>;
    } catch {
      res.setHeader("Content-Type", "application/json; charset=utf-8");
      res.status(400).json({ error: "Invalid JSON request body." });
      return;
    }
  } else if (typeof req.body === "object" && req.body !== null) {
    parsedBody = req.body as Record<string, unknown>;
  }

  const rawMessage =
    typeof parsedBody.message === "string" ? parsedBody.message.trim() : "";
  if (!rawMessage) {
    res.setHeader("Content-Type", "application/json; charset=utf-8");
    res.status(400).json({ error: "Message is required." });
    return;
  }
  if (rawMessage.length > NIEX_AI_MODEL_CONFIG.maxMessageLength) {
    res.setHeader("Content-Type", "application/json; charset=utf-8");
    res.status(400).json({
      error: `Message exceeds maximum length of ${NIEX_AI_MODEL_CONFIG.maxMessageLength} characters.`,
    });
    return;
  }

  const simulateFailure =
    parsedBody.simulateFailure === "mid-stream" ||
    parsedBody.simulateFailure === "rate-limit" ||
    parsedBody.simulateFailure === "network"
      ? parsedBody.simulateFailure
      : undefined;

  if (simulateFailure === "rate-limit") {
    res.setHeader("Content-Type", "application/json; charset=utf-8");
    res.setHeader("Retry-After", "5");
    res.status(429).json({
      error:
        "Rate limit reached (429). Too many requests — please wait a moment and retry.",
    });
    return;
  }

  if (simulateFailure === "network") {
    res.setHeader("Content-Type", "application/json; charset=utf-8");
    res.status(503).json({
      error: "Network connection lost before response completed.",
    });
    return;
  }

  const userHandle =
    typeof parsedBody.userHandle === "string" && parsedBody.userHandle.trim()
      ? parsedBody.userHandle.trim().slice(0, 32)
      : "neix";

  const history = sanitizeNiexHistory(parsedBody.history);

  let clientClosed = false;
  req.on?.("close", () => {
    clientClosed = true;
  });

  res.status(200);
  res.setHeader("Content-Type", "text/event-stream; charset=utf-8");
  res.setHeader("Cache-Control", "no-cache, no-transform");
  res.setHeader("Connection", "keep-alive");

  if (simulateFailure === "mid-stream") {
    writeSseToken(res, "Inspecting workspace context... ");
    await new Promise<void>((resolve) => setTimeout(resolve, 40));
    if (!clientClosed) {
      writeSseToken(res, "streaming **partial");
      await new Promise<void>((resolve) => setTimeout(resolve, 40));
    }
    if (!clientClosed) {
      res.write(
        `data: ${JSON.stringify({
          error: "Stream interrupted mid-response (simulated connection drop).",
          code: "MID_STREAM_DROP",
        })}\n\n`
      );
      res.end();
    }
    return;
  }

  const handledByTool = await streamDetectedTool(res, rawMessage, () => clientClosed);
  if (handledByTool) {
    if (!clientClosed) {
      res.write("data: [DONE]\n\n");
      res.end();
    }
    return;
  }

  if (!hasValidGeminiKey()) {
    await streamFallbackTokens(
      res,
      buildNiexFallbackMarkdown(rawMessage, userHandle),
      () => clientClosed
    );
    if (!clientClosed) {
      res.write("data: [DONE]\n\n");
      res.end();
    }
    return;
  }

  try {
    const ai = new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY,
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build",
        },
      },
    });

    const conversationContext = history
      .map(
        (turn) =>
          `${turn.role === "user" ? `@${userHandle}` : "Niex AI"}: ${turn.content}`
      )
      .join("\n");

    const prompt = conversationContext
      ? `${conversationContext}\n@${userHandle}: ${rawMessage}`
      : rawMessage;

    const stream = await ai.models.generateContentStream({
      model: NIEX_AI_MODEL_CONFIG.model,
      contents: prompt,
      config: {
        systemInstruction: NIEX_AI_SYSTEM_PROMPT,
        temperature: NIEX_AI_MODEL_CONFIG.temperature,
        maxOutputTokens: NIEX_AI_MODEL_CONFIG.maxOutputTokens,
      },
    });

    let emittedAny = false;
    for await (const chunk of stream) {
      if (clientClosed) break;
      const text = chunk.text;
      if (text) {
        emittedAny = true;
        writeSseToken(res, text);
      }
    }

    if (!emittedAny && !clientClosed) {
      await streamFallbackTokens(
        res,
        buildNiexFallbackMarkdown(rawMessage, userHandle),
        () => clientClosed
      );
    }

    if (!clientClosed) {
      res.write("data: [DONE]\n\n");
      res.end();
    }
  } catch {
    if (!clientClosed) {
      await streamFallbackTokens(
        res,
        buildNiexFallbackMarkdown(rawMessage, userHandle),
        () => clientClosed
      );
      res.write("data: [DONE]\n\n");
      res.end();
    }
  }
}
