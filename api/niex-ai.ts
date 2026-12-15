import { GoogleGenAI } from "@google/genai";
import {
  NIEX_AI_MODEL_CONFIG,
  NIEX_AI_SYSTEM_PROMPT,
  buildNiexFallbackMarkdown,
} from "../src/config/niexAiConfig";

interface ServerlessRequest {
  method?: string;
  body?: unknown;
  on?: (event: string, listener: () => void) => void;
}

interface ServerlessResponse {
  status: (code: number) => ServerlessResponse;
  setHeader: (name: string, value: string) => void;
  write: (chunk: string) => boolean;
  end: (chunk?: string) => void;
  json: (payload: unknown) => void;
}

interface ChatTurnInput {
  role: "user" | "assistant";
  content: string;
}

function hasValidGeminiKey(): boolean {
  const key = process.env.GEMINI_API_KEY?.trim();
  return Boolean(key && key !== "MY_GEMINI_API_KEY" && key.length > 10);
}

function writeSseToken(res: ServerlessResponse, token: string): void {
  res.write(`data: ${JSON.stringify({ token })}\n\n`);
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

export default async function handler(
  req: ServerlessRequest,
  res: ServerlessResponse
): Promise<void> {
  if (req.method !== "POST") {
    res.setHeader("Content-Type", "application/json; charset=utf-8");
    res.status(405).json({ error: "Method not allowed. Use POST." });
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

  const userHandle =
    typeof parsedBody.userHandle === "string" && parsedBody.userHandle.trim()
      ? parsedBody.userHandle.trim()
      : "neix";

  const history: ChatTurnInput[] = Array.isArray(parsedBody.history)
    ? parsedBody.history
        .filter(
          (item): item is ChatTurnInput =>
            typeof item === "object" &&
            item !== null &&
            ((item as ChatTurnInput).role === "user" ||
              (item as ChatTurnInput).role === "assistant") &&
            typeof (item as ChatTurnInput).content === "string"
        )
        .slice(-NIEX_AI_MODEL_CONFIG.maxHistoryTurns)
    : [];

  let clientClosed = false;
  req.on?.("close", () => {
    clientClosed = true;
  });

  res.status(200);
  res.setHeader("Content-Type", "text/event-stream; charset=utf-8");
  res.setHeader("Cache-Control", "no-cache, no-transform");
  res.setHeader("Connection", "keep-alive");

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
