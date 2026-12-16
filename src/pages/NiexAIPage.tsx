import React, { useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  ArrowDown,
  ArrowUp,
  Box,
  Calendar,
  ChevronLeft,
  Clock,
  Fingerprint,
  FolderKanban,
  History,
  ListTodo,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  RotateCcw,
  Search,
  Shield,
  Sparkles,
  Square,
  SquarePen,
  Trash2,
  Wrench,
  X,
} from "lucide-react";
import {
  NIEX_AI_MODEL_CONFIG,
  NIEX_AI_PROMPT_PRESETS,
} from "../config/niexAiConfig";
import { NiexAIStreamError, streamNiexAIPrompt } from "../services/niexAiService";
import { queryWorkspaceOverviewTool } from "../tools/niexTools";
import type {
  CalendarEvent,
  CreateWorkspaceTaskInput,
  Dock,
  NiexAIChatSession,
  NiexAIMessage,
  NiexAIReminder,
  NiexToolPart,
  SimulateFailureMode,
  ThemeMode,
  UserProfile,
  WorkspaceTask,
} from "../types/niexcord";
import { NiexAIEmblem } from "../components/NiexLogo";
import {
  StatefulActionButton,
  type ActionButtonState,
} from "../components/StatefulActionButton";
import { StreamingMarkdown } from "../components/StreamingMarkdown";
import { ToolCallCard } from "../components/ToolCallCard";

interface NiexAIPageProps {
  user: UserProfile;
  authToken?: string;
  theme: ThemeMode;
  sessions: NiexAIChatSession[];
  reminders: NiexAIReminder[];
  tasks: WorkspaceTask[];
  events: CalendarEvent[];
  docks: Dock[];
  onUpdateSessions: (sessions: NiexAIChatSession[]) => void;
  onAddReminder: (title: string, timeLabel: string) => void;
  onToggleReminder: (reminderId: string) => void;
  onAddTask: (title: string, workspace: "Personal" | "Team") => void;
  onOpenWorkspace: () => void;
  onBackToChats: () => void;
  onOpenMotionLab?: () => void;
  onOpen3DLab?: () => void;
  onOpenShaderHero?: () => void;
}

type ContextPanelTab = "tasks" | "privacy" | "reminders" | "memory";

interface UndoDeleteState {
  session: NiexAIChatSession;
  index: number;
  previousActiveId: string;
}

function upsertToolPart(
  existing: NiexToolPart[] | undefined,
  incoming: NiexToolPart
): NiexToolPart[] {
  const list = existing ?? [];
  const idx = list.findIndex((item) => item.toolCallId === incoming.toolCallId);
  if (idx === -1) return [...list, incoming];
  return list.map((item, i) => (i === idx ? incoming : item));
}

export const NiexAIPage: React.FC<NiexAIPageProps> = ({
  user,
  authToken,
  theme,
  sessions,
  reminders,
  tasks,
  events,
  docks,
  onUpdateSessions,
  onAddReminder,
  onToggleReminder,
  onAddTask,
  onOpenWorkspace,
  onBackToChats,
  onOpenMotionLab,
  onOpen3DLab,
  onOpenShaderHero,
}) => {
  const [activeSessionId, setActiveSessionId] = useState<string>(sessions[0]?.id ?? "");
  const [promptInput, setPromptInput] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [memoryBannerVisible, setMemoryBannerVisible] = useState(true);
  const [contextTab, setContextTab] = useState<ContextPanelTab>("reminders");
  const [rightPanelOpen, setRightPanelOpen] = useState(true);
  const [desktopHistoryOpen, setDesktopHistoryOpen] = useState(true);
  const [mobileHistoryOpen, setMobileHistoryOpen] = useState(false);
  const [isStreaming, setIsStreaming] = useState(false);
  const [streamingMessageId, setStreamingMessageId] = useState<string | null>(null);
  const [retryingMessageId, setRetryingMessageId] = useState<string | null>(null);
  const [sendButtonState, setSendButtonState] = useState<ActionButtonState>("idle");
  const [reminderInput, setReminderInput] = useState("");
  const [isPinnedToBottom, setIsPinnedToBottom] = useState(true);
  const [undoDelete, setUndoDelete] = useState<UndoDeleteState | null>(null);
  const [liveAnnouncement, setLiveAnnouncement] = useState("");

  const abortControllerRef = useRef<AbortController | null>(null);
  const sendResetTimerRef = useRef<number | null>(null);
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const sessionsRef = useRef<NiexAIChatSession[]>(sessions);
  sessionsRef.current = sessions;

  const activeSession =
    sessions.find((s) => s.id === activeSessionId) ?? sessions[0];

  const filteredSessions = sessions.filter((s) =>
    s.title.toLowerCase().includes(searchTerm.toLowerCase())
  );

  useEffect(() => {
    if (!isPinnedToBottom) return;
    const container = scrollContainerRef.current;
    if (container) {
      container.scrollTop = container.scrollHeight;
    }
  }, [activeSession?.messages, isPinnedToBottom]);

  useEffect(() => {
    if (!mobileHistoryOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setMobileHistoryOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [mobileHistoryOpen]);

  useEffect(() => {
    return () => {
      abortControllerRef.current?.abort();
      if (sendResetTimerRef.current !== null) {
        window.clearTimeout(sendResetTimerRef.current);
      }
    };
  }, []);

  const scheduleSendButtonReset = (delayMs: number) => {
    if (sendResetTimerRef.current !== null) {
      window.clearTimeout(sendResetTimerRef.current);
    }
    sendResetTimerRef.current = window.setTimeout(() => {
      setSendButtonState("idle");
      sendResetTimerRef.current = null;
    }, delayMs);
  };

  const handleScroll = () => {
    const el = scrollContainerRef.current;
    if (!el) return;
    const distanceFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
    setIsPinnedToBottom(distanceFromBottom < 64);
  };

  const handleJumpToLatest = () => {
    const el = scrollContainerRef.current;
    if (el) {
      el.scrollTop = el.scrollHeight;
    }
    setIsPinnedToBottom(true);
  };

  const handleSelectSession = (sessionId: string) => {
    if (isStreaming) {
      abortControllerRef.current?.abort();
      setIsStreaming(false);
      setStreamingMessageId(null);
      setRetryingMessageId(null);
    }
    setActiveSessionId(sessionId);
    setMobileHistoryOpen(false);
  };

  const handleNewChat = () => {
    if (isStreaming) {
      abortControllerRef.current?.abort();
    }
    const newSess: NiexAIChatSession = {
      id: `ai-sess-${Date.now()}`,
      title: "New conversation",
      updatedAt: "Just now",
      messages: [],
    };
    const next = [newSess, ...sessionsRef.current];
    sessionsRef.current = next;
    onUpdateSessions(next);
    setActiveSessionId(newSess.id);
    setMobileHistoryOpen(false);
    setIsStreaming(false);
    setStreamingMessageId(null);
    setRetryingMessageId(null);
  };

  const handleDeleteSession = (sessionId: string) => {
    const currentList = sessionsRef.current;
    const idx = currentList.findIndex((s) => s.id === sessionId);
    if (idx === -1) return;

    const deletedSession = currentList[idx];
    const remaining = currentList.filter((s) => s.id !== sessionId);
    let nextSessions = remaining;
    let nextActive = activeSession?.id ?? "";

    if (remaining.length === 0) {
      const replacement: NiexAIChatSession = {
        id: `ai-sess-${Date.now()}`,
        title: "New conversation",
        updatedAt: "Just now",
        messages: [],
      };
      nextSessions = [replacement];
      nextActive = replacement.id;
    } else if (sessionId === activeSession?.id) {
      nextActive = remaining[0].id;
    }

    sessionsRef.current = nextSessions;
    onUpdateSessions(nextSessions);
    setActiveSessionId(nextActive);
    setUndoDelete({
      session: deletedSession,
      index: idx,
      previousActiveId: sessionId,
    });
  };

  const handleUndoDelete = () => {
    if (!undoDelete) return;
    const restored = [...sessionsRef.current];
    const filtered = restored.filter(
      (s) => !(s.messages.length === 0 && s.title === "New conversation" && restored.length === 1)
    );
    const insertIdx = Math.min(undoDelete.index, filtered.length);
    filtered.splice(insertIdx, 0, undoDelete.session);
    sessionsRef.current = filtered;
    onUpdateSessions(filtered);
    setActiveSessionId(undoDelete.session.id);
    setUndoDelete(null);
  };

  const handleStopStreaming = () => {
    abortControllerRef.current?.abort();
    abortControllerRef.current = null;
    setIsStreaming(false);
    setStreamingMessageId(null);
    setRetryingMessageId(null);
    setSendButtonState("idle");
  };

  const patchMessageToolPart = (
    sessionId: string,
    messageId: string,
    toolPart: NiexToolPart
  ) => {
    const nextSessions = sessionsRef.current.map((s) =>
      s.id === sessionId
        ? {
            ...s,
            messages: s.messages.map((m) =>
              m.id === messageId
                ? { ...m, toolParts: upsertToolPart(m.toolParts, toolPart) }
                : m
            ),
          }
        : s
    );
    sessionsRef.current = nextSessions;
    onUpdateSessions(nextSessions);
  };

  const runStreamIntoAssistantMessage = async (params: {
    sessionId: string;
    assistantMsgId: string;
    promptText: string;
    historyForRequest: { role: "user" | "assistant"; content: string }[];
    simulateFailure?: SimulateFailureMode;
  }) => {
    const { sessionId, assistantMsgId, promptText, historyForRequest, simulateFailure } = params;
    const controller = new AbortController();
    abortControllerRef.current = controller;

    let accumulated = "";
    let sawToolPart = false;
    setLiveAnnouncement("Niex AI is thinking.");

    try {
      const result = await streamNiexAIPrompt({
        message: promptText,
        userHandle: user.handle,
        authToken,
        history: historyForRequest,
        signal: controller.signal,
        simulateFailure,
        toolContext: { tasks, events, docks },
        onToolPart: (toolPart) => {
          sawToolPart = true;
          patchMessageToolPart(sessionId, assistantMsgId, toolPart);
        },
        onToken: (token) => {
          accumulated += token;
          const nextSessions = sessionsRef.current.map((s) =>
            s.id === sessionId
              ? {
                  ...s,
                  messages: s.messages.map((m) =>
                    m.id === assistantMsgId ? { ...m, content: accumulated } : m
                  ),
                }
              : s
          );
          sessionsRef.current = nextSessions;
          onUpdateSessions(nextSessions);
        },
      });

      const finalContent = accumulated || result.reply;
      const finalizedSessions = sessionsRef.current.map((s) =>
        s.id === sessionId
          ? {
              ...s,
              messages: s.messages.map((m) =>
                m.id === assistantMsgId
                  ? {
                      ...m,
                      content: finalContent || (sawToolPart ? "" : "(Stopped)"),
                      model: result.model,
                      error: undefined,
                    }
                  : m
              ),
            }
          : s
      );
      sessionsRef.current = finalizedSessions;
      onUpdateSessions(finalizedSessions);
      if (result.aborted) {
        setSendButtonState("idle");
        setLiveAnnouncement("Niex AI response stopped.");
      } else {
        setSendButtonState("success");
        setLiveAnnouncement("Niex AI finished responding.");
        scheduleSendButtonReset(1400);
      }
    } catch (err: unknown) {
      const streamError = err instanceof NiexAIStreamError ? err : null;
      const preservedContent = accumulated || streamError?.partialReply || "";
      const errorMessage =
        err instanceof Error
          ? err.message
          : "Unable to complete Niex AI response.";

      const erroredSessions = sessionsRef.current.map((s) =>
        s.id === sessionId
          ? {
              ...s,
              messages: s.messages.map((m) =>
                m.id === assistantMsgId
                  ? {
                      ...m,
                      content: preservedContent,
                      error: {
                        message: errorMessage,
                        code: streamError?.code,
                        statusCode: streamError?.statusCode,
                        retryPrompt: promptText,
                      },
                    }
                  : m
              ),
            }
          : s
      );
      sessionsRef.current = erroredSessions;
      onUpdateSessions(erroredSessions);
      setSendButtonState("error");
      setLiveAnnouncement("Niex AI response interrupted. Retry is available.");
      scheduleSendButtonReset(1800);
    } finally {
      if (abortControllerRef.current === controller) {
        abortControllerRef.current = null;
      }
      setIsStreaming(false);
      setStreamingMessageId(null);
      setRetryingMessageId(null);
    }
  };

  const executePrompt = async (
    rawText: string,
    simulateFailure?: SimulateFailureMode
  ) => {
    const trimmed = rawText.trim();
    if (!trimmed || isStreaming || !activeSession) return;

    const targetSessionId = activeSession.id;
    const now = Date.now();
    const userMsg: NiexAIMessage = {
      id: `msg-u-${now}`,
      role: "user",
      content: trimmed,
      timestamp: "Just now",
    };

    const assistantMsgId = `msg-a-${now + 1}`;
    const assistantPlaceholder: NiexAIMessage = {
      id: assistantMsgId,
      role: "assistant",
      content: "",
      timestamp: "Just now",
      model: NIEX_AI_MODEL_CONFIG.model,
      toolParts: [],
    };

    const nextTitle =
      activeSession.messages.length === 0
        ? trimmed.slice(0, 36) + (trimmed.length > 36 ? "..." : "")
        : activeSession.title;

    const historyForRequest = activeSession.messages.map((m) => ({
      role: m.role,
      content: m.content,
    }));

    const initialUpdated = sessionsRef.current.map((s) =>
      s.id === targetSessionId
        ? {
            ...s,
            title: nextTitle,
            updatedAt: "Just now",
            messages: [...s.messages, userMsg, assistantPlaceholder],
          }
        : s
    );
    sessionsRef.current = initialUpdated;
    onUpdateSessions(initialUpdated);

    if (sendResetTimerRef.current !== null) {
      window.clearTimeout(sendResetTimerRef.current);
      sendResetTimerRef.current = null;
    }
    setPromptInput("");
    setIsPinnedToBottom(true);
    setIsStreaming(true);
    setSendButtonState("loading");
    setStreamingMessageId(assistantMsgId);

    await runStreamIntoAssistantMessage({
      sessionId: targetSessionId,
      assistantMsgId,
      promptText: trimmed,
      historyForRequest,
      simulateFailure,
    });
  };

  const handleRetryFailedMessage = async (
    sessionId: string,
    assistantMsgId: string,
    retryPrompt: string
  ) => {
    if (isStreaming || retryingMessageId) return;
    const targetSession = sessionsRef.current.find((s) => s.id === sessionId);
    if (!targetSession) return;

    const msgIndex = targetSession.messages.findIndex((m) => m.id === assistantMsgId);
    const historyBefore = targetSession.messages
      .slice(0, Math.max(0, msgIndex - 1))
      .map((m) => ({ role: m.role, content: m.content }));

    const resetSessions = sessionsRef.current.map((s) =>
      s.id === sessionId
        ? {
            ...s,
            messages: s.messages.map((m) =>
              m.id === assistantMsgId
                ? { ...m, content: "", error: undefined, timestamp: "Just now" }
                : m
            ),
          }
        : s
    );
    sessionsRef.current = resetSessions;
    onUpdateSessions(resetSessions);

    setIsPinnedToBottom(true);
    setIsStreaming(true);
    setStreamingMessageId(assistantMsgId);
    setRetryingMessageId(assistantMsgId);

    await runStreamIntoAssistantMessage({
      sessionId,
      assistantMsgId,
      promptText: retryPrompt,
      historyForRequest: historyBefore,
    });
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    await executePrompt(promptInput);
  };

  const handleRetryTool = async (
    sessionId: string,
    messageId: string,
    part: NiexToolPart
  ) => {
    if (part.toolName !== "queryWorkspaceOverviewTool") return;

    const retryInput = {
      scope: part.input?.scope ?? "all",
      simulateError: false,
    } as const;

    patchMessageToolPart(sessionId, messageId, {
      toolCallId: part.toolCallId,
      toolName: "queryWorkspaceOverviewTool",
      state: "input-available",
      input: retryInput,
    });

    try {
      const output = await queryWorkspaceOverviewTool.execute(retryInput, {
        tasks,
        events,
        docks,
      });
      patchMessageToolPart(sessionId, messageId, {
        toolCallId: part.toolCallId,
        toolName: "queryWorkspaceOverviewTool",
        state: "output-available",
        input: retryInput,
        output,
      });
    } catch (err: unknown) {
      patchMessageToolPart(sessionId, messageId, {
        toolCallId: part.toolCallId,
        toolName: "queryWorkspaceOverviewTool",
        state: "output-error",
        input: retryInput,
        errorText: err instanceof Error ? err.message : "Retry failed.",
      });
    }
  };

  const handleConfirmTask = (
    sessionId: string,
    messageId: string,
    toolCallId: string,
    input: CreateWorkspaceTaskInput
  ) => {
    onAddTask(input.title, "Personal");
    patchMessageToolPart(sessionId, messageId, {
      toolCallId,
      toolName: "createWorkspaceTaskTool",
      state: "output-available",
      input,
      output: {
        taskId: `confirmed-${Date.now()}`,
        title: input.title,
        priority: input.priority,
        dueDate: input.dueDate,
        confirmationState: "confirmed",
      },
    });
  };

  const handleCancelTask = (
    sessionId: string,
    messageId: string,
    part: NiexToolPart
  ) => {
    if (part.toolName !== "createWorkspaceTaskTool" || !part.output) return;
    patchMessageToolPart(sessionId, messageId, {
      ...part,
      output: {
        ...part.output,
        confirmationState: "cancelled",
      },
    });
  };

  const handleReminderSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    if (!reminderInput.trim()) return;
    onAddReminder(reminderInput.trim(), "Today · Later");
    setReminderInput("");
  };

  const renderHistoryContent = (isMobileDrawer: boolean) => (
    <div className="flex h-full min-h-0 flex-col justify-between">
      <div className="min-h-0 flex-1 overflow-y-auto">
        <div className="mb-3 flex items-center justify-between px-1">
          <button
            type="button"
            onClick={onBackToChats}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-neutral-950 hover:opacity-80 dark:text-white"
          >
            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            <span>Niex AI</span>
          </button>
          {isMobileDrawer ? (
            <button
              type="button"
              onClick={() => setMobileHistoryOpen(false)}
              aria-label="Close conversation history"
              className="rounded-lg p-1.5 text-neutral-600 hover:bg-neutral-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-950 dark:text-neutral-400 dark:hover:bg-[#121212] dark:focus-visible:outline-white"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setDesktopHistoryOpen(false)}
              aria-label="Collapse conversation history"
              aria-expanded={desktopHistoryOpen}
              className="rounded-lg p-1 text-neutral-600 hover:bg-neutral-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-950 dark:text-neutral-400 dark:hover:bg-[#121212] dark:focus-visible:outline-white"
            >
              <PanelLeftClose className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
        </div>

        <div className="space-y-1.5">
          <button
            type="button"
            onClick={handleNewChat}
            aria-label="New Chat"
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-neutral-950 px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-neutral-800 dark:bg-white dark:text-black dark:hover:bg-neutral-200"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            <span>New Chat</span>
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
              aria-label={isMobileDrawer ? "Search history drawer" : "Search Niex AI chats"}
              className="w-full rounded-lg border border-neutral-200 bg-neutral-50 py-1.5 pr-2 pl-8 text-xs text-neutral-950 placeholder:text-neutral-500 focus:border-neutral-400 focus:outline-none dark:border-[#262626] dark:bg-[#121212] dark:text-white"
            />
          </div>

          <div className="grid grid-cols-2 gap-1 pt-0.5">
            <button
              type="button"
              onClick={() => setContextTab("tasks")}
              className="flex items-center justify-center gap-1.5 rounded-lg border border-neutral-200 px-2 py-1.5 text-[11px] font-medium text-neutral-600 hover:bg-neutral-100 dark:border-[#262626] dark:text-neutral-400 dark:hover:bg-[#121212]"
            >
              <FolderKanban className="h-3 w-3" aria-hidden="true" />
              <span>Projects</span>
            </button>
            <button
              type="button"
              onClick={() => setContextTab("reminders")}
              className="flex items-center justify-center gap-1.5 rounded-lg border border-neutral-200 px-2 py-1.5 text-[11px] font-medium text-neutral-600 hover:bg-neutral-100 dark:border-[#262626] dark:text-neutral-400 dark:hover:bg-[#121212]"
            >
              <Calendar className="h-3 w-3" aria-hidden="true" />
              <span>Upcoming</span>
            </button>
          </div>
        </div>

        <div className="mt-4 border-t border-neutral-200 pt-3 dark:border-[#262626]">
          <div className="flex items-center justify-between px-1">
            <p className="text-[11px] font-medium text-neutral-500">
              Saved threads
            </p>
            <span className="font-mono-tabular text-[11px] text-neutral-500">
              {sessions.length}
            </span>
          </div>

          {filteredSessions.length === 0 ? (
            <div className="mt-6 rounded-xl border border-neutral-200 bg-neutral-50 p-3.5 text-center dark:border-[#262626] dark:bg-[#121212]">
              <p className="text-xs font-medium text-neutral-700 dark:text-neutral-300">
                No matching conversations
              </p>
              <button
                type="button"
                onClick={() => setSearchTerm("")}
                className="mt-2 rounded-full border border-neutral-300 px-3 py-1 text-[11px] font-semibold text-neutral-950 hover:bg-neutral-200 dark:border-[#262626] dark:text-white dark:hover:bg-[#1f1f1f]"
              >
                Clear search
              </button>
            </div>
          ) : (
            <ul className="mt-2 space-y-1">
              {filteredSessions.map((sess) => {
                const isActive = sess.id === activeSession?.id;
                return (
                  <li
                    key={sess.id}
                    className={`group flex items-center gap-1 rounded-lg pr-1 ${
                      isActive
                        ? "bg-neutral-100 dark:bg-[#171717]"
                        : "hover:bg-neutral-100/70 dark:hover:bg-[#121212]"
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => handleSelectSession(sess.id)}
                      aria-current={isActive ? "true" : undefined}
                      className={`min-w-0 flex-1 truncate px-2.5 py-2 text-left text-xs ${
                        isActive
                          ? "font-semibold text-neutral-950 dark:text-white"
                          : "text-neutral-600 dark:text-neutral-400"
                      }`}
                    >
                      <span className="block truncate">{sess.title}</span>
                      <span className="block font-mono-tabular text-[10px] text-neutral-500">
                        {sess.messages.length} msgs · {sess.updatedAt}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteSession(sess.id)}
                      aria-label={`Delete conversation ${sess.title}`}
                      className="shrink-0 rounded p-1.5 text-neutral-600 transition-colors hover:bg-neutral-200 hover:text-neutral-950 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-950 dark:text-neutral-400 dark:hover:bg-neutral-800 dark:hover:text-white dark:focus-visible:outline-white"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>

      <div className="mt-3 flex items-center gap-2 rounded-lg border border-neutral-200 bg-neutral-50 px-2.5 py-2 dark:border-[#262626] dark:bg-[#121212]">
        <span className="flex h-6 w-6 items-center justify-center rounded-full bg-purple-600 text-[10px] font-bold text-white">
          {user.initials}
        </span>
        <span className="truncate text-xs font-medium text-neutral-950 dark:text-white">
          @{user.handle}
        </span>
      </div>
    </div>
  );

  return (
    <div className="flex h-full min-h-0 min-w-0 overflow-hidden bg-white dark:bg-black">
      {desktopHistoryOpen && (
        <aside
          aria-label="Niex AI conversations"
          className="hidden shrink-0 border-r border-neutral-200 bg-white p-3 dark:border-[#262626] dark:bg-black lg:flex lg:w-64 lg:flex-col"
        >
          {renderHistoryContent(false)}
        </aside>
      )}

      <section
        aria-label="Niex AI chat canvas"
        className="relative flex min-h-0 min-w-0 flex-1 flex-col bg-white dark:bg-black"
      >
        <div
          aria-live="polite"
          aria-atomic="true"
          aria-label="Niex AI response status"
          className="sr-only"
        >
          {liveAnnouncement}
        </div>
        <div className="flex items-center justify-between gap-2 border-b border-neutral-200 px-3 py-3 dark:border-[#262626] sm:px-5">
          <div className="flex min-w-0 items-center gap-2">
            {!desktopHistoryOpen && (
              <button
                type="button"
                onClick={() => setDesktopHistoryOpen(true)}
                aria-label="Expand conversation history"
                aria-expanded={desktopHistoryOpen}
                className="hidden rounded-lg border border-neutral-200 p-1.5 text-neutral-600 hover:bg-neutral-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-950 dark:border-[#262626] dark:text-neutral-300 dark:hover:bg-[#121212] dark:focus-visible:outline-white lg:inline-flex"
              >
                <PanelLeftOpen className="h-4 w-4" aria-hidden="true" />
              </button>
            )}
            <button
              type="button"
              onClick={() => setMobileHistoryOpen(true)}
              aria-label="Open conversation history"
              aria-expanded={mobileHistoryOpen}
              className="inline-flex items-center gap-1.5 rounded-lg border border-neutral-200 px-2.5 py-1.5 text-xs font-medium text-neutral-700 hover:bg-neutral-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-950 dark:border-[#262626] dark:text-neutral-200 dark:hover:bg-[#121212] dark:focus-visible:outline-white lg:hidden"
            >
              <History className="h-3.5 w-3.5" aria-hidden="true" />
              <span>History</span>
            </button>
            <span className="truncate rounded-full border border-neutral-200 bg-neutral-50 px-3 py-1 text-xs font-semibold text-neutral-950 dark:border-[#262626] dark:bg-[#121212] dark:text-white">
              Niex AI 1.5
            </span>
            <span className="hidden font-mono-tabular text-[11px] text-neutral-500 sm:inline">
              {NIEX_AI_MODEL_CONFIG.model}
            </span>
          </div>

          <div className="flex items-center gap-2">
            {onOpenMotionLab && (
              <button
                type="button"
                onClick={onOpenMotionLab}
                aria-label="Open Motion Lab"
                className="inline-flex items-center gap-1 rounded-lg border border-neutral-200 px-2.5 py-1 text-xs font-medium text-neutral-600 transition-colors hover:bg-neutral-100 hover:text-neutral-950 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-950 dark:border-[#262626] dark:text-neutral-300 dark:hover:bg-[#121212] dark:hover:text-white dark:focus-visible:outline-white"
              >
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                <span className="hidden sm:inline">Motion Lab</span>
              </button>
            )}
            {onOpen3DLab && (
              <button
                type="button"
                onClick={onOpen3DLab}
                aria-label="Open 3D Lab"
                className="inline-flex items-center gap-1 rounded-lg border border-neutral-200 px-2.5 py-1 text-xs font-medium text-neutral-600 transition-colors hover:bg-neutral-100 hover:text-neutral-950 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-950 dark:border-[#262626] dark:text-neutral-300 dark:hover:bg-[#121212] dark:hover:text-white dark:focus-visible:outline-white"
              >
                <Box className="h-3.5 w-3.5" aria-hidden="true" />
                <span className="hidden sm:inline">3D Lab</span>
              </button>
            )}
            {onOpenShaderHero && (
              <button
                type="button"
                onClick={onOpenShaderHero}
                aria-label="Open Shader Hero"
                className="inline-flex items-center gap-1 rounded-lg border border-neutral-200 px-2.5 py-1 text-xs font-medium text-neutral-600 transition-colors hover:bg-neutral-100 hover:text-neutral-950 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-950 dark:border-[#262626] dark:text-neutral-300 dark:hover:bg-[#121212] dark:hover:text-white dark:focus-visible:outline-white"
              >
                <span className="hidden sm:inline">Shader Hero</span>
                <span className="sm:hidden">Hero</span>
              </button>
            )}
            <button
              type="button"
              onClick={handleNewChat}
              aria-label="Start new Niex AI chat"
              className="inline-flex items-center gap-1 rounded-lg border border-neutral-200 px-2.5 py-1 text-xs font-medium text-neutral-700 hover:bg-neutral-100 dark:border-[#262626] dark:text-neutral-300 dark:hover:bg-[#121212] lg:hidden"
            >
              <SquarePen className="h-3.5 w-3.5" aria-hidden="true" />
              <span>New</span>
            </button>
            {!rightPanelOpen && (
              <button
                type="button"
                onClick={() => setRightPanelOpen(true)}
                className="hidden text-xs font-medium text-neutral-500 hover:text-neutral-950 dark:hover:text-white xl:inline-flex"
              >
                Show context
              </button>
            )}
          </div>
        </div>

        {undoDelete && (
          <div
            role="status"
            className="mx-3 mt-3 flex items-center justify-between gap-2 rounded-xl border border-neutral-200 bg-neutral-50 px-3.5 py-2 text-xs dark:border-[#262626] dark:bg-[#121212] sm:mx-5"
          >
            <span className="truncate text-neutral-700 dark:text-neutral-300">
              Deleted &ldquo;{undoDelete.session.title}&rdquo;.
            </span>
            <div className="flex shrink-0 items-center gap-2">
              <button
                type="button"
                onClick={handleUndoDelete}
                className="font-semibold text-neutral-950 underline dark:text-white"
              >
                Undo
              </button>
              <button
                type="button"
                onClick={() => setUndoDelete(null)}
                aria-label="Dismiss deleted thread notice"
                className="rounded p-0.5 text-neutral-500 hover:bg-neutral-200 dark:hover:bg-neutral-800"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>
        )}

        {memoryBannerVisible && (
          <div className="mx-3 mt-3 flex items-center justify-between gap-2 rounded-xl border border-neutral-200 bg-neutral-50 px-3 py-2.5 text-xs dark:border-[#262626] dark:bg-[#121212] sm:mx-5 sm:px-4">
            <p className="min-w-0 text-neutral-600 dark:text-neutral-300">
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
              className="shrink-0 rounded p-1 text-neutral-500 hover:bg-neutral-200 dark:hover:bg-neutral-800"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        )}

        <div
          ref={scrollContainerRef}
          onScroll={handleScroll}
          role="region"
          aria-label="Niex AI message history"
          aria-busy={isStreaming || undefined}
          className="relative min-h-0 flex-1 overflow-y-auto px-3 py-5 sm:px-5"
        >
          {!activeSession || activeSession.messages.length === 0 ? (
            <div className="mx-auto flex h-full max-w-xl flex-col items-center justify-center text-center">
              <h1 className="font-display text-lg font-semibold text-neutral-950 dark:text-white">
                {theme === "dark" ? "Night mode" : "Day mode"}, {user.handle}. What should
                Niex AI help with?
              </h1>
              <p className="mt-1.5 text-xs text-neutral-500">
                Start from a workspace prompt or test resilient stream recovery below.
              </p>
              <div className="mt-5 flex flex-wrap justify-center gap-2">
                {NIEX_AI_PROMPT_PRESETS.map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    disabled={isStreaming}
                    onClick={() => void executePrompt(preset.prompt)}
                    className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border border-neutral-200 bg-neutral-50 px-3.5 py-1.5 text-xs font-medium text-neutral-700 transition-colors hover:border-neutral-400 disabled:opacity-50 dark:border-[#262626] dark:bg-[#121212] dark:text-neutral-300 dark:hover:border-neutral-600"
                  >
                    <Wrench className="h-3 w-3 text-neutral-500" aria-hidden="true" />
                    <span>{preset.label}</span>
                  </button>
                ))}
              </div>
              <div className="mt-3 flex flex-wrap justify-center gap-2">
                <button
                  type="button"
                  disabled={isStreaming}
                  onClick={() =>
                    void executePrompt("Stream sprint checklist", "mid-stream")
                  }
                  className="inline-flex items-center gap-1.5 rounded-lg border border-neutral-200 px-2.5 py-1 text-[11px] font-medium text-neutral-600 hover:border-neutral-400 hover:text-neutral-950 disabled:opacity-50 dark:border-[#262626] dark:text-neutral-400 dark:hover:border-neutral-600 dark:hover:text-white"
                >
                  <AlertCircle className="h-3 w-3" aria-hidden="true" />
                  <span>Test Mid-Stream Drop</span>
                </button>
                <button
                  type="button"
                  disabled={isStreaming}
                  onClick={() =>
                    void executePrompt("Check workspace status", "rate-limit")
                  }
                  className="inline-flex items-center gap-1.5 rounded-lg border border-neutral-200 px-2.5 py-1 text-[11px] font-medium text-neutral-600 hover:border-neutral-400 hover:text-neutral-950 disabled:opacity-50 dark:border-[#262626] dark:text-neutral-400 dark:hover:border-neutral-600 dark:hover:text-white"
                >
                  <AlertCircle className="h-3 w-3" aria-hidden="true" />
                  <span>Test 429 Limit</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="mx-auto max-w-2xl space-y-4">
              {activeSession.messages.map((msg) => {
                const isThisBubbleStreaming = msg.id === streamingMessageId;
                const hasToolParts = Boolean(msg.toolParts && msg.toolParts.length > 0);
                const isThinkingState =
                  isThisBubbleStreaming && msg.content.length === 0 && !hasToolParts;
                const hasError = Boolean(msg.error);

                return (
                  <div
                    key={msg.id}
                    className={`flex flex-col ${
                      msg.role === "user" ? "items-end" : "items-start"
                    }`}
                  >
                    {msg.role === "user" ? (
                      <div className="max-w-[92%] rounded-2xl bg-neutral-950 px-4 py-3 text-sm whitespace-pre-wrap text-white dark:bg-white dark:text-black sm:max-w-[85%]">
                        {msg.content}
                      </div>
                    ) : (
                      <div className="w-full max-w-full space-y-2.5 sm:max-w-[92%]">
                        {msg.toolParts?.map((part) => (
                          <ToolCallCard
                            key={part.toolCallId}
                            part={part}
                            onRetryTool={(p) =>
                              void handleRetryTool(activeSession.id, msg.id, p)
                            }
                            onConfirmTask={(toolCallId, input) =>
                              handleConfirmTask(activeSession.id, msg.id, toolCallId, input)
                            }
                            onCancelTask={(toolCallId) => {
                              const target = msg.toolParts?.find(
                                (p) => p.toolCallId === toolCallId
                              );
                              if (target) handleCancelTask(activeSession.id, msg.id, target);
                            }}
                            onOpenWorkspace={onOpenWorkspace}
                          />
                        ))}

                        {(isThinkingState || msg.content.length > 0) && (
                          <div className="min-h-[88px] rounded-2xl border border-neutral-200 bg-neutral-50 px-4 py-3 text-sm text-neutral-950 dark:border-[#262626] dark:bg-[#121212] dark:text-neutral-100">
                            {isThinkingState ? (
                              <div
                                role="status"
                                aria-live="polite"
                                className="space-y-2.5"
                              >
                                <div className="inline-flex items-center gap-2 text-xs text-neutral-500 dark:text-neutral-400">
                                  <span
                                    aria-hidden="true"
                                    className="h-2 w-2 animate-pulse rounded-full bg-neutral-950 dark:bg-white"
                                  />
                                  <span>Niex AI is thinking...</span>
                                </div>
                                <div aria-hidden="true" className="space-y-2">
                                  <div className="h-2.5 w-11/12 animate-pulse rounded bg-neutral-200 dark:bg-neutral-800" />
                                  <div className="h-2.5 w-3/4 animate-pulse rounded bg-neutral-200 dark:bg-neutral-800" />
                                </div>
                              </div>
                            ) : (
                              <StreamingMarkdown
                                content={msg.content}
                                isStreaming={isThisBubbleStreaming}
                              />
                            )}
                          </div>
                        )}

                        {msg.error && (
                          <div
                            role="alert"
                            className="rounded-xl border border-red-300 bg-red-50 px-3.5 py-2.5 text-xs dark:border-red-900/70 dark:bg-red-950/30"
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div className="flex min-w-0 items-start gap-2">
                                <AlertCircle
                                  className="mt-0.5 h-4 w-4 shrink-0 text-red-600 dark:text-red-400"
                                  aria-hidden="true"
                                />
                                <div className="min-w-0">
                                  <p className="font-semibold text-red-900 dark:text-red-200">
                                    {msg.error.statusCode === 429
                                      ? "Rate Limit Reached (429)"
                                      : "Stream Interrupted"}
                                  </p>
                                  <p className="mt-0.5 text-red-800 dark:text-red-300">
                                    {msg.error.message}
                                  </p>
                                </div>
                              </div>
                              <button
                                type="button"
                                disabled={isStreaming || retryingMessageId === msg.id}
                                onClick={() =>
                                  void handleRetryFailedMessage(
                                    activeSession.id,
                                    msg.id,
                                    msg.error?.retryPrompt ?? ""
                                  )
                                }
                                aria-label="Retry this message"
                                className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-neutral-950 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-neutral-800 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-white dark:text-black dark:hover:bg-neutral-200"
                              >
                                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                                <span>
                                  {retryingMessageId === msg.id
                                    ? "Retrying..."
                                    : "Retry this message"}
                                </span>
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                    <span className="mt-1 text-[11px] text-neutral-500">
                      {msg.role === "assistant" && msg.model ? `${msg.model} · ` : ""}
                      {hasError ? "Interrupted · " : ""}
                      {msg.timestamp}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {!isPinnedToBottom && (
          <div className="pointer-events-none absolute right-0 bottom-28 left-0 flex justify-center">
            <button
              type="button"
              onClick={handleJumpToLatest}
              aria-label="Jump to latest"
              className="pointer-events-auto inline-flex items-center gap-1.5 rounded-full border border-neutral-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-neutral-950 shadow-sm hover:bg-neutral-100 dark:border-[#262626] dark:bg-[#121212] dark:text-white dark:hover:bg-[#191919]"
            >
              <span>Jump to latest</span>
              <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        )}

        <div className="shrink-0 px-3 pt-2 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:px-5 sm:pb-4">
          {activeSession && activeSession.messages.length > 0 && (
            <div className="mx-auto mb-2 flex max-w-2xl flex-wrap items-center gap-1.5">
              {NIEX_AI_PROMPT_PRESETS.slice(0, 3).map((preset) => (
                <button
                  key={`quick-${preset.id}`}
                  type="button"
                  disabled={isStreaming}
                  onClick={() => void executePrompt(preset.prompt)}
                  className="inline-flex items-center gap-1 whitespace-nowrap rounded-lg border border-neutral-200 bg-neutral-50 px-2.5 py-1 text-[11px] font-medium text-neutral-700 transition-colors hover:border-neutral-400 disabled:opacity-50 dark:border-[#262626] dark:bg-[#121212] dark:text-neutral-300 dark:hover:border-neutral-600"
                >
                  <Wrench className="h-3 w-3 text-neutral-500" aria-hidden="true" />
                  <span>{preset.label}</span>
                </button>
              ))}
              <button
                type="button"
                disabled={isStreaming}
                onClick={() =>
                  void executePrompt("Stream sprint checklist", "mid-stream")
                }
                className="inline-flex items-center gap-1 whitespace-nowrap rounded-lg border border-neutral-200 bg-neutral-50 px-2.5 py-1 text-[11px] font-medium text-neutral-600 transition-colors hover:border-neutral-400 disabled:opacity-50 dark:border-[#262626] dark:bg-[#121212] dark:text-neutral-400 dark:hover:border-neutral-600"
              >
                <AlertCircle className="h-3 w-3" aria-hidden="true" />
                <span>Test Mid-Stream Drop</span>
              </button>
              <button
                type="button"
                disabled={isStreaming}
                onClick={() =>
                  void executePrompt("Check workspace status", "rate-limit")
                }
                className="inline-flex items-center gap-1 whitespace-nowrap rounded-lg border border-neutral-200 bg-neutral-50 px-2.5 py-1 text-[11px] font-medium text-neutral-600 transition-colors hover:border-neutral-400 disabled:opacity-50 dark:border-[#262626] dark:bg-[#121212] dark:text-neutral-400 dark:hover:border-neutral-600"
              >
                <AlertCircle className="h-3 w-3" aria-hidden="true" />
                <span>Test 429 Limit</span>
              </button>
            </div>
          )}

          <form
            onSubmit={handleSubmit}
            className="mx-auto flex max-w-2xl items-center gap-2 rounded-full border border-neutral-200 bg-neutral-50 px-2.5 py-1.5 dark:border-[#262626] dark:bg-[#121212] sm:px-3"
          >
            <button
              type="button"
              onClick={handleNewChat}
              aria-label="New Niex AI prompt"
              className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-neutral-600 hover:bg-neutral-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-950 dark:text-neutral-400 dark:hover:bg-neutral-800 dark:focus-visible:outline-white"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
            </button>
            <input
              type="text"
              value={promptInput}
              onChange={(event) => setPromptInput(event.target.value)}
              placeholder="Message Niex AI..."
              aria-label="Message Niex AI"
              className="min-w-0 flex-1 bg-transparent text-sm text-neutral-950 placeholder:text-neutral-600 focus:outline-none dark:text-white dark:placeholder:text-neutral-400"
            />
            {isStreaming ? (
              <button
                type="button"
                onClick={handleStopStreaming}
                aria-label="Stop AI response"
                className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full bg-neutral-950 px-3 text-xs font-semibold text-white transition-colors hover:bg-neutral-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-950 dark:bg-white dark:text-black dark:hover:bg-neutral-200 dark:focus-visible:outline-white"
              >
                <Square className="h-3 w-3 fill-current" aria-hidden="true" />
                <span>Stop</span>
              </button>
            ) : (
              <StatefulActionButton
                type="submit"
                variant="compact"
                state={sendButtonState}
                idleLabel="Send"
                loadingLabel="Sending..."
                successLabel="Sent"
                errorLabel="Failed"
                ariaLabel="Send message to Niex AI"
                idleIcon={<ArrowUp className="h-4 w-4" aria-hidden="true" />}
                className="shrink-0"
              />
            )}
          </form>
          <p className="mt-2 text-center text-[11px] text-neutral-500">
            Niex AI can make mistakes. Niex AI cannot read your chat and dock messages.
          </p>
        </div>
      </section>

      {rightPanelOpen && (
        <aside
          aria-label="Niex AI context panel"
          className="hidden w-[290px] shrink-0 flex-col border-l border-neutral-200 bg-white p-4 dark:border-[#262626] dark:bg-black xl:flex"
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
                  Use <strong>Run Workspace Tool</strong> to inspect tasks &amp; calendar
                  events or stage new tasks with confirmation gating.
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

      {mobileHistoryOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Conversation history"
          onClick={(event) => {
            if (event.target === event.currentTarget) {
              setMobileHistoryOpen(false);
            }
          }}
          className="fixed inset-0 z-50 flex bg-black/75 lg:hidden"
        >
          <div className="flex h-full w-72 max-w-[85vw] flex-col border-r border-neutral-200 bg-white p-3 dark:border-[#262626] dark:bg-black">
            {renderHistoryContent(true)}
          </div>
        </div>
      )}
    </div>
  );
};
