import React, { useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  Check,
  CheckCheck,
  Copy,
  ListFilter,
  QrCode,
  Search,
  Send,
  Share2,
  UserPlus,
  X,
} from "lucide-react";
import type { ChatThread, DirectoryPerson, UserProfile } from "../types/niexcord";
import { NiexLogo } from "../components/NiexLogo";
import {
  StatefulActionButton,
  type ActionButtonState,
} from "../components/StatefulActionButton";

interface ChatsPageProps {
  user: UserProfile;
  directory: DirectoryPerson[];
  threads: ChatThread[];
  onStartThread: (person: DirectoryPerson) => string;
  onSendMessage: (threadId: string, content: string) => void;
  onToggleReaction: (threadId: string, messageId: string, emoji: string) => void;
  onMarkThreadRead: (threadId: string) => void;
}

const REACTION_CHOICES = ["👍", "❤️", "🔥"];

export const ChatsPage: React.FC<ChatsPageProps> = ({
  user,
  directory,
  threads,
  onStartThread,
  onSendMessage,
  onToggleReaction,
  onMarkThreadRead,
}) => {
  const [searchQuery, setSearchQuery] = useState("");
  const [unreadOnly, setUnreadOnly] = useState(false);
  const [activeThreadId, setActiveThreadId] = useState<string | null>(
    threads[0]?.id ?? null
  );
  const [mobileThreadOpen, setMobileThreadOpen] = useState(false);
  const [messageInput, setMessageInput] = useState("");
  const [findPeopleOpen, setFindPeopleOpen] = useState(false);
  const [peopleSearch, setPeopleSearch] = useState("");
  const [qrOpen, setQrOpen] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [sendState, setSendState] = useState<ActionButtonState>("idle");
  const sendTimersRef = useRef<number[]>([]);

  useEffect(() => {
    return () => {
      for (const id of sendTimersRef.current) {
        window.clearTimeout(id);
      }
    };
  }, []);

  const filteredThreads = threads.filter((thread) => {
    const matchesQuery =
      thread.participantName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      thread.participantHandle.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesUnread = unreadOnly ? thread.unreadCount > 0 : true;
    return matchesQuery && matchesUnread;
  });

  const activeThread = threads.find((t) => t.id === activeThreadId) ?? null;

  const filteredDirectory = directory.filter(
    (person) =>
      person.displayName.toLowerCase().includes(peopleSearch.toLowerCase()) ||
      person.handle.toLowerCase().includes(peopleSearch.toLowerCase())
  );

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(`https://${user.shareUrl}`);
    } catch {
      // Clipboard API may be blocked in non-HTTPS test environments
    }
    setCopiedLink(true);
    window.setTimeout(() => setCopiedLink(false), 2000);
  };

  const handleSelectThread = (threadId: string) => {
    setActiveThreadId(threadId);
    setMobileThreadOpen(true);
    onMarkThreadRead(threadId);
  };

  const handleSelectPerson = (person: DirectoryPerson) => {
    const threadId = onStartThread(person);
    setActiveThreadId(threadId);
    setMobileThreadOpen(true);
    setFindPeopleOpen(false);
  };

  const handleSend = (event: React.FormEvent) => {
    event.preventDefault();
    if (!activeThread || !messageInput.trim() || sendState === "loading") return;
    for (const id of sendTimersRef.current) {
      window.clearTimeout(id);
    }
    sendTimersRef.current = [];

    onSendMessage(activeThread.id, messageInput.trim());
    setMessageInput("");
    setSendState("loading");

    const successTimer = window.setTimeout(() => {
      setSendState("success");
      const resetTimer = window.setTimeout(() => {
        setSendState("idle");
      }, 1100);
      sendTimersRef.current.push(resetTimer);
    }, 180);
    sendTimersRef.current.push(successTimer);
  };

  return (
    <div className="grid h-full min-h-0 min-w-0 grid-cols-1 overflow-x-hidden lg:grid-cols-[340px_1fr]">
      <section
        aria-label="Chats list and onboarding"
        className={`${
          mobileThreadOpen ? "hidden lg:flex" : "flex"
        } min-h-0 min-w-0 flex-col border-b border-neutral-200 bg-white dark:border-[#262626] dark:bg-black lg:border-r lg:border-b-0`}
      >
        <div className="flex items-center justify-between px-4 pt-4 pb-3">
          <div className="flex items-center gap-2">
            <h1 className="font-display text-lg font-bold text-neutral-950 dark:text-white">
              Chats
            </h1>
            <NiexLogo size={20} />
          </div>
          <button
            type="button"
            onClick={() => setFindPeopleOpen(true)}
            aria-label="Start new chat"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-neutral-600 transition-colors hover:bg-neutral-100 hover:text-neutral-950 dark:text-neutral-300 dark:hover:bg-[#121212] dark:hover:text-white"
          >
            <UserPlus className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="flex min-w-0 items-center gap-2 px-4 pb-3">
          <div className="relative min-w-0 flex-1">
            <Search
              className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-neutral-500"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
              placeholder="Search"
              aria-label="Search chats"
              className="w-full min-w-0 rounded-lg border border-neutral-200 bg-neutral-100 py-1.5 pr-3 pl-8 text-sm text-neutral-950 placeholder:text-neutral-500 focus:border-neutral-950 focus:outline-none dark:border-[#262626] dark:bg-[#121212] dark:text-white dark:focus:border-white"
            />
          </div>
          <button
            type="button"
            onClick={() => setUnreadOnly((prev) => !prev)}
            aria-pressed={unreadOnly}
            aria-label="Filter unread chats"
            className={`inline-flex h-8 w-8 items-center justify-center rounded-lg border transition-colors ${
              unreadOnly
                ? "border-neutral-950 bg-neutral-950 text-white dark:border-white dark:bg-white dark:text-black"
                : "border-neutral-200 text-neutral-600 hover:bg-neutral-100 dark:border-[#262626] dark:text-neutral-400 dark:hover:bg-[#121212]"
            }`}
          >
            <ListFilter className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto px-4 pb-6">
          {filteredThreads.length > 0 ? (
            <ul aria-label="Friend conversations" className="space-y-1.5">
              {filteredThreads.map((thread) => {
                const selected = thread.id === activeThreadId;
                return (
                  <li key={thread.id}>
                    <button
                      type="button"
                      onClick={() => handleSelectThread(thread.id)}
                      className={`flex w-full items-center gap-3 rounded-xl border px-3 py-2.5 text-left transition-colors ${
                        selected
                          ? "border-neutral-950 bg-neutral-100 dark:border-white dark:bg-[#171717]"
                          : "border-neutral-200 hover:bg-neutral-100/70 dark:border-[#262626] dark:hover:bg-[#121212]"
                      }`}
                    >
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-neutral-900 text-xs font-semibold text-white dark:bg-neutral-800">
                        {thread.initials}
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="truncate text-sm font-semibold text-neutral-950 dark:text-white">
                            @{thread.participantHandle}
                          </span>
                          <span className="font-mono-tabular text-[11px] text-neutral-500">
                            {thread.lastTimestamp}
                          </span>
                        </div>
                        <div className="mt-0.5 flex items-center justify-between gap-2">
                          <p className="truncate text-xs text-neutral-500 dark:text-neutral-400">
                            {thread.lastMessage}
                          </p>
                          {thread.unreadCount > 0 && (
                            <span className="font-mono-tabular text-[11px] font-bold text-neutral-950 dark:text-white">
                              {thread.unreadCount}
                            </span>
                          )}
                        </div>
                      </div>
                    </button>
                  </li>
                );
              })}
            </ul>
          ) : (
            <div className="rounded-xl border border-neutral-200 bg-neutral-50 p-4 text-center dark:border-[#262626] dark:bg-[#121212]">
              <p className="text-xs font-semibold text-neutral-950 dark:text-white">
                {searchQuery || unreadOnly
                  ? "No matching conversations"
                  : "Your next conversation starts here"}
              </p>
              <p className="mt-1 text-[11px] text-neutral-500">
                {searchQuery || unreadOnly
                  ? "Try clearing your search or unread filter."
                  : "Search @username below to message someone."}
              </p>
              <div className="mt-3 flex justify-center gap-2">
                {(searchQuery || unreadOnly) && (
                  <button
                    type="button"
                    onClick={() => {
                      setSearchQuery("");
                      setUnreadOnly(false);
                    }}
                    className="rounded-full bg-neutral-950 px-3.5 py-1.5 text-xs font-semibold text-white dark:bg-white dark:text-black"
                  >
                    Clear filters
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setFindPeopleOpen(true)}
                  className="rounded-full border border-neutral-200 px-3.5 py-1.5 text-xs font-semibold text-neutral-950 hover:bg-neutral-100 dark:border-[#262626] dark:text-white dark:hover:bg-[#191919]"
                >
                  Find people
                </button>
              </div>
            </div>
          )}

          <div className="border-t border-neutral-200 pt-4 dark:border-[#262626]">
            <p className="mb-2.5 text-xs font-semibold text-neutral-500">
              Connect with friends
            </p>
            <div className="space-y-2">
              <button
                type="button"
                onClick={() => setFindPeopleOpen(true)}
                className="flex w-full items-start gap-3 rounded-xl border border-neutral-200 bg-neutral-50 p-3 text-left transition-colors hover:border-neutral-400 dark:border-[#262626] dark:bg-[#121212] dark:hover:border-neutral-600"
              >
                <Search className="mt-0.5 h-4 w-4 shrink-0 text-neutral-500" aria-hidden="true" />
                <div>
                  <p className="text-xs font-semibold text-neutral-950 dark:text-white">
                    Find people (@username)
                  </p>
                  <p className="text-[11px] text-neutral-500">
                    Search directory and send a friend request.
                  </p>
                </div>
              </button>

              <button
                type="button"
                onClick={handleCopyLink}
                aria-label="Copy your Niexcord profile link"
                className="flex w-full items-center justify-between gap-2 rounded-xl border border-neutral-200 bg-neutral-50 p-3 text-left transition-colors hover:border-neutral-400 dark:border-[#262626] dark:bg-[#121212] dark:hover:border-neutral-600"
              >
                <div className="flex min-w-0 items-center gap-2.5">
                  {copiedLink ? (
                    <Check className="h-4 w-4 shrink-0 text-emerald-500" aria-hidden="true" />
                  ) : (
                    <Share2 className="h-4 w-4 shrink-0 text-neutral-500" aria-hidden="true" />
                  )}
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-neutral-950 dark:text-white">
                      Share your link
                    </p>
                    <p className="truncate font-mono-tabular text-[11px] text-neutral-500">
                      {user.shareUrl}
                    </p>
                  </div>
                </div>
                <span className="inline-flex items-center gap-1 text-[11px] font-medium text-neutral-500">
                  <Copy className="h-3 w-3" aria-hidden="true" />
                  {copiedLink ? "Copied" : "Copy"}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setQrOpen(true)}
                className="flex w-full items-center gap-2.5 rounded-xl border border-neutral-200 bg-neutral-50 p-3 text-left transition-colors hover:border-neutral-400 dark:border-[#262626] dark:bg-[#121212] dark:hover:border-neutral-600"
              >
                <QrCode className="h-4 w-4 shrink-0 text-neutral-500" aria-hidden="true" />
                <div>
                  <p className="text-xs font-semibold text-neutral-950 dark:text-white">
                    Show your QR code
                  </p>
                  <p className="text-[11px] text-neutral-500">
                    Instant camera invite scan.
                  </p>
                </div>
              </button>
            </div>
          </div>
        </div>
      </section>

      <section
        aria-label="Active conversation or welcome splash"
        className={`${
          mobileThreadOpen ? "flex" : "hidden lg:flex"
        } min-h-0 min-w-0 flex-col overflow-x-hidden bg-white dark:bg-black`}
      >
        {activeThread ? (
          <>
            <div className="flex min-w-0 items-center justify-between gap-2 border-b border-neutral-200 px-3 py-3.5 dark:border-[#262626] sm:px-5">
              <div className="flex min-w-0 items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => setMobileThreadOpen(false)}
                  aria-label="Back to conversations"
                  className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-neutral-200 px-2.5 py-1.5 text-xs font-semibold text-neutral-700 hover:bg-neutral-100 dark:border-[#262626] dark:text-neutral-200 dark:hover:bg-[#121212] lg:hidden"
                >
                  <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Back</span>
                </button>
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-neutral-900 text-xs font-semibold text-white dark:bg-neutral-800">
                  {activeThread.initials}
                </span>
                <div className="min-w-0">
                  <h2 className="truncate font-display text-sm font-bold text-neutral-950 dark:text-white">
                    {activeThread.participantName}
                  </h2>
                  <p className="truncate text-xs text-neutral-500">
                    @{activeThread.participantHandle} ·{" "}
                    {activeThread.online ? "Online" : "Offline"}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setActiveThreadId(null);
                  setMobileThreadOpen(false);
                }}
                aria-label="Close conversation"
                className="hidden shrink-0 rounded-lg border border-neutral-200 px-2.5 py-1 text-xs font-medium text-neutral-600 hover:bg-neutral-100 dark:border-[#262626] dark:text-neutral-300 dark:hover:bg-[#121212] lg:inline-flex"
              >
                Splash
              </button>
            </div>

            <div className="min-w-0 flex-1 space-y-4 overflow-x-hidden overflow-y-auto p-3 sm:p-5">
              {activeThread.messages.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex min-w-0 max-w-full flex-col ${
                    msg.isOwn ? "items-end" : "items-start"
                  }`}
                >
                  <div
                    className={`max-w-[85%] rounded-xl px-4 py-2.5 text-sm break-words [overflow-wrap:anywhere] sm:max-w-md ${
                      msg.isOwn
                        ? "bg-neutral-950 text-white dark:bg-white dark:text-black"
                        : "border border-neutral-200 bg-neutral-50 text-neutral-950 dark:border-[#262626] dark:bg-[#121212] dark:text-white"
                    }`}
                  >
                    {msg.content}
                  </div>

                  <div className="mt-1.5 flex max-w-full flex-wrap items-center gap-2">
                    <span className="font-mono-tabular text-[11px] text-neutral-500">
                      {msg.timestamp}
                    </span>
                    {msg.isOwn && (
                      <span className="inline-flex items-center gap-1 text-[11px] text-neutral-500">
                        <CheckCheck className="h-3 w-3" aria-hidden="true" />
                        <span>{msg.status === "read" ? "Read" : "Delivered"}</span>
                      </span>
                    )}

                    <div className="flex flex-wrap items-center gap-1">
                      {msg.reactions.map((reaction) => (
                        <button
                          key={reaction.emoji}
                          type="button"
                          onClick={() =>
                            onToggleReaction(activeThread.id, msg.id, reaction.emoji)
                          }
                          aria-label={`Toggle reaction ${reaction.emoji}`}
                          className={`niex-btn-choreo rounded-full border px-1.5 py-0.5 text-[11px] active:scale-95 ${
                            reaction.reactedByMe
                              ? "border-neutral-950 bg-neutral-100 dark:border-white dark:bg-[#191919]"
                              : "border-neutral-200 dark:border-[#262626]"
                          }`}
                        >
                          {reaction.emoji} {reaction.count}
                        </button>
                      ))}
                      {REACTION_CHOICES.filter(
                        (e) => !msg.reactions.some((r) => r.emoji === e)
                      ).map((emoji) => (
                        <button
                          key={emoji}
                          type="button"
                          onClick={() =>
                            onToggleReaction(activeThread.id, msg.id, emoji)
                          }
                          aria-label={`React with ${emoji}`}
                          className="niex-btn-choreo rounded px-1 text-[11px] opacity-50 hover:opacity-100 active:scale-95"
                        >
                          {emoji}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <form
              onSubmit={handleSend}
              className="flex min-w-0 max-w-full shrink-0 items-center gap-2 border-t border-neutral-200 px-3 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] dark:border-[#262626] sm:px-5 sm:pb-3"
            >
              <input
                type="text"
                value={messageInput}
                onChange={(event) => setMessageInput(event.target.value)}
                placeholder={`Message @${activeThread.participantHandle}...`}
                aria-label="Direct message input"
                className="min-w-0 flex-1 rounded-full border border-neutral-200 bg-neutral-50 px-3.5 py-2 text-sm text-neutral-950 placeholder:text-neutral-500 focus:border-neutral-950 focus:outline-none dark:border-[#262626] dark:bg-[#121212] dark:text-white dark:focus:border-white"
              />
              <StatefulActionButton
                type="submit"
                variant="pill"
                state={sendState}
                idleLabel="Send"
                loadingLabel="Sending..."
                successLabel="Sent"
                errorLabel="Failed"
                ariaLabel="Send direct message"
                idleIcon={<Send className="h-3.5 w-3.5" aria-hidden="true" />}
                className="shrink-0"
              />
            </form>
          </>
        ) : (
          <div className="flex flex-1 flex-col items-center justify-between px-6 py-10 text-center">
            <div aria-hidden="true" />
            <div className="flex flex-col items-center">
              <NiexLogo size={42} />
              <h2 className="mt-4 font-display text-xl font-bold text-neutral-950 dark:text-white">
                Niexcord for Web
              </h2>
              <p className="mt-1 font-mono-tabular text-xs text-neutral-500 dark:text-neutral-400">
                Version 1.5.0
              </p>
              <p className="mt-3 text-sm text-neutral-600 dark:text-neutral-300">
                An element of connection.
              </p>
            </div>
            <p className="text-xs text-neutral-500 dark:text-neutral-500">
              Your messages stay in sync with your phone.
            </p>
          </div>
        )}
      </section>

      {findPeopleOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Find people by username"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
        >
          <div className="w-full max-w-md rounded-xl border border-neutral-200 bg-white p-5 dark:border-[#262626] dark:bg-[#121212]">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="font-display text-base font-bold text-neutral-950 dark:text-white">
                Find people
              </h2>
              <button
                type="button"
                onClick={() => setFindPeopleOpen(false)}
                aria-label="Close find people modal"
                className="rounded-lg p-1 text-neutral-500 hover:bg-neutral-100 dark:hover:bg-neutral-800"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <div className="relative mb-3">
              <Search
                className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-neutral-500"
                aria-hidden="true"
              />
              <input
                type="search"
                value={peopleSearch}
                onChange={(event) => setPeopleSearch(event.target.value)}
                placeholder="Search @username or name..."
                aria-label="Search directory by username"
                className="w-full rounded-lg border border-neutral-200 bg-neutral-50 py-2 pr-3 pl-9 text-sm text-neutral-950 focus:border-neutral-950 focus:outline-none dark:border-[#262626] dark:bg-black dark:text-white"
              />
            </div>

            <ul className="max-h-64 space-y-2 overflow-y-auto">
              {filteredDirectory.map((person) => (
                <li
                  key={person.id}
                  className="flex items-center justify-between rounded-lg border border-neutral-200 px-3 py-2.5 dark:border-[#262626] dark:bg-black"
                >
                  <div className="flex items-center gap-2.5">
                    <span className="flex h-8 w-8 items-center justify-center rounded-full bg-neutral-900 text-xs font-semibold text-white dark:bg-neutral-800">
                      {person.initials}
                    </span>
                    <div>
                      <p className="text-sm font-semibold text-neutral-950 dark:text-white">
                        {person.displayName}
                      </p>
                      <p className="text-xs text-neutral-500">
                        @{person.handle} · {person.role}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleSelectPerson(person)}
                    className="rounded-lg bg-neutral-950 px-3 py-1.5 text-xs font-semibold text-white hover:bg-neutral-800 dark:bg-white dark:text-black dark:hover:bg-neutral-200"
                  >
                    Message
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}

      {qrOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Your Niexcord QR Code"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
        >
          <div className="w-full max-w-sm rounded-xl border border-neutral-200 bg-white p-6 text-center dark:border-[#262626] dark:bg-[#121212]">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="font-display text-base font-bold text-neutral-950 dark:text-white">
                Scan to connect
              </h2>
              <button
                type="button"
                onClick={() => setQrOpen(false)}
                aria-label="Close QR code modal"
                className="rounded-lg p-1 text-neutral-500 hover:bg-neutral-100 dark:hover:bg-neutral-800"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <div className="mx-auto inline-flex rounded-xl border border-neutral-200 bg-white p-4">
              <svg
                width="160"
                height="160"
                viewBox="0 0 21 21"
                aria-label={`QR code for ${user.shareUrl}`}
              >
                <rect width="21" height="21" fill="#ffffff" />
                <path
                  fill="#000000"
                  d="M1,1 h7 v7 h-7 z M2,2 v5 h5 v-5 z M3,3 h3 v3 h-3 z M13,1 h7 v7 h-7 z M14,2 v5 h5 v-5 z M15,3 h3 v3 h-3 z M1,13 h7 v7 h-7 z M2,14 v5 h5 v-5 z M3,15 h3 v3 h-3 z M9,2 h2 v2 h-2 z M10,5 h2 v3 h-2 z M9,9 h4 v4 h-4 z M14,10 h3 v2 h-3 z M18,9 h2 v4 h-2 z M9,14 h2 v4 h-2 z M12,15 h4 v2 h-4 z M17,14 h3 v3 h-3 z M14,18 h5 v2 h-5 z"
                />
              </svg>
            </div>

            <p className="mt-4 text-sm font-semibold text-neutral-950 dark:text-white">
              @{user.handle}
            </p>
            <p className="mt-1 font-mono-tabular text-xs text-neutral-500">
              {user.shareUrl}
            </p>
          </div>
        </div>
      )}
    </div>
  );
};
