export type RoutePath =
  | "/login"
  | "/chats"
  | "/docks"
  | "/moments"
  | "/workspace"
  | "/meetings"
  | "/niex-ai"
  | "/motion-lab"
  | "/3d-lab"
  | "/hero"
  | "/drive"
  | "/premium"
  | "/settings"
  | "/notifications"
  | "/admin"
  | "/health";

export type ThemeMode = "dark" | "light";
export type UserRole = "user" | "admin";

export interface UserProfile {
  id: string;
  initials: string;
  displayName: string;
  handle: string;
  email: string;
  shareUrl: string;
  verified: boolean;
  role: UserRole;
}

export interface AuthSession {
  user: UserProfile;
  token: string;
  provider: "supabase" | "local";
}

export interface DirectoryPerson {
  id: string;
  displayName: string;
  handle: string;
  initials: string;
  role: string;
  status: "online" | "away" | "offline";
}

export interface ChatReaction {
  emoji: string;
  count: number;
  reactedByMe: boolean;
}

export interface ChatMessage {
  id: string;
  senderId: string;
  senderName: string;
  content: string;
  timestamp: string;
  isOwn: boolean;
  status: "delivered" | "read";
  reactions: ChatReaction[];
}

export interface ChatThread {
  id: string;
  participantName: string;
  participantHandle: string;
  initials: string;
  online: boolean;
  lastMessage: string;
  lastTimestamp: string;
  unreadCount: number;
  messages: ChatMessage[];
}

export interface ProxyIdentity {
  id: string;
  alias: string;
  tag: string;
  badgeCode: string;
}

export interface PostReply {
  id: string;
  authorAlias: string;
  authorHandle: string;
  isProxy: boolean;
  content: string;
  timestamp: string;
  likes: number;
}

export interface DockPost {
  id: string;
  channelId: string;
  title: string;
  content: string;
  authorAlias: string;
  authorTag: string;
  isProxy: boolean;
  timestamp: string;
  likes: number;
  likedByMe?: boolean;
  bookmarkedByMe?: boolean;
  replies: PostReply[];
}

export interface ProxyChannel {
  id: string;
  name: string;
  description: string;
  isProxyEnabled: boolean;
  memberCount: number;
}

export interface Dock {
  id: string;
  name: string;
  description: string;
  memberCount: number;
  category: "Community" | "Public" | "Standard" | "Official";
  scope: "Personal" | "Public";
  verified?: boolean;
  unreadLabel?: string;
  lastActivity?: string;
  joined: boolean;
  inviteCode: string;
  accentTone: string;
  channels: ProxyChannel[];
  posts: DockPost[];
}

export interface RadioTrack {
  id: string;
  title: string;
  artist: string;
  stationName: string;
  duration: string;
}

export interface RadioStation {
  id: string;
  name: string;
  subtitle: string;
  currentTrack: string;
  artist: string;
  isLive: boolean;
  bpm: number;
  baseFreq: number;
}

export type MomentsTab = "For you" | "Following" | "Discover";

export interface StoryItem {
  id: string;
  initials: string;
  label: string;
  handle: string;
  isOwn?: boolean;
  previewText: string;
  viewed: boolean;
}

export interface MomentPost {
  id: string;
  authorName: string;
  authorHandle: string;
  authorInitials: string;
  timestamp: string;
  topic: string;
  content: string;
  imageUrl?: string;
  imageAlt?: string;
  repliesCount: number;
  repostsCount: number;
  likesCount: number;
  liked?: boolean;
  reposted?: boolean;
  bookmarked?: boolean;
  replies: PostReply[];
}

export interface TrendingItem {
  id: string;
  category: string;
  title: string;
  postCountLabel: string;
}

export interface SuggestedUser {
  id: string;
  displayName: string;
  handle: string;
  initials: string;
  bio: string;
  following: boolean;
}

export interface WorkspaceTask {
  id: string;
  title: string;
  dueLabel: string;
  completed: boolean;
  workspace: "Personal" | "Team";
}

export interface WorkspaceNote {
  id: string;
  title: string;
  body: string;
  updatedAt: string;
}

export interface CalendarEvent {
  id: string;
  title: string;
  date: string;
  time: string;
  category: "Focus" | "Meeting" | "Personal";
}

export interface MeetingItem {
  id: string;
  title: string;
  code: string;
  timeLabel: string;
  host: string;
  participantsCount: number;
  status: "upcoming" | "live";
}

export type ToolPartState =
  | "input-streaming"
  | "input-available"
  | "output-available"
  | "output-error";

export interface WorkspaceOverviewToolInput {
  scope: "today" | "tasks" | "calendar" | "all";
  simulateError?: boolean;
}

export interface CreateWorkspaceTaskInput {
  title: string;
  priority: "high" | "medium" | "low";
  dueDate: string;
}

export interface WorkspaceOverviewTaskSummary {
  id: string;
  title: string;
  dueLabel: string;
  status: "Due" | "Completed";
  workspace: "Personal" | "Team";
}

export interface WorkspaceOverviewEventSummary {
  id: string;
  title: string;
  date: string;
  time: string;
  category: "Focus" | "Meeting" | "Personal";
}

export interface WorkspaceOverviewDockActivity {
  dockId: string;
  dockName: string;
  unreadLabel: string;
  lastActivity: string;
}

export interface WorkspaceOverviewOutput {
  scope: "today" | "tasks" | "calendar" | "all";
  generatedAt: string;
  metrics: {
    dueTasksCount: number;
    completedTasksCount: number;
    upcomingEventsCount: number;
    activeDocksCount: number;
  };
  tasks: WorkspaceOverviewTaskSummary[];
  events: WorkspaceOverviewEventSummary[];
  dockActivity: WorkspaceOverviewDockActivity[];
}

export interface CreateTaskToolOutput {
  taskId: string;
  title: string;
  priority: "high" | "medium" | "low";
  dueDate: string;
  confirmationState: "awaiting" | "confirmed" | "cancelled";
}

export type NiexToolPart =
  | {
      toolCallId: string;
      toolName: "queryWorkspaceOverviewTool";
      state: ToolPartState;
      partialInputText?: string;
      input?: WorkspaceOverviewToolInput;
      output?: WorkspaceOverviewOutput;
      errorText?: string;
    }
  | {
      toolCallId: string;
      toolName: "createWorkspaceTaskTool";
      state: ToolPartState;
      partialInputText?: string;
      input?: CreateWorkspaceTaskInput;
      output?: CreateTaskToolOutput;
      errorText?: string;
    };

export type SimulateFailureMode = "mid-stream" | "rate-limit" | "network";

export interface NiexAIErrorInfo {
  message: string;
  code?: string;
  statusCode?: number;
  retryPrompt: string;
}

export interface NiexAIMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: string;
  model?: string;
  toolParts?: NiexToolPart[];
  error?: NiexAIErrorInfo;
}

export interface NiexAIChatSession {
  id: string;
  title: string;
  updatedAt: string;
  messages: NiexAIMessage[];
}

export interface NiexAIReminder {
  id: string;
  title: string;
  timeLabel: string;
  completed: boolean;
}

export interface DriveFile {
  id: string;
  name: string;
  type: "Document" | "Folder" | "Image" | "Archive";
  sizeBytes: number;
  sizeLabel: string;
  modifiedAt: string;
  starred: boolean;
  shared: boolean;
}

export interface PricingTier {
  id: "apex" | "pro" | "max";
  name: string;
  audience: string;
  monthlyPriceInr: number;
  annualMonthlyPriceInr: number;
  annualBilledText: string;
  badge?: string;
  popular?: boolean;
  aiBenefits: string[];
  platformBenefits: string[];
}

export interface NotificationItem {
  id: string;
  type: "friend_request" | "dock_mention" | "moment_like";
  title: string;
  detail: string;
  timestamp: string;
  read: boolean;
  route: RoutePath;
  actionState?: "pending" | "accepted" | "declined";
}

export interface ModerationReport {
  id: string;
  sourceType: "Moment" | "DockPost";
  targetId: string;
  dockId?: string;
  excerpt: string;
  authorTag: string;
  reason: string;
  reportedBy: string;
  timestamp: string;
  status: "pending" | "approved" | "removed";
}

export interface AuditLogEntry {
  id: string;
  actor: string;
  action: string;
  target: string;
  outcome: "allowed" | "denied" | "flagged";
  timestamp: string;
}

export interface ManagedAccount {
  id: string;
  displayName: string;
  handle: string;
  email: string;
  role: UserRole;
  status: "active" | "suspended";
}

export interface HealthStatus {
  status: "OK" | "DEGRADED";
  service: string;
  version: string;
  uptimeSeconds: number;
  timestamp: string;
  geminiConfigured: boolean;
  supabaseConfigured: boolean;
  apiLatencyMs: number;
  environment: string;
}
