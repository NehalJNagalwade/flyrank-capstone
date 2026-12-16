import { useEffect, useState } from "react";
import {
  CURRENT_USER,
  INITIAL_AI_REMINDERS,
  INITIAL_AI_SESSIONS,
  INITIAL_AUDIT_LOGS,
  INITIAL_CHAT_THREADS,
  INITIAL_DOCKS,
  INITIAL_DRIVE_FILES,
  INITIAL_EVENTS,
  INITIAL_MANAGED_ACCOUNTS,
  INITIAL_MEETINGS,
  INITIAL_MODERATION_REPORTS,
  INITIAL_MOMENTS,
  INITIAL_NOTES,
  INITIAL_NOTIFICATIONS,
  INITIAL_STORIES,
  INITIAL_TASKS,
  SUGGESTED_USERS,
} from "../data/mockData";
import { useAuth } from "../context/AuthContext";
import type {
  AuditLogEntry,
  CalendarEvent,
  ChatThread,
  DirectoryPerson,
  Dock,
  DriveFile,
  ManagedAccount,
  MeetingItem,
  ModerationReport,
  MomentPost,
  NiexAIChatSession,
  NiexAIReminder,
  NotificationItem,
  ProxyIdentity,
  RoutePath,
  StoryItem,
  SuggestedUser,
  ThemeMode,
  UserRole,
  WorkspaceNote,
  WorkspaceTask,
} from "../types/niexcord";

const VALID_ROUTES: RoutePath[] = [
  "/login",
  "/chats",
  "/docks",
  "/moments",
  "/workspace",
  "/meetings",
  "/niex-ai",
  "/motion-lab",
  "/3d-lab",
  "/hero",
  "/drive",
  "/premium",
  "/settings",
  "/notifications",
  "/admin",
  "/health",
];

const STATE_STORAGE_KEY = "niexcord_app_state_v1";

interface PersistedAppState {
  theme?: ThemeMode;
  threads?: ChatThread[];
  docks?: Dock[];
  moments?: MomentPost[];
  tasks?: WorkspaceTask[];
  notes?: WorkspaceNote[];
  events?: CalendarEvent[];
  aiSessions?: NiexAIChatSession[];
  notifications?: NotificationItem[];
  reports?: ModerationReport[];
}

function loadPersistedAppState(): PersistedAppState {
  if (typeof window === "undefined") return {};
  try {
    const raw = window.localStorage.getItem(STATE_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as PersistedAppState;
    return typeof parsed === "object" && parsed !== null ? parsed : {};
  } catch {
    return {};
  }
}

function getInitialRoute(): RoutePath {
  const path = window.location.pathname as RoutePath;
  return VALID_ROUTES.includes(path) ? path : "/chats";
}

export function useNiexcordState() {
  const { user, isAuthenticated } = useAuth();
  const activeUser = user ?? CURRENT_USER;
  const [initialSaved] = useState<PersistedAppState>(() => loadPersistedAppState());

  const [route, setRoute] = useState<RoutePath>(getInitialRoute);
  const [theme, setTheme] = useState<ThemeMode>(initialSaved.theme ?? "dark");
  const [threads, setThreads] = useState<ChatThread[]>(
    initialSaved.threads ?? INITIAL_CHAT_THREADS
  );
  const [docks, setDocks] = useState<Dock[]>(initialSaved.docks ?? INITIAL_DOCKS);
  const [moments, setMoments] = useState<MomentPost[]>(
    initialSaved.moments ?? INITIAL_MOMENTS
  );
  const [stories, setStories] = useState<StoryItem[]>(INITIAL_STORIES);
  const [suggestedUsers, setSuggestedUsers] = useState<SuggestedUser[]>(SUGGESTED_USERS);
  const [tasks, setTasks] = useState<WorkspaceTask[]>(
    initialSaved.tasks ?? INITIAL_TASKS
  );
  const [notes, setNotes] = useState<WorkspaceNote[]>(
    initialSaved.notes ?? INITIAL_NOTES
  );
  const [events, setEvents] = useState<CalendarEvent[]>(
    initialSaved.events ?? INITIAL_EVENTS
  );
  const [meetings, setMeetings] = useState<MeetingItem[]>(INITIAL_MEETINGS);
  const [aiSessions, setAiSessions] = useState<NiexAIChatSession[]>(
    initialSaved.aiSessions ?? INITIAL_AI_SESSIONS
  );
  const [aiReminders, setAiReminders] = useState<NiexAIReminder[]>(INITIAL_AI_REMINDERS);
  const [driveFiles, setDriveFiles] = useState<DriveFile[]>(INITIAL_DRIVE_FILES);
  const [notifications, setNotifications] = useState<NotificationItem[]>(
    initialSaved.notifications ?? INITIAL_NOTIFICATIONS
  );
  const [reports, setReports] = useState<ModerationReport[]>(
    initialSaved.reports ?? INITIAL_MODERATION_REPORTS
  );
  const [accounts, setAccounts] = useState<ManagedAccount[]>(INITIAL_MANAGED_ACCOUNTS);
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>(INITIAL_AUDIT_LOGS);
  const [activeStationId, setActiveStationId] = useState<string | null>(null);
  const [isRadioPlaying, setIsRadioPlaying] = useState(false);

  useEffect(() => {
    try {
      const payload: PersistedAppState = {
        theme,
        threads,
        docks,
        moments,
        tasks,
        notes,
        events,
        aiSessions,
        notifications,
        reports,
      };
      window.localStorage.setItem(STATE_STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore storage quota errors
    }
  }, [theme, threads, docks, moments, tasks, notes, events, aiSessions, notifications, reports]);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === "dark") root.classList.add("dark");
    else root.classList.remove("dark");
  }, [theme]);

  useEffect(() => {
    const onPopState = () => setRoute(getInitialRoute());
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);

  const recordAudit = (
    action: string,
    target: string,
    outcome: AuditLogEntry["outcome"],
    actorOverride?: string
  ) => {
    setAuditLogs((prev) => [
      {
        id: `audit-${Date.now()}`,
        actor: actorOverride ?? `@${activeUser.handle}`,
        action,
        target,
        outcome,
        timestamp: "Just now",
      },
      ...prev,
    ]);
  };

  const navigate = (nextRoute: RoutePath) => {
    if (nextRoute === "/admin" && isAuthenticated && activeUser.role !== "admin") {
      recordAudit("Blocked non-admin access attempt", "/admin", "denied");
    }
    setRoute(nextRoute);
    if (window.location.pathname !== nextRoute) {
      window.history.pushState({}, "", nextRoute);
    }
  };

  const toggleTheme = () => setTheme((prev) => (prev === "dark" ? "light" : "dark"));

  const startThread = (person: DirectoryPerson): string => {
    const existing = threads.find((t) => t.participantHandle === person.handle);
    if (existing) return existing.id;
    const newThread: ChatThread = {
      id: `thread-${person.id}`,
      participantName: person.displayName,
      participantHandle: person.handle,
      initials: person.initials,
      online: person.status === "online",
      lastMessage: "Say hello on Niexcord",
      lastTimestamp: "Now",
      unreadCount: 0,
      messages: [
        {
          id: `welcome-${person.id}`,
          senderId: person.id,
          senderName: person.displayName,
          content: `Hey @${activeUser.handle}, connected on Niexcord.`,
          timestamp: "Now",
          isOwn: false,
          status: "read",
          reactions: [],
        },
      ],
    };
    setThreads((prev) => [newThread, ...prev]);
    return newThread.id;
  };

  const sendMessage = (threadId: string, content: string) => {
    setThreads((prev) =>
      prev.map((t) =>
        t.id === threadId
          ? {
              ...t,
              lastMessage: content,
              lastTimestamp: "Now",
              unreadCount: 0,
              messages: [
                ...t.messages,
                {
                  id: `m-${Date.now()}`,
                  senderId: activeUser.id,
                  senderName: activeUser.displayName,
                  content,
                  timestamp: "Now",
                  isOwn: true,
                  status: "read",
                  reactions: [],
                },
              ],
            }
          : t
      )
    );
  };

  const toggleMessageReaction = (threadId: string, messageId: string, emoji: string) => {
    setThreads((prev) =>
      prev.map((thread) =>
        thread.id !== threadId
          ? thread
          : {
              ...thread,
              messages: thread.messages.map((msg) => {
                if (msg.id !== messageId) return msg;
                const existing = msg.reactions.find((r) => r.emoji === emoji);
                if (!existing) {
                  return {
                    ...msg,
                    reactions: [...msg.reactions, { emoji, count: 1, reactedByMe: true }],
                  };
                }
                const nextReactions = msg.reactions
                  .map((r) =>
                    r.emoji === emoji
                      ? {
                          ...r,
                          reactedByMe: !r.reactedByMe,
                          count: r.reactedByMe ? r.count - 1 : r.count + 1,
                        }
                      : r
                  )
                  .filter((r) => r.count > 0);
                return { ...msg, reactions: nextReactions };
              }),
            }
      )
    );
  };

  const markThreadRead = (threadId: string) => {
    setThreads((prev) =>
      prev.map((t) => (t.id === threadId ? { ...t, unreadCount: 0 } : t))
    );
  };

  const toggleJoinDock = (dockId: string) => {
    setDocks((prev) =>
      prev.map((d) =>
        d.id === dockId
          ? {
              ...d,
              joined: !d.joined,
              memberCount: d.joined ? d.memberCount - 1 : d.memberCount + 1,
            }
          : d
      )
    );
  };

  const createDock = (name: string, description: string, category: Dock["category"]) => {
    const newDock: Dock = {
      id: `dock-${Date.now()}`,
      name,
      description,
      memberCount: 1,
      category,
      scope: "Personal",
      joined: true,
      inviteCode: `${name.slice(0, 3).toUpperCase()}-26`,
      accentTone: "neutral",
      channels: [
        {
          id: `ch-${Date.now()}`,
          name: "general-proxy",
          description: "Proxy-enabled community channel.",
          isProxyEnabled: true,
          memberCount: 1,
        },
      ],
      posts: [],
    };
    setDocks((prev) => [newDock, ...prev]);
  };

  const joinDockByCode = (code: string): boolean => {
    const match = docks.find((d) => d.inviteCode.toLowerCase() === code.toLowerCase());
    if (!match) return false;
    if (!match.joined) toggleJoinDock(match.id);
    return true;
  };

  const createDockPost = (
    dockId: string,
    channelId: string,
    title: string,
    content: string,
    identity: ProxyIdentity | null
  ) => {
    setDocks((prev) =>
      prev.map((d) =>
        d.id === dockId
          ? {
              ...d,
              posts: [
                {
                  id: `dp-${Date.now()}`,
                  channelId,
                  title,
                  content,
                  authorAlias: identity ? identity.alias : activeUser.displayName,
                  authorTag: identity ? identity.tag : `@${activeUser.handle}`,
                  isProxy: Boolean(identity),
                  timestamp: "Just now",
                  likes: 0,
                  replies: [],
                },
                ...d.posts,
              ],
            }
          : d
      )
    );
  };

  const toggleDockPostLike = (dockId: string, postId: string) => {
    setDocks((prev) =>
      prev.map((d) =>
        d.id === dockId
          ? {
              ...d,
              posts: d.posts.map((p) =>
                p.id === postId
                  ? { ...p, likedByMe: !p.likedByMe, likes: p.likedByMe ? p.likes - 1 : p.likes + 1 }
                  : p
              ),
            }
          : d
      )
    );
  };

  const addDockReply = (
    dockId: string,
    postId: string,
    content: string,
    identity: ProxyIdentity | null
  ) => {
    setDocks((prev) =>
      prev.map((d) =>
        d.id === dockId
          ? {
              ...d,
              posts: d.posts.map((p) =>
                p.id === postId
                  ? {
                      ...p,
                      replies: [
                        ...p.replies,
                        {
                          id: `rep-${Date.now()}`,
                          authorAlias: identity ? identity.alias : activeUser.displayName,
                          authorHandle: identity ? identity.tag : `@${activeUser.handle}`,
                          isProxy: Boolean(identity),
                          content,
                          timestamp: "Just now",
                          likes: 0,
                        },
                      ],
                    }
                  : p
              ),
            }
          : d
      )
    );
  };

  const reportContent = (payload: {
    sourceType: "Moment" | "DockPost";
    targetId: string;
    dockId?: string;
    excerpt: string;
    authorTag: string;
    reason: string;
  }) => {
    const newReport: ModerationReport = {
      id: `rep-queue-${Date.now()}`,
      sourceType: payload.sourceType,
      targetId: payload.targetId,
      dockId: payload.dockId,
      excerpt: payload.excerpt,
      authorTag: payload.authorTag,
      reason: payload.reason,
      reportedBy: `@${activeUser.handle}`,
      timestamp: "Just now",
      status: "pending",
    };
    setReports((prev) => [newReport, ...prev]);
    recordAudit(`Reported ${payload.sourceType} (${payload.targetId})`, "/admin", "flagged");
  };

  const moderateReport = (reportId: string, decision: "approved" | "removed") => {
    const targetReport = reports.find((r) => r.id === reportId);
    setReports((prev) =>
      prev.map((r) => (r.id === reportId ? { ...r, status: decision } : r))
    );
    if (decision === "removed" && targetReport) {
      if (targetReport.sourceType === "Moment") {
        setMoments((prev) => prev.filter((m) => m.id !== targetReport.targetId));
      } else if (targetReport.dockId) {
        setDocks((prev) =>
          prev.map((d) =>
            d.id === targetReport.dockId
              ? { ...d, posts: d.posts.filter((p) => p.id !== targetReport.targetId) }
              : d
          )
        );
      }
    }
    recordAudit(`Moderation ${decision} on ${reportId}`, "/admin", "allowed");
  };

  const toggleAccountRole = (accountId: string, nextRole: UserRole) => {
    setAccounts((prev) =>
      prev.map((a) => (a.id === accountId ? { ...a, role: nextRole } : a))
    );
    recordAudit(`Changed role to ${nextRole}`, accountId, "allowed");
  };

  const toggleAccountStatus = (accountId: string) => {
    setAccounts((prev) =>
      prev.map((a) =>
        a.id === accountId
          ? { ...a, status: a.status === "active" ? "suspended" : "active" }
          : a
      )
    );
    recordAudit("Toggled account status", accountId, "allowed");
  };

  const createMoment = (content: string, topic: string) => {
    const newPost: MomentPost = {
      id: `moment-${Date.now()}`,
      authorName: activeUser.displayName,
      authorHandle: `@${activeUser.handle}`,
      authorInitials: activeUser.initials,
      timestamp: "Just now",
      topic,
      content,
      repliesCount: 0,
      repostsCount: 0,
      likesCount: 0,
      replies: [],
    };
    setMoments((prev) => [newPost, ...prev]);
  };

  return {
    route,
    navigate,
    theme,
    toggleTheme,
    activeUser,
    threads,
    startThread,
    sendMessage,
    toggleMessageReaction,
    markThreadRead,
    docks,
    toggleJoinDock,
    createDock,
    joinDockByCode,
    createDockPost,
    toggleDockPostLike,
    addDockReply,
    moments,
    createMoment,
    toggleMomentLike: (id: string) =>
      setMoments((prev) =>
        prev.map((m) =>
          m.id === id
            ? { ...m, liked: !m.liked, likesCount: m.liked ? m.likesCount - 1 : m.likesCount + 1 }
            : m
        )
      ),
    toggleMomentRepost: (id: string) =>
      setMoments((prev) =>
        prev.map((m) =>
          m.id === id
            ? {
                ...m,
                reposted: !m.reposted,
                repostsCount: m.reposted ? m.repostsCount - 1 : m.repostsCount + 1,
              }
            : m
        )
      ),
    toggleMomentBookmark: (id: string) =>
      setMoments((prev) => prev.map((m) => (m.id === id ? { ...m, bookmarked: !m.bookmarked } : m))),
    addMomentReply: (id: string, content: string) =>
      setMoments((prev) =>
        prev.map((m) =>
          m.id === id
            ? {
                ...m,
                repliesCount: m.repliesCount + 1,
                replies: [
                  ...m.replies,
                  {
                    id: `mr-${Date.now()}`,
                    authorAlias: activeUser.displayName,
                    authorHandle: `@${activeUser.handle}`,
                    isProxy: false,
                    content,
                    timestamp: "Just now",
                    likes: 0,
                  },
                ],
              }
            : m
        )
      ),
    stories,
    addStory: (text: string) =>
      setStories((prev) =>
        prev.map((s) => (s.isOwn ? { ...s, previewText: text, viewed: false } : s))
      ),
    suggestedUsers,
    toggleFollow: (id: string) =>
      setSuggestedUsers((prev) =>
        prev.map((u) => (u.id === id ? { ...u, following: !u.following } : u))
      ),
    tasks,
    addTask: (title: string, workspace: "Personal" | "Team") =>
      setTasks((prev) => [
        { id: `t-${Date.now()}`, title, dueLabel: "Today", completed: false, workspace },
        ...prev,
      ]),
    toggleTask: (id: string) =>
      setTasks((prev) => prev.map((t) => (t.id === id ? { ...t, completed: !t.completed } : t))),
    deleteTask: (id: string) => setTasks((prev) => prev.filter((t) => t.id !== id)),
    notes,
    addNote: (title: string, body: string) =>
      setNotes((prev) => [{ id: `n-${Date.now()}`, title, body, updatedAt: "Just now" }, ...prev]),
    events,
    addEvent: (title: string, date: string, time: string, category: CalendarEvent["category"]) =>
      setEvents((prev) => [...prev, { id: `e-${Date.now()}`, title, date, time, category }]),
    meetings,
    createMeeting: (title: string) => {
      const created: MeetingItem = {
        id: `meet-${Date.now()}`,
        title,
        code: `niex-${Math.floor(100 + Math.random() * 899)}-live`,
        timeLabel: "Live now",
        host: `@${activeUser.handle}`,
        participantsCount: 1,
        status: "live",
      };
      setMeetings((prev) => [created, ...prev]);
      return created;
    },
    scheduleMeeting: (title: string, timeLabel: string) =>
      setMeetings((prev) => [
        ...prev,
        {
          id: `meet-${Date.now()}`,
          title,
          code: `niex-${Math.floor(100 + Math.random() * 899)}-plan`,
          timeLabel,
          host: `@${activeUser.handle}`,
          participantsCount: 1,
          status: "upcoming",
        },
      ]),
    aiSessions,
    setAiSessions,
    aiReminders,
    addAiReminder: (title: string, timeLabel: string) =>
      setAiReminders((prev) => [...prev, { id: `r-${Date.now()}`, title, timeLabel, completed: false }]),
    toggleAiReminder: (id: string) =>
      setAiReminders((prev) =>
        prev.map((r) => (r.id === id ? { ...r, completed: !r.completed } : r))
      ),
    driveFiles,
    uploadDriveFiles: (newFiles: DriveFile[]) => setDriveFiles((prev) => [...newFiles, ...prev]),
    toggleDriveStar: (id: string) =>
      setDriveFiles((prev) => prev.map((f) => (f.id === id ? { ...f, starred: !f.starred } : f))),
    deleteDriveFile: (id: string) => setDriveFiles((prev) => prev.filter((f) => f.id !== id)),
    notifications,
    markNotificationsRead: () =>
      setNotifications((prev) => prev.map((n) => ({ ...n, read: true }))),
    handleFriendRequestAction: (notifId: string, decision: "accepted" | "declined") =>
      setNotifications((prev) =>
        prev.map((n) =>
          n.id === notifId ? { ...n, read: true, actionState: decision } : n
        )
      ),
    reports,
    reportContent,
    moderateReport,
    accounts,
    toggleAccountRole,
    toggleAccountStatus,
    auditLogs,
    recordAudit,
    activeStationId,
    isRadioPlaying,
    selectStation: (stationId: string) => {
      setActiveStationId(stationId);
      setIsRadioPlaying(true);
    },
    toggleRadioPlay: () => setIsRadioPlaying((prev) => !prev),
  };
}
