export interface NiexAIReply {
  reply: string;
  model: string;
  demoMode: boolean;
}

function getApiBaseUrl(): string {
  const env = import.meta.env as Record<string, string | undefined>;
  return (env.VITE_API_BASE_URL ?? "").trim().replace(/\/$/, "");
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

  const response = await fetch(`${baseUrl}/api/niex-ai`, {
    method: "POST",
    headers,
    body: JSON.stringify({
      message: params.message,
      userHandle: params.userHandle,
      history: params.history,
    }),
  });

  const data = (await response.json()) as {
    reply?: string;
    model?: string;
    demoMode?: boolean;
    error?: string;
  };

  if (!response.ok || !data.reply) {
    throw new Error(data.error || "Niex AI could not respond.");
  }

  return {
    reply: data.reply,
    model: data.model || "gemini-4-hydrogen",
    demoMode: Boolean(data.demoMode),
  };
}
