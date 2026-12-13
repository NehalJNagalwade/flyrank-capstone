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
  PricingTier,
  ProxyIdentity,
  RadioStation,
  RadioTrack,
  StoryItem,
  SuggestedUser,
  TrendingItem,
  UserProfile,
  WorkspaceNote,
  WorkspaceTask,
} from "../types/niexcord";

export const CURRENT_USER: UserProfile = {
  id: "user-neix",
  initials: "NE",
  displayName: "Nehal Nagalwade",
  handle: "neix",
  email: "neix@niexcord.app",
  shareUrl: "niexcord.app/u/neix",
  verified: true,
  role: "user",
};

export const DEMO_ADMIN_USER: UserProfile = {
  id: "user-admin",
  initials: "AD",
  displayName: "Niexcord Admin",
  handle: "admin_neix",
  email: "admin@niexcord.app",
  shareUrl: "niexcord.app/u/admin_neix",
  verified: true,
  role: "admin",
};

export const INITIAL_CHAT_THREADS: ChatThread[] = [
  {
    id: "thread-lucifer",
    participantName: "lucifer_ux",
    participantHandle: "lucifer_ux",
    initials: "LU",
    online: true,
    lastMessage: "Pushed the updated OLED token sheet—check the border contrast.",
    lastTimestamp: "11:24 AM",
    unreadCount: 1,
    messages: [
      {
        id: "msg-l1",
        senderId: "lucifer_ux",
        senderName: "lucifer_ux",
        content: "Hey @neix, did you test the pure #000000 surface on mobile?",
        timestamp: "11:18 AM",
        isOwn: false,
        status: "read",
        reactions: [{ emoji: "👍", count: 1, reactedByMe: true }],
      },
      {
        id: "msg-l2",
        senderId: "user-neix",
        senderName: "Nehal Nagalwade",
        content: "Yes—1px #262626 borders keep every card crisp without glowing clutter.",
        timestamp: "11:20 AM",
        isOwn: true,
        status: "read",
        reactions: [{ emoji: "🔥", count: 1, reactedByMe: false }],
      },
      {
        id: "msg-l3",
        senderId: "lucifer_ux",
        senderName: "lucifer_ux",
        content: "Pushed the updated OLED token sheet—check the border contrast.",
        timestamp: "11:24 AM",
        isOwn: false,
        status: "read",
        reactions: [],
      },
    ],
  },
  {
    id: "thread-ceobroxcat",
    participantName: "Sheikh Zahid",
    participantHandle: "ceobroxcat",
    initials: "SZ",
    online: true,
    lastMessage: "Let's sync on The Ace Base proxy channel rules at 5 PM.",
    lastTimestamp: "Yesterday",
    unreadCount: 0,
    messages: [
      {
        id: "msg-s1",
        senderId: "ceobroxcat",
        senderName: "Sheikh Zahid",
        content: "Let's sync on The Ace Base proxy channel rules at 5 PM.",
        timestamp: "Yesterday",
        isOwn: false,
        status: "read",
        reactions: [],
      },
    ],
  },
];

export const DIRECTORY_PEOPLE: DirectoryPerson[] = [
  {
    id: "person-1",
    displayName: "Aarav Kulkarni",
    handle: "aarav_sys",
    initials: "AK",
    role: "Distributed Systems",
    status: "online",
  },
  {
    id: "person-2",
    displayName: "Meera Nair",
    handle: "meera_ui",
    initials: "MN",
    role: "Design Systems",
    status: "online",
  },
  {
    id: "person-3",
    displayName: "Rohan Verma",
    handle: "rohan_ai",
    initials: "RV",
    role: "Applied ML",
    status: "away",
  },
  {
    id: "person-4",
    displayName: "Sana Mirza",
    handle: "sana_sec",
    initials: "SM",
    role: "Security Engineering",
    status: "offline",
  },
];

export const PROXY_IDENTITIES: ProxyIdentity[] = [
  { id: "proxy-1", alias: "Quiet Observer", tag: "Mask #402", badgeCode: "QO" },
  { id: "proxy-2", alias: "Night Architect", tag: "Mask #719", badgeCode: "NA" },
  { id: "proxy-3", alias: "Signal Runner", tag: "Mask #108", badgeCode: "SR" },
];

export const INITIAL_DOCKS: Dock[] = [
  {
    id: "dock-official",
    name: "Niexcord Official",
    description: "Product releases, patch notes, and verified community feedback.",
    memberCount: 1480,
    category: "Official",
    scope: "Personal",
    verified: true,
    unreadLabel: "10 new messages",
    lastActivity: "2w",
    joined: true,
    inviteCode: "NIEX-CORE",
    accentTone: "neutral",
    channels: [
      {
        id: "ch-official-announcements",
        name: "announcements",
        description: "Release notes for Niexcord Web 1.5.0 and OLED dark mode.",
        isProxyEnabled: false,
        memberCount: 1480,
      },
      {
        id: "ch-official-proxy",
        name: "proxy-feedback",
        description: "Anonymous feature critiques and candid UI feedback via Proxy identities.",
        isProxyEnabled: true,
        memberCount: 640,
      },
    ],
    posts: [
      {
        id: "post-off-1",
        channelId: "ch-official-announcements",
        title: "Niexcord for Web 1.5.0 — OLED Black, Proxy Channels & Niex AI",
        content:
          "We shipped a pure-black #000000 OLED theme with a high-contrast #FFFFFF light toggle, Proxy Channels for alias-protected discussions, and Niex AI powered by Gemini.",
        authorAlias: "Niexcord Core",
        authorTag: "Official",
        isProxy: false,
        timestamp: "2h ago",
        likes: 84,
        replies: [
          {
            id: "rep-off-1",
            authorAlias: "Quiet Observer",
            authorHandle: "Mask #402",
            isProxy: true,
            content:
              "The #121212 card surface with 1px #262626 borders is genuinely easy on the eyes during midnight builds.",
            timestamp: "1h ago",
            likes: 12,
          },
          {
            id: "rep-off-2",
            authorAlias: "Meera Nair",
            authorHandle: "@meera_ui",
            isProxy: false,
            content: "Light mode contrast on the Pricing table is crisp too. Zero washed-out grays.",
            timestamp: "42m ago",
            likes: 7,
          },
        ],
      },
      {
        id: "post-off-2",
        channelId: "ch-official-proxy",
        title: "Should Proxy Channels allow thread-level ephemeral aliases?",
        content:
          "Rotating your Proxy Mask per channel keeps regular contributors recognizable without exposing real handles. Would per-thread rotation improve candid design critiques?",
        authorAlias: "Night Architect",
        authorTag: "Mask #719",
        isProxy: true,
        timestamp: "5h ago",
        likes: 31,
        replies: [
          {
            id: "rep-off-3",
            authorAlias: "Signal Runner",
            authorHandle: "Mask #108",
            isProxy: true,
            content:
              "Channel-scoped masks hit the sweet spot—people stay accountable within a thread while keeping @handles private.",
            timestamp: "3h ago",
            likes: 9,
          },
        ],
      },
    ],
  },
  {
    id: "dock-ace-base",
    name: "The Ace Base",
    description: "Where Better Begins...",
    memberCount: 24,
    category: "Community",
    scope: "Public",
    joined: false,
    inviteCode: "ACE-2026",
    accentTone: "amber",
    channels: [
      {
        id: "ch-ace-lounge",
        name: "general-proxy",
        description: "Candid engineering, career notes, and weekend ship logs under Proxy mode.",
        isProxyEnabled: true,
        memberCount: 24,
      },
      {
        id: "ch-ace-reviews",
        name: "portfolio-roast",
        description: "Share side projects for honest, constructive architecture & UX reviews.",
        isProxyEnabled: true,
        memberCount: 19,
      },
    ],
    posts: [
      {
        id: "post-ace-1",
        channelId: "ch-ace-lounge",
        title: "Shipping a zero-dependency WebSocket presence layer this weekend",
        content:
          "Cut heartbeat payload size by 62% by packing room state updates into compact binary frames. Happy to share benchmarks if anyone is tuning latency.",
        authorAlias: "Signal Runner",
        authorTag: "Mask #108",
        isProxy: true,
        timestamp: "1h ago",
        likes: 19,
        replies: [
          {
            id: "rep-ace-1",
            authorAlias: "Quiet Observer",
            authorHandle: "Mask #402",
            isProxy: true,
            content: "What heartbeat interval did you settle on for mobile background tabs?",
            timestamp: "38m ago",
            likes: 4,
          },
        ],
      },
      {
        id: "post-ace-2",
        channelId: "ch-ace-reviews",
        title: "Critique request: Minimalist task & calendar split layout",
        content:
          "Trying to keep Today checklist and monthly agenda visible simultaneously on 1280px viewports without card-inside-card clutter.",
        authorAlias: "Night Architect",
        authorTag: "Mask #719",
        isProxy: true,
        timestamp: "6h ago",
        likes: 14,
        replies: [],
      },
    ],
  },
  {
    id: "dock-ai-adda",
    name: "AI Adda",
    description: "Welcome to The AI Adda — a space to explore AI tools, ideas, news, and evals.",
    memberCount: 32,
    category: "Public",
    scope: "Public",
    joined: false,
    inviteCode: "AI-ADDA",
    accentTone: "slate",
    channels: [
      {
        id: "ch-ai-models",
        name: "model-evals",
        description: "Benchmarking latency, reasoning accuracy, and structured JSON outputs.",
        isProxyEnabled: true,
        memberCount: 32,
      },
      {
        id: "ch-ai-builds",
        name: "prompt-craft",
        description: "System instructions, tool calling schemas, and agent workflows.",
        isProxyEnabled: false,
        memberCount: 28,
      },
    ],
    posts: [
      {
        id: "post-ai-1",
        channelId: "ch-ai-models",
        title: "Structured JSON responses vs post-processing regex",
        content:
          "Enforcing responseSchema directly in the SDK eliminated 100% of malformed JSON retries in our workspace planner.",
        authorAlias: "Quiet Observer",
        authorTag: "Mask #402",
        isProxy: true,
        timestamp: "3h ago",
        likes: 27,
        replies: [
          {
            id: "rep-ai-1",
            authorAlias: "Rohan Verma",
            authorHandle: "@rohan_ai",
            isProxy: false,
            content: "Completely agree. Strict schema enums are mandatory for reliable UI state.",
            timestamp: "2h ago",
            likes: 6,
          },
        ],
      },
    ],
  },
  {
    id: "dock-telugu",
    name: "Telugu",
    description: "Regional builders, late-night coffee threads, cinema, and Hyderabad tech meetups.",
    memberCount: 3,
    category: "Standard",
    scope: "Public",
    joined: false,
    inviteCode: "TEL-03",
    accentTone: "stone",
    channels: [
      {
        id: "ch-telugu-chai",
        name: "chai-and-builds",
        description: "Casual check-ins and weekend meetup planning.",
        isProxyEnabled: true,
        memberCount: 3,
      },
    ],
    posts: [
      {
        id: "post-tel-1",
        channelId: "ch-telugu-chai",
        title: "Weekend builder coffee near Jubilee Hills?",
        content: "Anyone up for a 90-minute silent co-working sprint on Saturday morning?",
        authorAlias: "Quiet Observer",
        authorTag: "Mask #402",
        isProxy: true,
        timestamp: "1d ago",
        likes: 5,
        replies: [],
      },
    ],
  },
];

export const RADIO_STATIONS: RadioStation[] = [
  {
    id: "station-deep-work",
    name: "Deep Work",
    subtitle: "Steady beats that stay out of the way",
    currentTrack: "Autumn",
    artist: "Kaito Frames",
    isLive: true,
    bpm: 84,
    baseFreq: 196,
  },
  {
    id: "station-golden-hour",
    name: "Golden Hour",
    subtitle: "Bright, warm and upbeat",
    currentTrack: "Road Trip",
    artist: "Sunlit Mono",
    isLive: true,
    bpm: 108,
    baseFreq: 246.94,
  },
  {
    id: "station-late-night",
    name: "Late Night",
    subtitle: "Slow, mellow and soft",
    currentTrack: "Until Dawn",
    artist: "Nocturne Lab",
    isLive: true,
    bpm: 72,
    baseFreq: 164.81,
  },
  {
    id: "station-all-day",
    name: "All Day",
    subtitle: "Every track on Niexcord Radio",
    currentTrack: "Egress",
    artist: "Nehal & Co.",
    isLive: true,
    bpm: 96,
    baseFreq: 220,
  },
];

export const RADIO_TRACKS: RadioTrack[] = [
  { id: "tr-1", title: "Autumn", artist: "Kaito Frames", stationName: "Deep Work", duration: "03:42" },
  { id: "tr-2", title: "Glass Terminal", artist: "Mori Ambient", stationName: "Deep Work", duration: "04:18" },
  { id: "tr-3", title: "Road Trip", artist: "Sunlit Mono", stationName: "Golden Hour", duration: "03:15" },
  { id: "tr-4", title: "Pacific Overpass", artist: "Vesper Tape", stationName: "Golden Hour", duration: "03:54" },
  { id: "tr-5", title: "Until Dawn", artist: "Nocturne Lab", stationName: "Late Night", duration: "05:06" },
  { id: "tr-6", title: "Sodium Streetlights", artist: "E. Nakamura", stationName: "Late Night", duration: "04:29" },
  { id: "tr-7", title: "Egress", artist: "Nehal & Co.", stationName: "All Day", duration: "03:38" },
  { id: "tr-8", title: "Static Horizon", artist: "Kaito Frames", stationName: "All Day", duration: "04:01" },
];

export const INITIAL_STORIES: StoryItem[] = [
  {
    id: "story-own",
    initials: "NE",
    label: "My Story",
    handle: "@neix",
    isOwn: true,
    previewText: "Building Niexcord 1.5.0 in pure OLED black tonight.",
    viewed: false,
  },
  {
    id: "story-2",
    initials: "AK",
    label: "Aarav",
    handle: "@aarav_sys",
    previewText: "Pushed zero-downtime edge routing benchmarks.",
    viewed: false,
  },
  {
    id: "story-3",
    initials: "MN",
    label: "Meera",
    handle: "@meera_ui",
    previewText: "Testing pure #000000 vs #FFFFFF contrast ratios.",
    viewed: true,
  },
];

export const INITIAL_MOMENTS: MomentPost[] = [
  {
    id: "moment-1",
    authorName: "Sp_",
    authorHandle: "@sp_",
    authorInitials: "SP",
    timestamp: "7h",
    topic: "Programming",
    content:
      "Midnight builds hit completely differently when your workspace has zero visual noise and pure OLED contrast.",
    imageUrl: "/src/assets/images/moments_workspace_setup_1797190818687.jpg",
    imageAlt: "Developer at a minimalist dark desk setup coding late at night",
    repliesCount: 3,
    repostsCount: 4,
    likesCount: 28,
    replies: [
      {
        id: "mr-1",
        authorAlias: "Aarav Kulkarni",
        authorHandle: "@aarav_sys",
        isProxy: false,
        content: "Pure black backgrounds + Deep Work Radio is an unbeatable combo.",
        timestamp: "5h ago",
        likes: 4,
      },
      {
        id: "mr-2",
        authorAlias: "Meera Nair",
        authorHandle: "@meera_ui",
        isProxy: false,
        content: "Love how clean the monitor bezel looks with warm desk lighting.",
        timestamp: "3h ago",
        likes: 2,
      },
    ],
  },
  {
    id: "moment-2",
    authorName: "Mini B",
    authorHandle: "@emuaii_enuaii",
    authorInitials: "MB",
    timestamp: "Dec 6",
    topic: "Web Development",
    content:
      "Brutalist concrete geometry in morning sunlight reminds me why restraint beats decoration in UI design every single time.",
    imageUrl: "/src/assets/images/moments_architecture_light_1797190817374.jpg",
    imageAlt: "Monochrome geometric concrete staircase in sharp morning sunlight",
    repliesCount: 2,
    repostsCount: 9,
    likesCount: 46,
    replies: [
      {
        id: "mr-3",
        authorAlias: "Nehal Nagalwade",
        authorHandle: "@neix",
        isProxy: false,
        content: "Light, shadow, and 1px structure—nothing else needed.",
        timestamp: "Dec 6",
        likes: 8,
      },
    ],
  },
  {
    id: "moment-3",
    authorName: "Rohan Verma",
    authorHandle: "@rohan_ai",
    authorInitials: "RV",
    timestamp: "1d",
    topic: "Artificial Intelligence",
    content:
      "Tip for building AI workspaces: keep chat history completely decoupled from private user DMs and show the active memory scope clearly.",
    repliesCount: 5,
    repostsCount: 11,
    likesCount: 63,
    replies: [],
  },
];

export const TRENDING_TOPICS: TrendingItem[] = [
  { id: "tr-memes", category: "Trending", title: "Memes", postCountLabel: "1.2K moments" },
  { id: "tr-prog", category: "Trending", title: "Programming", postCountLabel: "840 moments" },
  {
    id: "tr-ai",
    category: "Trending",
    title: "Artificial Intelligence",
    postCountLabel: "2.4K moments",
  },
];

export const TOPIC_FILTERS: string[] = [
  "Artificial Intelligence",
  "Programming",
  "Web Development",
  "App Development",
  "Gadgets & Smartphones",
  "Cybersecurity",
  "Startups",
  "Space & Astronomy",
  "Aviation & Aerospace",
  "Science",
];

export const SUGGESTED_USERS: SuggestedUser[] = [
  {
    id: "sug-1",
    displayName: "lucifer_ux",
    handle: "@lucifer_ux",
    initials: "LU",
    bio: "Interaction design & dark-mode systems.",
    following: false,
  },
  {
    id: "sug-2",
    displayName: "Sheikh Zahid",
    handle: "@ceobroxcat",
    initials: "SZ",
    bio: "Founder notes, product loops & shipping fast.",
    following: false,
  },
  {
    id: "sug-3",
    displayName: "Dwarkesh Patel",
    handle: "@dwarkesh_sp",
    initials: "DP",
    bio: "Long-form interviews on compute and history.",
    following: false,
  },
];

export const INITIAL_TASKS: WorkspaceTask[] = [
  {
    id: "task-1",
    title: "Review Niexcord 1.5.0 OLED contrast tokens",
    dueLabel: "Today · 4:00 PM",
    completed: false,
    workspace: "Personal",
  },
  {
    id: "task-2",
    title: "Sync Proxy Channel specs with The Ace Base",
    dueLabel: "Tomorrow · 11:00 AM",
    completed: true,
    workspace: "Personal",
  },
];

export const INITIAL_NOTES: WorkspaceNote[] = [
  {
    id: "note-1",
    title: "Design Constitution Notes",
    body: "Keep surfaces pure #000000 and #121212 with crisp 1px #262626 borders. Avoid neon clutter or nested card wrappers.",
    updatedAt: "Updated today",
  },
  {
    id: "note-2",
    title: "Q4 Sprint Milestones",
    body: "1. Launch Niex AI server route\n2. Finalize Drive storage filters\n3. Ship Jest integration coverage.",
    updatedAt: "Updated Dec 12",
  },
];

export const INITIAL_EVENTS: CalendarEvent[] = [
  {
    id: "evt-1",
    title: "Niexcord Architecture Sync",
    date: "2026-12-14",
    time: "10:30 AM",
    category: "Meeting",
  },
  {
    id: "evt-2",
    title: "Deep Work Block — UI Polish",
    date: "2026-12-16",
    time: "02:00 PM",
    category: "Focus",
  },
];

export const INITIAL_MEETINGS: MeetingItem[] = [
  {
    id: "meet-1",
    title: "Design Systems Weekly",
    code: "niex-402-sys",
    timeLabel: "Today · 5:00 PM",
    host: "@meera_ui",
    participantsCount: 6,
    status: "upcoming",
  },
  {
    id: "meet-2",
    title: "AI Adda Eval Review",
    code: "ai-719-eval",
    timeLabel: "Tomorrow · 11:30 AM",
    host: "@rohan_ai",
    participantsCount: 12,
    status: "upcoming",
  },
];

export const INITIAL_AI_SESSIONS: NiexAIChatSession[] = [
  {
    id: "ai-sess-1",
    title: "New conversation",
    updatedAt: "Just now",
    messages: [],
  },
];

export const INITIAL_AI_REMINDERS: NiexAIReminder[] = [
  {
    id: "rem-1",
    title: "Verify /health endpoint telemetry before release",
    timeLabel: "Today · 6:00 PM",
    completed: false,
  },
];

export const INITIAL_DRIVE_FILES: DriveFile[] = [
  {
    id: "file-1",
    name: "Niexcord_Brand_Guidelines_v1.5.pdf",
    type: "Document",
    sizeBytes: 2450000,
    sizeLabel: "2.4 MB",
    modifiedAt: "Dec 13, 2026",
    starred: true,
    shared: true,
  },
  {
    id: "file-2",
    name: "Proxy_Channels_Architecture.md",
    type: "Document",
    sizeBytes: 42000,
    sizeLabel: "42 KB",
    modifiedAt: "Dec 12, 2026",
    starred: false,
    shared: true,
  },
  {
    id: "file-3",
    name: "Design Assets",
    type: "Folder",
    sizeBytes: 0,
    sizeLabel: "3 items",
    modifiedAt: "Dec 10, 2026",
    starred: true,
    shared: false,
  },
];

export const PRICING_TIERS: PricingTier[] = [
  {
    id: "apex",
    name: "Apex",
    audience: "For daily creators & power communicators",
    monthlyPriceInr: 249,
    annualMonthlyPriceInr: 167,
    annualBilledText: "₹1,999 billed yearly",
    badge: "Save 33%",
    aiBenefits: [
      "More Niex AI usage",
      "Deep Search",
      "Niex AI in chat and Niex Forge",
      "20% extra on Boost packs",
    ],
    platformBenefits: [
      "Ad-free public Docks",
      "Focus Mode",
      "4 GB uploads",
      "Unlimited cloud storage",
      "10,000 people per Dock",
      "10 pinned chats and Docks",
      "Change your username daily",
      "Custom profile and banner",
      "Apex badge",
      "Animated emoji and reactions",
    ],
  },
  {
    id: "pro",
    name: "Pro",
    audience: "For builders & high-throughput teams",
    monthlyPriceInr: 999,
    annualMonthlyPriceInr: 999,
    annualBilledText: "Billed monthly · no annual plan yet",
    badge: "Most popular",
    popular: true,
    aiBenefits: [
      "5.3× usage compared to Apex",
      "One allowance for Niex AI chat and Niex Forge",
      "Room for Niex AI every day",
    ],
    platformBenefits: [
      "Everything in Apex",
      "Priority Proxy Channel moderation tools",
      "Extended meeting recording & transcripts",
      "Custom workspace calendar automation",
    ],
  },
  {
    id: "max",
    name: "Max",
    audience: "For heavy research & studio-scale builds",
    monthlyPriceInr: 2999,
    annualMonthlyPriceInr: 2999,
    annualBilledText: "Billed monthly · no annual plan yet",
    aiBenefits: [
      "13.3× usage compared to Apex",
      "One allowance for Niex AI chat and Niex Forge",
      "Room for long Niex Forge builds",
    ],
    platformBenefits: [
      "Everything in Pro",
      "Dedicated high-concurrency Gemini routing",
      "Unlimited Proxy identity masks",
      "Early access to Niexcord 2.0 previews",
    ],
  },
];

export const INITIAL_NOTIFICATIONS: NotificationItem[] = [
  {
    id: "notif-1",
    type: "dock_mention",
    title: "Niexcord Official",
    detail: "10 new messages in #announcements & #proxy-feedback",
    timestamp: "2m ago",
    read: false,
    route: "/docks",
  },
  {
    id: "notif-2",
    type: "friend_request",
    title: "Friend request from @aarav_sys",
    detail: "Aarav Kulkarni wants to connect on Niexcord Chats.",
    timestamp: "1h ago",
    read: true,
    route: "/chats",
    actionState: "pending",
  },
  {
    id: "notif-3",
    type: "moment_like",
    title: "@meera_ui liked your Moment reply",
    detail: "\"Light, shadow, and 1px structure—nothing else needed.\"",
    timestamp: "3h ago",
    read: true,
    route: "/moments",
  },
];

export const INITIAL_MODERATION_REPORTS: ModerationReport[] = [
  {
    id: "rep-queue-1",
    sourceType: "DockPost",
    targetId: "post-ai-1",
    dockId: "dock-ai-adda",
    excerpt: "Structured JSON responses vs post-processing regex",
    authorTag: "Mask #402",
    reason: "Review requested: verify benchmark citations in #model-evals",
    reportedBy: "@rohan_ai",
    timestamp: "24m ago",
    status: "pending",
  },
];

export const INITIAL_MANAGED_ACCOUNTS: ManagedAccount[] = [
  {
    id: "user-neix",
    displayName: "Nehal Nagalwade",
    handle: "neix",
    email: "neix@niexcord.app",
    role: "user",
    status: "active",
  },
  {
    id: "user-admin",
    displayName: "Niexcord Admin",
    handle: "admin_neix",
    email: "admin@niexcord.app",
    role: "admin",
    status: "active",
  },
  {
    id: "acc-lucifer",
    displayName: "lucifer_ux",
    handle: "lucifer_ux",
    email: "lucifer@niexcord.app",
    role: "user",
    status: "active",
  },
  {
    id: "acc-ceobroxcat",
    displayName: "Sheikh Zahid",
    handle: "ceobroxcat",
    email: "zahid@niexcord.app",
    role: "user",
    status: "active",
  },
];

export const INITIAL_AUDIT_LOGS: AuditLogEntry[] = [
  {
    id: "audit-1",
    actor: "@admin_neix",
    action: "Verified RBAC policy & Supabase env boundary",
    target: "/admin",
    outcome: "allowed",
    timestamp: "12:15 PM",
  },
  {
    id: "audit-2",
    actor: "@neix",
    action: "Authenticated session issued",
    target: "/chats",
    outcome: "allowed",
    timestamp: "11:10 AM",
  },
];
