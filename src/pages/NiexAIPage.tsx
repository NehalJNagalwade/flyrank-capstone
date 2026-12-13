import React, { useState } from "react";
import {
  ArrowUp,
  Calendar,
  ChevronLeft,
  Clock,
  Fingerprint,
  FolderKanban,
  ListTodo,
  MessageSquare,
  Plus,
  Search,
  Shield,
  SquarePen,
  X,
} from "lucide-react";
import { sendNiexAIPrompt } from "../services/niexAiService";
import type {
  NiexAIChatSession,
  NiexAIMessage,
  NiexAIReminder,
  ThemeMode,
  UserProfile,
} from "../types/niexcord";
import { NiexAIEmblem } from "../components/NiexLogo";

interface NiexAIPageProps {
  user: UserProfile;
  authToken?: string;
  theme: ThemeMode;
  sessions: NiexAIChatSession[];
  reminders: NiexAIReminder[];
  onUpdateSessions: (sessions: NiexAIChatSession[]) => void;
  onAddReminder: (title: string, timeLabel: string) => void;
  onToggleReminder: (reminderId: string) => void;
  onBackToChats: () => void;
}

type ContextPanelTab = "tasks" | "privacy" | "reminders" | "memory";

export const NiexAIPage: React.FC<NiexAIPageProps> = ({
  user,
  authToken,
  theme,
  sessions,
  reminders,
  onUpdateSessions,
  onAddReminder,
  onToggleReminder,
  onBackToChats,
}) => {
  const [activeSessionId, setActiveSessionId] = useState<string>(sessions[0]?.id ?? "");
  const [promptInput, setPromptInput] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [memoryBannerVisible, setMemoryBannerVisible] = useState(true);
  const [contextTab, setContextTab] = useState<ContextPanelTab>("reminders");
  const [rightPanelOpen, setRightPanelOpen] = useState(true);
  const [isGenerating, setIsGenerating] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [reminderInput, setReminderInput] = useState("");

  const activeSession =
    sessions.find((s) => s.id === activeSessionId) ?? sessions[0];

  const filteredSessions = sessions.filter((s) =>
    s.title.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleNewChat = () => {
    const newSess: NiexAIChatSession = {
      id: `ai-sess-${Date.now()}`,
      title: "New conversation",
      updatedAt: "Just now",
      messages: [],
    };
    onUpdateSessions([newSess, ...sessions]);
    setActiveSessionId(newSess.id);
    setErrorMsg(null);
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    const trimmed = promptInput.trim();
    if (!trimmed || isGenerating || !activeSession) return;

    const userMsg: NiexAIMessage = {
      id: `msg-u-${Date.now()}`,
      role: "user",
      content: trimmed,
      timestamp: "Just now",
    };

    const nextTitle =
      activeSession.messages.length === 0
        ? trimmed.slice(0, 36) + (trimmed.length > 36 ? "..." : "")
        : activeSession.title;

    const updatedWithUser = sessions.map((s) =>
      s.id === activeSession.id
        ? { ...s, title: nextTitle, updatedAt: "Just now", messages: [...s.messages, userMsg] }
        : s
    );
    onUpdateSessions(updatedWithUser);
    setPromptInput("");
    setErrorMsg(null);
    setIsGenerating(true);

    try {
      const data = await sendNiexAIPrompt({
        message: trimmed,
        userHandle: user.handle,
        authToken,
        history: activeSession.messages.map((m) => ({
          role: m.role,
          content: m.content,
        })),
      });

      const aiMsg: NiexAIMessage = {
        id: `msg-a-${Date.now()}`,
        role: "assistant",
        content: data.reply,
        timestamp: "Just now",
        model: data.model,
      };

      onUpdateSessions(
        updatedWithUser.map((s) =>
          s.id === activeSession.id
            ? { ...s, messages: [...s.messages, aiMsg] }
            : s
        )
      );
    } catch (err: unknown) {
      setErrorMsg(
        err instanceof Error ? err.message : "Unable to reach Niex AI service."
      );
    } finally {
      setIsGenerating(false);
    }
  };

  const handleReminderSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    if (!reminderInput.trim()) return;
    onAddReminder(reminderInput.trim(), "Today · Later");
    setReminderInput("");
  };

  return (
    <div className="grid h-full min-h-0 grid-cols-1 lg:grid-cols-[230px_1fr_290px]">
      <aside
        aria-label="Niex AI conversations"
        className="hidden flex-col justify-between border-r border-neutral-200 bg-white p-3 dark:border-[#262626] dark:bg-black lg:flex"
      >
        <div>
          <div className="mb-3 flex items-center justify-between px-1">
            <button
              type="button"
              onClick={onBackToChats}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-neutral-950 hover:opacity-80 dark:text-white"
            >
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
              <span>Niex AI</span>
            </button>
            <button
              type="button"
              onClick={handleNewChat}
              aria-label="Start new Niex AI chat"
              className="rounded p-1 text-neutral-500 hover:bg-neutral-100 dark:hover:bg-[#121212]"
            >
              <SquarePen className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          <div className="space-y-1">
            <button
              type="button"
              onClick={handleNewChat}
              className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs font-medium text-neutral-950 hover:bg-neutral-100 dark:text-white dark:hover:bg-[#121212]"
            >
              <SquarePen className="h-3.5 w-3.5" aria-hidden="true" />
              <span>New chat</span>
            </button>
            <div className="relative">
              <Search
                className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-neutral-500"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search chats"
                aria-label="Search Niex AI chats"
                className="w-full rounded-lg border border-transparent bg-transparent py-1.5 pr-2 pl-8 text-xs text-neutral-950 placeholder:text-neutral-500 focus:border-neutral-200 focus:bg-neutral-50 focus:outline-none dark:text-white dark:focus:border-[#262626] dark:focus:bg-[#121212]"
              />
            </div>
            <button
              type="button"
              onClick={() => setContextTab("tasks")}
              className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs font-medium text-neutral-600 hover:bg-neutral-100 dark:text-neutral-400 dark:hover:bg-[#121212]"
            >
              <FolderKanban className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Projects</span>
            </button>
            <button
              type="button"
              onClick={() => setContextTab("reminders")}
              className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs font-medium text-neutral-600 hover:bg-neutral-100 dark:text-neutral-400 dark:hover:bg-[#121212]"
            >
              <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Upcoming</span>
            </button>
          </div>

          <div className="mt-4 border-t border-neutral-200 pt-3 dark:border-[#262626]">
            <p className="px-2 text-[11px] font-medium text-neutral-500">Recents</p>
            {filteredSessions.every((s) => s.messages.length === 0) ? (
              <div className="mt-8 px-3 text-center">
                <MessageSquare
                  className="mx-auto h-5 w-5 text-neutral-400"
                  aria-hidden="true"
                />
                <p className="mt-2 text-xs font-medium text-neutral-700 dark:text-neutral-300">
                  Your conversations will appear here
                </p>
                <p className="mt-0.5 text-[11px] text-neutral-500">
                  Start a new chat when you&apos;re ready.
                </p>
                <button
                  type="button"
                  onClick={handleNewChat}
                  className="mt-3 rounded-full bg-neutral-950 px-3.5 py-1.5 text-xs font-semibold text-white dark:bg-white dark:text-black"
                >
                  Start a chat
                </button>
              </div>
            ) : (
              <ul className="mt-2 space-y-1">
                {filteredSessions
                  .filter((s) => s.messages.length > 0 || s.id === activeSession?.id)
                  .map((sess) => (
                    <li key={sess.id}>
                      <button
                        type="button"
                        onClick={() => setActiveSessionId(sess.id)}
                        className={`w-full truncate rounded-lg px-2.5 py-1.5 text-left text-xs ${
                          sess.id === activeSession?.id
                            ? "bg-neutral-100 font-semibold text-neutral-950 dark:bg-[#171717] dark:text-white"
                            : "text-neutral-600 hover:bg-neutral-100 dark:text-neutral-400 dark:hover:bg-[#121212]"
                        }`}
                      >
                        {sess.title}
                      </button>
                    </li>
                  ))}
              </ul>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2 rounded-lg border border-neutral-200 bg-neutral-50 px-2.5 py-2 dark:border-[#262626] dark:bg-[#121212]">
          <span className="flex h-6 w-6 items-center justify-center rounded-full bg-purple-600 text-[10px] font-bold text-white">
            {user.initials}
          </span>
          <span className="text-xs font-medium text-neutral-950 dark:text-white">
            {user.handle}
          </span>
        </div>
      </aside>

      <section
        aria-label="Niex AI chat canvas"
        className="flex min-h-0 flex-col bg-white dark:bg-black"
      >
        <div className="flex items-center justify-between border-b border-neutral-200 px-5 py-3 dark:border-[#262626]">
          <span className="rounded-full border border-neutral-200 bg-neutral-50 px-3 py-1 text-xs font-semibold text-neutral-950 dark:border-[#262626] dark:bg-[#121212] dark:text-white">
            Niex AI 1.5
          </span>
          {!rightPanelOpen && (
            <button
              type="button"
              onClick={() => setRightPanelOpen(true)}
              className="text-xs font-medium text-neutral-500 hover:text-neutral-950 dark:hover:text-white"
            >
              Show context
            </button>
          )}
        </div>

        {memoryBannerVisible && (
          <div className="mx-5 mt-3 flex items-center justify-between rounded-xl border border-neutral-200 bg-neutral-50 px-4 py-2.5 text-xs dark:border-[#262626] dark:bg-[#121212]">
            <p className="text-neutral-600 dark:text-neutral-300">
              Niex AI now remembers useful things across chats.{" "}
              <button
                type="button"
                onClick={() => {
                  setRightPanelOpen(true);
                  setContextTab("memory");
                }}
                className="font-medium text-sky-600 hover:underline dark:text-sky-400"
              >
                Manage in Memory
              </button>
            </p>
            <button
              type="button"
              onClick={() => setMemoryBannerVisible(false)}
              aria-label="Dismiss memory banner"
              className="rounded p-1 text-neutral-500 hover:bg-neutral-200 dark:hover:bg-neutral-800"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        )}

        <div className="flex-1 overflow-y-auto px-5 py-6">
          {!activeSession || activeSession.messages.length === 0 ? (
            <div className="mx-auto flex h-full max-w-xl flex-col items-center justify-center text-center">
              <h1 className="font-display text-lg font-semibold text-neutral-950 dark:text-white">
                {theme === "dark" ? "Night mode" : "Day mode"}, {user.handle}. What should
                Niex AI help with?
              </h1>
              <div className="mt-5 flex flex-wrap justify-center gap-2">
                {[
                  "Plan my December sprint",
                  "Summarize Proxy Channel etiquette",
                  "Draft a launch note for Niexcord 1.5",
                ].map((suggestion) => (
                  <button
                    key={suggestion}
                    type="button"
                    onClick={() => setPromptInput(suggestion)}
                    className="rounded-full border border-neutral-200 bg-neutral-50 px-3.5 py-1.5 text-xs text-neutral-700 transition-colors hover:border-neutral-400 dark:border-[#262626] dark:bg-[#121212] dark:text-neutral-300 dark:hover:border-neutral-600"
                  >
                    {suggestion}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="mx-auto max-w-2xl space-y-4">
              {activeSession.messages.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex flex-col ${
                    msg.role === "user" ? "items-end" : "items-start"
                  }`}
                >
                  <div
                    className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap ${
                      msg.role === "user"
                        ? "bg-neutral-950 text-white dark:bg-white dark:text-black"
                        : "border border-neutral-200 bg-neutral-50 text-neutral-950 dark:border-[#262626] dark:bg-[#121212] dark:text-neutral-100"
                    }`}
                  >
                    {msg.content}
                  </div>
                  <span className="mt-1 text-[11px] text-neutral-500">
                    {msg.role === "assistant" && msg.model ? `${msg.model} · ` : ""}
                    {msg.timestamp}
                  </span>
                </div>
              ))}
              {isGenerating && (
                <div className="inline-flex items-center gap-2 rounded-2xl border border-neutral-200 bg-neutral-50 px-4 py-2.5 text-xs text-neutral-500 dark:border-[#262626] dark:bg-[#121212]">
                  <span>Niex AI is thinking...</span>
                </div>
              )}
              {errorMsg && (
                <p role="alert" className="text-xs text-red-500">
                  {errorMsg}
                </p>
              )}
            </div>
          )}
        </div>

        <div className="px-5 pt-2 pb-4">
          <form
            onSubmit={handleSubmit}
            className="mx-auto flex max-w-2xl items-center gap-2 rounded-full border border-neutral-200 bg-neutral-50 px-3 py-1.5 dark:border-[#262626] dark:bg-[#121212]"
          >
            <button
              type="button"
              onClick={handleNewChat}
              aria-label="New Niex AI prompt"
              className="inline-flex h-8 w-8 items-center justify-center rounded-full text-neutral-500 hover:bg-neutral-200 dark:hover:bg-neutral-800"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
            </button>
            <input
              type="text"
              value={promptInput}
              onChange={(event) => setPromptInput(event.target.value)}
              placeholder="Message Niex AI..."
              aria-label="Message Niex AI"
              className="flex-1 bg-transparent text-sm text-neutral-950 placeholder:text-neutral-500 focus:outline-none dark:text-white"
            />
            <button
              type="submit"
              disabled={isGenerating}
              aria-label="Send message to Niex AI"
              className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-neutral-950 text-white transition-colors hover:bg-neutral-800 disabled:opacity-50 dark:bg-white dark:text-black dark:hover:bg-neutral-200"
            >
              <ArrowUp className="h-4 w-4" aria-hidden="true" />
            </button>
          </form>
          <p className="mt-2 text-center text-[11px] text-neutral-500">
            Niex AI can make mistakes. Niex AI cannot read your chat and dock messages.
          </p>
        </div>
      </section>

      {rightPanelOpen && (
        <aside
          aria-label="Niex AI context panel"
          className="hidden flex-col border-l border-neutral-200 bg-white p-4 dark:border-[#262626] dark:bg-black xl:flex"
        >
          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => setRightPanelOpen(false)}
              aria-label="Close context panel"
              className="rounded p-1 text-neutral-500 hover:bg-neutral-100 dark:hover:bg-[#121212]"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          <div className="mt-2 flex flex-col items-center text-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-full border border-neutral-200 bg-neutral-50 dark:border-[#262626] dark:bg-[#121212]">
              <NiexAIEmblem size={28} />
            </div>
            <h2 className="mt-2.5 font-display text-sm font-bold text-neutral-950 dark:text-white">
              Niex AI
            </h2>
            <p className="mt-0.5 text-xs text-emerald-600 dark:text-emerald-400">Active</p>
          </div>

          <div
            role="tablist"
            aria-label="Niex AI context tabs"
            className="mt-4 grid grid-cols-4 gap-1 rounded-xl border border-neutral-200 bg-neutral-50 p-1 dark:border-[#262626] dark:bg-[#121212]"
          >
            <button
              type="button"
              role="tab"
              aria-selected={contextTab === "tasks"}
              aria-label="Tasks tab"
              onClick={() => setContextTab("tasks")}
              className={`flex items-center justify-center rounded-lg py-2 ${
                contextTab === "tasks"
                  ? "bg-white text-neutral-950 shadow-xs dark:bg-[#262626] dark:text-white"
                  : "text-neutral-500"
              }`}
            >
              <ListTodo className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={contextTab === "privacy"}
              aria-label="Privacy tab"
              onClick={() => setContextTab("privacy")}
              className={`flex items-center justify-center rounded-lg py-2 ${
                contextTab === "privacy"
                  ? "bg-white text-neutral-950 shadow-xs dark:bg-[#262626] dark:text-white"
                  : "text-neutral-500"
              }`}
            >
              <Shield className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={contextTab === "reminders"}
              aria-label="Upcoming reminders tab"
              onClick={() => setContextTab("reminders")}
              className={`flex items-center justify-center rounded-lg py-2 ${
                contextTab === "reminders"
                  ? "bg-white text-neutral-950 shadow-xs dark:bg-[#262626] dark:text-white"
                  : "text-neutral-500"
              }`}
            >
              <Clock className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={contextTab === "memory"}
              aria-label="Memory tab"
              onClick={() => setContextTab("memory")}
              className={`flex items-center justify-center rounded-lg py-2 ${
                contextTab === "memory"
                  ? "bg-white text-neutral-950 shadow-xs dark:bg-[#262626] dark:text-white"
                  : "text-neutral-500"
              }`}
            >
              <Fingerprint className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          <div className="mt-4 flex-1 overflow-y-auto">
            {contextTab === "reminders" && (
              <div className="space-y-3">
                <form onSubmit={handleReminderSubmit} className="flex gap-1.5">
                  <input
                    type="text"
                    value={reminderInput}
                    onChange={(e) => setReminderInput(e.target.value)}
                    placeholder="Add reminder..."
                    aria-label="Add reminder"
                    className="flex-1 rounded-lg border border-neutral-200 bg-neutral-50 px-2.5 py-1.5 text-xs text-neutral-950 dark:border-[#262626] dark:bg-[#121212] dark:text-white"
                  />
                  <button
                    type="submit"
                    aria-label="Save reminder"
                    className="rounded-lg bg-neutral-950 px-2.5 py-1.5 text-xs font-semibold text-white dark:bg-white dark:text-black"
                  >
                    Add
                  </button>
                </form>

                {reminders.length === 0 ? (
                  <div className="rounded-xl border border-neutral-200 bg-neutral-50 p-4 text-center text-xs text-neutral-500 dark:border-[#262626] dark:bg-[#121212]">
                    Nothing coming up. Ask Niex AI to remind you of something, or to add
                    an event or task.
                  </div>
                ) : (
                  <ul className="space-y-2">
                    {reminders.map((rem) => (
                      <li key={rem.id}>
                        <button
                          type="button"
                          onClick={() => onToggleReminder(rem.id)}
                          className="w-full rounded-xl border border-neutral-200 bg-neutral-50 p-3 text-left dark:border-[#262626] dark:bg-[#121212]"
                        >
                          <p
                            className={`text-xs font-medium ${
                              rem.completed
                                ? "text-neutral-500 line-through"
                                : "text-neutral-950 dark:text-white"
                            }`}
                          >
                            {rem.title}
                          </p>
                          <p className="mt-1 text-[11px] text-neutral-500">
                            {rem.timeLabel}
                          </p>
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}

            {contextTab === "privacy" && (
              <div className="rounded-xl border border-neutral-200 bg-neutral-50 p-4 text-xs leading-relaxed text-neutral-600 dark:border-[#262626] dark:bg-[#121212] dark:text-neutral-300">
                <p className="font-semibold text-neutral-950 dark:text-white">
                  Zero Cross-Scope Access
                </p>
                <p className="mt-1.5">
                  Niex AI operates exclusively on prompts routed through our server proxy.
                  Private Direct Messages and Proxy Channel threads remain isolated.
                </p>
              </div>
            )}

            {contextTab === "tasks" && (
              <div className="rounded-xl border border-neutral-200 bg-neutral-50 p-4 text-xs leading-relaxed text-neutral-600 dark:border-[#262626] dark:bg-[#121212] dark:text-neutral-300">
                <p className="font-semibold text-neutral-950 dark:text-white">
                  Workspace Sync Ready
                </p>
                <p className="mt-1.5">
                  Ask Niex AI to break down December 2026 sprint tasks into focused 90-minute
                  blocks.
                </p>
              </div>
            )}

            {contextTab === "memory" && (
              <div className="rounded-xl border border-neutral-200 bg-neutral-50 p-4 text-xs leading-relaxed text-neutral-600 dark:border-[#262626] dark:bg-[#121212] dark:text-neutral-300">
                <p className="font-semibold text-neutral-950 dark:text-white">
                  Saved Context
                </p>
                <ul className="mt-2 list-disc space-y-1 pl-4">
                  <li>Handle: @{user.handle}</li>
                  <li>Preferred theme: {theme === "dark" ? "OLED Dark" : "Pure Light"}</li>
                  <li>Build target: Niexcord Web 1.5.0</li>
                </ul>
              </div>
            )}
          </div>
        </aside>
      )}
    </div>
  );
};
