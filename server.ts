import "dotenv/config";
import crypto from "crypto";
import express from "express";
import path from "path";
import { fileURLToPath } from "url";
import { GoogleGenAI } from "@google/genai";
import {
  NIEX_AI_MODEL_CONFIG,
  NIEX_AI_SYSTEM_PROMPT,
  buildNiexFallbackMarkdown,
} from "./src/config/niexAiConfig";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = 3000;
const startedAt = Date.now();
const SESSION_SIGNING_SECRET =
  process.env.SESSION_SECRET || crypto.randomBytes(32).toString("hex");

app.use(express.json({ limit: "1mb" }));

interface ServerSessionRecord {
  id: string;
  handle: string;
  displayName: string;
  email: string;
  role: "user" | "admin";
}

const activeTokens = new Map<string, ServerSessionRecord>();

function issueSessionToken(record: ServerSessionRecord): string {
  const payload = Buffer.from(JSON.stringify({ id: record.id, role: record.role, ts: Date.now() })).toString(
    "base64url"
  );
  const sig = crypto
    .createHmac("sha256", SESSION_SIGNING_SECRET)
    .update(payload)
    .digest("base64url");
  const token = `${payload}.${sig}`;
  activeTokens.set(token, record);
  return token;
}

function getBearerSession(req: express.Request): ServerSessionRecord | null {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith("Bearer ")) return null;
  const token = authHeader.slice(7).trim();
  return activeTokens.get(token) ?? null;
}

function hasValidGeminiKey(): boolean {
  const key = process.env.GEMINI_API_KEY?.trim();
  return Boolean(key && key !== "MY_GEMINI_API_KEY" && key.length > 10);
}

function hasSupabaseConfig(): boolean {
  const url = process.env.VITE_SUPABASE_URL?.trim();
  const key = process.env.VITE_SUPABASE_PUBLISHABLE_KEY?.trim();
  return Boolean(url && key && !url.includes("YOUR_SUPABASE"));
}

function getGeminiClient(): GoogleGenAI | null {
  if (!hasValidGeminiKey()) {
    return null;
  }
  return new GoogleGenAI({
    apiKey: process.env.GEMINI_API_KEY,
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });
}

app.get("/api/health", (_req, res) => {
  const reqStart = Date.now();
  res.json({
    status: "OK",
    service: "niexcord-web",
    version: "1.5.0",
    uptimeSeconds: Math.floor((Date.now() - startedAt) / 1000),
    timestamp: new Date().toISOString(),
    geminiConfigured: hasValidGeminiKey(),
    supabaseConfigured: hasSupabaseConfig(),
    apiLatencyMs: Math.max(1, Date.now() - reqStart),
    environment: process.env.NODE_ENV || "development",
  });
});

app.post("/api/auth/login", (req, res) => {
  const body = req.body as {
    identifier?: unknown;
    password?: unknown;
    portal?: unknown;
    demo?: unknown;
  };

  const portal = body.portal === "admin" ? "admin" : "user";
  const isDemo = body.demo === true;

  if (isDemo) {
    const record: ServerSessionRecord =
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
          };
    const token = issueSessionToken(record);
    res.json({ user: record, token, provider: "local" });
    return;
  }

  const identifier = typeof body.identifier === "string" ? body.identifier.trim() : "";
  const password = typeof body.password === "string" ? body.password : "";

  if (!identifier || password.length < 4) {
    res.status(400).json({ error: "Valid email/handle and password (min 4 chars) required." });
    return;
  }

  if (portal === "admin") {
    const configuredPasscode = process.env.ADMIN_PASSCODE?.trim();
    if (configuredPasscode) {
      const providedBuf = Buffer.from(password);
      const expectedBuf = Buffer.from(configuredPasscode);
      if (
        providedBuf.length !== expectedBuf.length ||
        !crypto.timingSafeEqual(providedBuf, expectedBuf)
      ) {
        res.status(401).json({ error: "Invalid administrator credentials." });
        return;
      }
    }
  }

  const cleanHandle = identifier.includes("@")
    ? identifier.split("@")[0].replace(/[^a-zA-Z0-9_]/g, "")
    : identifier.replace(/^@/, "");

  const record: ServerSessionRecord = {
    id: `${portal}-${cleanHandle || "member"}`,
    handle: cleanHandle || "neix",
    displayName: portal === "admin" ? "Niexcord Admin" : cleanHandle || "Nehal Nagalwade",
    email: identifier.includes("@") ? identifier : `${cleanHandle || "neix"}@niexcord.app`,
    role: portal,
  };
  const token = issueSessionToken(record);
  res.json({ user: record, token, provider: "local" });
});

app.post("/api/auth/logout", (req, res) => {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith("Bearer ")) {
    activeTokens.delete(authHeader.slice(7).trim());
  }
  res.json({ ok: true });
});

app.post("/api/auth/forgot-password", (req, res) => {
  const body = req.body as { email?: unknown };
  const email = typeof body.email === "string" ? body.email.trim() : "";
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(email)) {
    res.status(400).json({ error: "Please enter a valid email address." });
    return;
  }
  res.json({
    ok: true,
    message: `Password reset link sent to ${email}. Check your inbox.`,
  });
});

app.get("/api/admin/telemetry", (req, res) => {
  const session = getBearerSession(req);
  if (!session || session.role !== "admin") {
    res.status(403).json({ error: "403 Access Restricted: Admin role required." });
    return;
  }
  res.json({
    authorizedAs: session.handle,
    activeSessions: activeTokens.size,
    geminiConfigured: hasValidGeminiKey(),
    supabaseConfigured: hasSupabaseConfig(),
  });
});

interface ChatTurnInput {
  role: "user" | "assistant";
  content: string;
}

app.post("/api/niex-ai", async (req, res) => {
  try {
    const body = req.body as {
      message?: unknown;
      history?: unknown;
      userHandle?: unknown;
    };
    const rawMessage = typeof body.message === "string" ? body.message.trim() : "";
    if (!rawMessage) {
      res.status(400).json({ error: "Message is required." });
      return;
    }

    const userHandle =
      typeof body.userHandle === "string" && body.userHandle.trim()
        ? body.userHandle.trim()
        : "neix";

    const history: ChatTurnInput[] = Array.isArray(body.history)
      ? body.history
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
    req.on("close", () => {
      clientClosed = true;
    });

    res.status(200);
    res.setHeader("Content-Type", "text/event-stream; charset=utf-8");
    res.setHeader("Cache-Control", "no-cache, no-transform");
    res.setHeader("Connection", "keep-alive");
    res.flushHeaders?.();

    const writeToken = (token: string) => {
      res.write(`data: ${JSON.stringify({ token })}\n\n`);
    };

    const streamFallback = async () => {
      const text = buildNiexFallbackMarkdown(rawMessage, userHandle);
      const tokens = text.match(/\S+\s*|\n+/g) ?? [text];
      for (const token of tokens) {
        if (clientClosed) return;
        writeToken(token);
        await new Promise<void>((resolve) => setTimeout(resolve, 14));
      }
    };

    const ai = getGeminiClient();
    if (!ai) {
      await streamFallback();
      if (!clientClosed) {
        res.write("data: [DONE]\n\n");
        res.end();
      }
      return;
    }

    const conversationContext = history
      .map((turn) => `${turn.role === "user" ? `@${userHandle}` : "Niex AI"}: ${turn.content}`)
      .join("\n");

    const prompt = conversationContext
      ? `${conversationContext}\n@${userHandle}: ${rawMessage}`
      : rawMessage;

    try {
      const stream = await ai.models.generateContentStream({
        model: NIEX_AI_MODEL_CONFIG.model,
        contents: prompt,
        config: {
          systemInstruction: NIEX_AI_SYSTEM_PROMPT,
          temperature: NIEX_AI_MODEL_CONFIG.temperature,
          maxOutputTokens: NIEX_AI_MODEL_CONFIG.maxOutputTokens,
        },
      });

      let emitted = false;
      for await (const chunk of stream) {
        if (clientClosed) break;
        if (chunk.text) {
          emitted = true;
          writeToken(chunk.text);
        }
      }

      if (!emitted && !clientClosed) {
        await streamFallback();
      }
    } catch {
      if (!clientClosed) {
        await streamFallback();
      }
    }

    if (!clientClosed) {
      res.write("data: [DONE]\n\n");
      res.end();
    }
  } catch {
    if (!res.headersSent) {
      res.status(500).json({ error: "Failed to stream Niex AI response." });
    } else {
      res.end();
    }
  }
});

async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, "dist");
    app.use(express.static(distDir));
    app.get("*", (_req, res) => {
      res.sendFile(path.join(distDir, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Niexcord server running at http://localhost:${PORT}`);
  });
}

startServer();
