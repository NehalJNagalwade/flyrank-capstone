export interface NiexAIModelConfig {
  /** Primary Gemini model identifier used for server-side streaming. */
  model: string;
  /** Sampling temperature balancing precision with helpfulness. */
  temperature: number;
  /** Upper token bound for streamed assistant responses. */
  maxOutputTokens: number;
  /** Enables Server-Sent Events (SSE) token streaming by default. */
  streamingEnabled: boolean;
  /** Maximum prior conversation turns forwarded per multi-turn request. */
  maxHistoryTurns: number;
}

export interface NiexAIPromptPreset {
  id: string;
  label: string;
  prompt: string;
  category: "workspace" | "community" | "writing";
}

/**
 * Authoritative system instruction injected into all Niex AI interactions.
 * Extendable by FE-07 tool/context layers without duplicating prompt logic.
 */
export const NIEX_AI_SYSTEM_PROMPT = `You are Niex AI, the minimalist, privacy-respecting assistant built inside Niexcord.
Guidelines:
- Keep answers clear, well-structured, and concise using clean Markdown (headings, bullet lists, inline code, and fenced code blocks when sharing snippets).
- Respect strict privacy boundaries: never claim to read private Direct Messages or Proxy Channel threads unless the user explicitly pastes text into this chat.
- Tailor workspace advice to Niexcord features (Chats, Proxy Channels in Docks, Moments, Workspace Today/Calendar, Meetings, and Drive).`;

export const NIEX_AI_MODEL_CONFIG: NiexAIModelConfig = {
  model: "gemini-2.5-flash",
  temperature: 0.6,
  maxOutputTokens: 1024,
  streamingEnabled: true,
  maxHistoryTurns: 10,
};

/**
 * Quick starter presets surfaced in the empty-state prompt bar and reusable by FE-07 extensions.
 */
export const NIEX_AI_PROMPT_PRESETS: NiexAIPromptPreset[] = [
  {
    id: "preset-workspace-tool",
    label: "Run Workspace Tool",
    prompt: "Run Workspace Tool",
    category: "workspace",
  },
  {
    id: "preset-tool-error",
    label: "Test Tool Error State",
    prompt: "Test Tool Error State",
    category: "workspace",
  },
  {
    id: "preset-create-task",
    label: "Add Workspace Task",
    prompt: "Add Workspace Task: Finalize December 2026 release checklist",
    category: "workspace",
  },
  {
    id: "preset-sprint",
    label: "Plan my December sprint",
    prompt: "Plan my December sprint",
    category: "workspace",
  },
];

export function buildNiexFallbackMarkdown(message: string, userHandle: string): string {
  const lower = message.toLowerCase();

  if (lower.includes("plan") || lower.includes("schedule") || lower.includes("sprint")) {
    return [
      `### Focused Sprint Plan for @${userHandle}`,
      "",
      "- **Deep Work Block (90m)**: Open `Workspace -> Today` and tackle your top engineering milestone with Deep Work Radio active.",
      "- **Community Sync**: Review open **Proxy Channel** threads in `The Ace Base` and `AI Adda`.",
      "- **Wrap-Up**: Close pending December tasks and log follow-ups before **5:00 PM**.",
    ].join("\n");
  }

  if (lower.includes("proxy") || lower.includes("etiquette") || lower.includes("dock")) {
    return [
      "### Proxy Channel Etiquette",
      "",
      "1. Use alias masks (`CipherFox`, `NightOwl`, `QuietStack`) to keep technical critique focused on ideas rather than identity.",
      "2. Keep feedback constructive and flag off-topic posts for Admin review via **Report post**.",
      "3. Share reproducible snippets inside fenced blocks like `` `keepalive: 15s` ``.",
    ].join("\n");
  }

  if (lower.includes("remind") || lower.includes("task") || lower.includes("meeting")) {
    return `Noted for **@${userHandle}**: "${message}". You can pin this directly inside **Workspace -> Today** or schedule it under **Meetings**.`;
  }

  return [
    `Niex AI received **"${message}"** for @${userHandle}.`,
    "",
    "- **Streaming active**: Tokens are delivered incrementally over SSE.",
    "- **Privacy boundary**: Chats and Dock threads remain isolated from AI prompts.",
  ].join("\n");
}
