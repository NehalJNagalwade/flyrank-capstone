import { GoogleGenAI } from "@google/genai";

interface ServerlessRequest {
  method?: string;
  body?: unknown;
}

interface ServerlessResponse {
  status: (code: number) => ServerlessResponse;
  setHeader: (name: string, value: string) => void;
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

function buildContextAwareReply(message: string, userHandle: string): string {
  const lower = message.toLowerCase();
  if (lower.includes("plan") || lower.includes("schedule") || lower.includes("task")) {
    return `Here is a focused schedule for @${userHandle}:\n1. Reserve 90 minutes for deep technical execution.\n2. Review open Proxy Channel threads in The Ace Base and AI Adda.\n3. Close out your pending Workspace Today checklist before 5:00 PM.`;
  }
  if (lower.includes("remind") || lower.includes("meeting")) {
    return `Noted for @${userHandle}: "${message}". You can also pin this directly inside Workspace -> Today or Meetings.`;
  }
  return `Niex AI received "${message}". Configure GEMINI_API_KEY in your Vercel Environment Variables to stream live Gemini responses while keeping Chats and Docks private.`;
}

export default async function handler(
  req: ServerlessRequest,
  res: ServerlessResponse
): Promise<void> {
  res.setHeader("Content-Type", "application/json; charset=utf-8");

  if (req.method !== "POST") {
    res.status(405).json({ error: "Method not allowed. Use POST." });
    return;
  }

  let parsedBody: Record<string, unknown> = {};
  if (typeof req.body === "string") {
    try {
      parsedBody = JSON.parse(req.body) as Record<string, unknown>;
    } catch {
      res.status(400).json({ error: "Invalid JSON request body." });
      return;
    }
  } else if (typeof req.body === "object" && req.body !== null) {
    parsedBody = req.body as Record<string, unknown>;
  }

  const rawMessage =
    typeof parsedBody.message === "string" ? parsedBody.message.trim() : "";
  if (!rawMessage) {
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
        .slice(-10)
    : [];

  if (!hasValidGeminiKey()) {
    res.status(200).json({
      reply: buildContextAwareReply(rawMessage, userHandle),
      model: "niex-offline-demo",
      demoMode: true,
    });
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

    const interaction = await ai.interactions.create({
      model: "gemini-2.5-flash",
      input: prompt,
      system_instruction:
        "You are Niex AI, the concise, thoughtful assistant inside Niexcord. Keep answers crisp, structured, practical, and directly helpful. Never invent private user chat messages or dock messages.",
      store: false,
    });

    const text = interaction.output_text?.trim();
    if (!text) {
      res.status(200).json({
        reply: buildContextAwareReply(rawMessage, userHandle),
        model: "niex-offline-demo",
        demoMode: true,
      });
      return;
    }

    res.status(200).json({
      reply: text,
      model: "gemini-2.5-flash",
      demoMode: false,
    });
  } catch {
    res.status(200).json({
      reply: buildContextAwareReply(rawMessage, userHandle),
      model: "niex-offline-demo",
      demoMode: true,
    });
  }
}
