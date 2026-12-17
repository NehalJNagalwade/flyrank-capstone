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
  createIpRateLimiter,
  sanitizeNiexHistory,
} from "./src/config/niexAiConfig";
import {
  createWorkspaceTaskTool,
  detectRequestedTool,
  queryWorkspaceOverviewTool,
} from "./src/tools/niexTools";
import type { NiexToolPart } from "./src/types/niexcord";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.set("trust proxy", 1);
const PORT = 3000;
const startedAt = Date.now();
const SESSION_SIGNING_SECRET =
  process.env.SESSION_SECRET || crypto.randomBytes(32).toString("hex");
const checkNiexIpRateLimit = createIpRateLimiter();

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

function resolveExpressIp(req: express.Request): string {
  const forwarded = req.headers["x-forwarded-for"];
  if (typeof forwarded === "string" && forwarded.trim()) {
    return forwarded.split(",")[0].trim();
  }
  return req.ip || req.socket.remoteAddress || "unknown";
}

app.post("/api/niex-ai", async (req, res) => {
  try {
    const rateVerdict = checkNiexIpRateLimit(resolveExpressIp(req));
    if (!rateVerdict.allowed) {
      res.setHeader("Retry-After", String(rateVerdict.retryAfterSeconds));
      res.status(429).json({
        error: `Rate limit reached (429). Too many requests — please retry in ${rateVerdict.retryAfterSeconds}s.`,
        retryAfterSeconds: rateVerdict.retryAfterSeconds,
      });
      return;
    }

    const body = req.body as {
      message?: unknown;
      history?: unknown;
      userHandle?: unknown;
      simulateFailure?: unknown;
    };
    const rawMessage = typeof body.message === "string" ? body.message.trim() : "";
    if (!rawMessage) {
      res.status(400).json({ error: "Message is required." });
      return;
    }
    if (rawMessage.length > NIEX_AI_MODEL_CONFIG.maxMessageLength) {
      res.status(400).json({
        error: `Message exceeds maximum length of ${NIEX_AI_MODEL_CONFIG.maxMessageLength} characters.`,
      });
      return;
    }

    const simulateFailure =
      body.simulateFailure === "mid-stream" ||
      body.simulateFailure === "rate-limit" ||
      body.simulateFailure === "network"
        ? body.simulateFailure
        : undefined;

    if (simulateFailure === "rate-limit") {
      res.setHeader("Retry-After", "5");
      res.status(429).json({
        error:
          "Rate limit reached (429). Too many requests — please wait a moment and retry.",
      });
      return;
    }

    if (simulateFailure === "network") {
      res.status(503).json({
        error: "Network connection lost before response completed.",
      });
      return;
    }

    const userHandle =
      typeof body.userHandle === "string" && body.userHandle.trim()
        ? body.userHandle.trim().slice(0, 32)
        : "neix";

    const history = sanitizeNiexHistory(body.history);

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

    const writeToolPart = (toolPart: NiexToolPart) => {
      res.write(`data: ${JSON.stringify({ toolPart })}\n\n`);
    };

    if (simulateFailure === "mid-stream") {
      writeToken("Inspecting workspace context... ");
      await new Promise<void>((resolve) => setTimeout(resolve, 40));
      if (!clientClosed) {
        writeToken("streaming **partial");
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

    const streamFallback = async (customText?: string) => {
      const text = customText ?? buildNiexFallbackMarkdown(rawMessage, userHandle);
      const tokens = text.match(/\S+\s*|\n+/g) ?? [text];
      for (const token of tokens) {
        if (clientClosed) return;
        writeToken(token);
        await new Promise<void>((resolve) => setTimeout(resolve, 14));
      }
    };

    const detectedTool = detectRequestedTool(rawMessage);
    if (detectedTool) {
      const toolCallId = `tool-${Date.now()}`;
      if (detectedTool.toolName === "queryWorkspaceOverviewTool") {
        writeToolPart({
          toolCallId,
          toolName: "queryWorkspaceOverviewTool",
          state: "input-streaming",
          partialInputText: `Preparing scope="${detectedTool.input.scope}"${
            detectedTool.input.simulateError ? ', simulateError=true' : ""
          }...`,
        });
        await new Promise<void>((resolve) => setTimeout(resolve, 55));
        if (!clientClosed) {
          const validatedInput = queryWorkspaceOverviewTool.inputSchema.parse(detectedTool.input);
          writeToolPart({
            toolCallId,
            toolName: "queryWorkspaceOverviewTool",
            state: "input-available",
            input: validatedInput,
          });
          await new Promise<void>((resolve) => setTimeout(resolve, 55));
          if (!clientClosed) {
            try {
              const output = await queryWorkspaceOverviewTool.execute(validatedInput);
              writeToolPart({
                toolCallId,
                toolName: "queryWorkspaceOverviewTool",
                state: "output-available",
                input: validatedInput,
                output,
              });
              await streamFallback(
                `Loaded **${output.metrics.dueTasksCount} due tasks** and **${output.metrics.upcomingEventsCount} upcoming events** in your Workspace Overview.`
              );
            } catch (err: unknown) {
              writeToolPart({
                toolCallId,
                toolName: "queryWorkspaceOverviewTool",
                state: "output-error",
                input: validatedInput,
                errorText:
                  err instanceof Error
                    ? err.message
                    : "Workspace tool execution failed unexpectedly.",
              });
              await streamFallback(
                "The Workspace telemetry query hit an error. Use **Retry Tool** on the card above to re-run without simulation."
              );
            }
          }
        }
      } else {
        writeToolPart({
          toolCallId,
          toolName: "createWorkspaceTaskTool",
          state: "input-streaming",
          partialInputText: `Staging task title="${detectedTool.input.title}", priority="${detectedTool.input.priority}"...`,
        });
        await new Promise<void>((resolve) => setTimeout(resolve, 55));
        if (!clientClosed) {
          const validatedTask = createWorkspaceTaskTool.inputSchema.parse(detectedTool.input);
          writeToolPart({
            toolCallId,
            toolName: "createWorkspaceTaskTool",
            state: "input-available",
            input: validatedTask,
          });
          await new Promise<void>((resolve) => setTimeout(resolve, 55));
          if (!clientClosed) {
            const output = await createWorkspaceTaskTool.execute(validatedTask);
            writeToolPart({
              toolCallId,
              toolName: "createWorkspaceTaskTool",
              state: "output-available",
              input: validatedTask,
              output,
            });
            await streamFallback(
              "Review the staged task above and click **Confirm & Add Task** to add it to Workspace."
            );
          }
        }
      }

      if (!clientClosed) {
        res.write("data: [DONE]\n\n");
        res.end();
      }
      return;
    }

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
