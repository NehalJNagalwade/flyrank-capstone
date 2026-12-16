import React, { useEffect, useRef, useState } from "react";
import {
  Bookmark,
  Heart,
  MessageCircle,
  Plus,
  Repeat2,
  Search,
  Send,
  Share,
  X,
} from "lucide-react";
import type {
  MomentPost,
  MomentsTab,
  StoryItem,
  SuggestedUser,
  TrendingItem,
  UserProfile,
} from "../types/niexcord";
import { PostDetailModal, type PostDetailTarget } from "../components/PostDetailModal";
import {
  StatefulActionButton,
  type ActionButtonState,
} from "../components/StatefulActionButton";

interface MomentsPageProps {
  user: UserProfile;
  moments: MomentPost[];
  stories: StoryItem[];
  trending: TrendingItem[];
  topics: string[];
  suggestedUsers: SuggestedUser[];
  onCreateMoment: (content: string, topic: string) => void;
  onToggleLike: (momentId: string) => void;
  onToggleRepost: (momentId: string) => void;
  onToggleBookmark: (momentId: string) => void;
  onAddReply: (momentId: string, content: string) => void;
  onToggleFollow: (userId: string) => void;
  onAddStory: (text: string) => void;
  onReportPost: (post: PostDetailTarget, reason: string) => void;
}

export const MomentsPage: React.FC<MomentsPageProps> = ({
  user,
  moments,
  stories,
  trending,
  topics,
  suggestedUsers,
  onCreateMoment,
  onToggleLike,
  onToggleRepost,
  onToggleBookmark,
  onAddReply,
  onToggleFollow,
  onAddStory,
  onReportPost,
}) => {
  const [activeTab, setActiveTab] = useState<MomentsTab>("For you");
  const [composerText, setComposerText] = useState("");
  const [selectedTopic, setSelectedTopic] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedMomentId, setSelectedMomentId] = useState<string | null>(null);
  const [activeStory, setActiveStory] = useState<StoryItem | null>(null);
  const [storyCreatorOpen, setStoryCreatorOpen] = useState(false);
  const [storyDraft, setStoryDraft] = useState("");
  const [searchDrawerOpen, setSearchDrawerOpen] = useState(false);
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});
  const [postState, setPostState] = useState<ActionButtonState>("idle");
  const composerInputRef = useRef<HTMLInputElement | null>(null);
  const postTimersRef = useRef<number[]>([]);

  useEffect(() => {
    return () => {
      for (const id of postTimersRef.current) {
        window.clearTimeout(id);
      }
    };
  }, []);

  useEffect(() => {
    if (!searchDrawerOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setSearchDrawerOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [searchDrawerOpen]);

  const tabs: MomentsTab[] = ["For you", "Following", "Discover"];

  const filteredMoments = moments.filter((moment) => {
    const matchesSearch =
      moment.content.toLowerCase().includes(searchQuery.toLowerCase()) ||
      moment.authorHandle.toLowerCase().includes(searchQuery.toLowerCase()) ||
      moment.topic.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesTopic = selectedTopic ? moment.topic === selectedTopic : true;
    if (activeTab === "Following") {
      const followedHandles = suggestedUsers
        .filter((u) => u.following)
        .map((u) => u.handle);
      return (
        matchesSearch &&
        matchesTopic &&
        (moment.authorHandle === `@${user.handle}` ||
          followedHandles.includes(moment.authorHandle) ||
          moment.authorHandle === "@sp_")
      );
    }
    return matchesSearch && matchesTopic;
  });

  const selectedMoment = moments.find((m) => m.id === selectedMomentId) ?? null;
  const modalTarget: PostDetailTarget | null = selectedMoment
    ? {
        id: selectedMoment.id,
        sourceType: "Moment",
        content: selectedMoment.content,
        authorAlias: selectedMoment.authorName,
        authorTag: selectedMoment.authorHandle,
        isProxy: false,
        timestamp: selectedMoment.timestamp,
        likes: selectedMoment.likesCount,
        likedByMe: selectedMoment.liked,
        bookmarkedByMe: selectedMoment.bookmarked,
        imageUrl: selectedMoment.imageUrl,
        imageAlt: selectedMoment.imageAlt,
        replies: selectedMoment.replies,
      }
    : null;

  const handlePostSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    const trimmed = composerText.trim();
    if (!trimmed || postState === "loading") return;
    for (const id of postTimersRef.current) {
      window.clearTimeout(id);
    }
    postTimersRef.current = [];

    onCreateMoment(trimmed, selectedTopic ?? "Programming");
    setComposerText("");
    setPostState("loading");

    const successTimer = window.setTimeout(() => {
      setPostState("success");
      const resetTimer = window.setTimeout(() => {
        setPostState("idle");
      }, 1100);
      postTimersRef.current.push(resetTimer);
    }, 180);
    postTimersRef.current.push(successTimer);
  };

  const handleStorySubmit = (event: React.FormEvent) => {
    event.preventDefault();
    if (!storyDraft.trim()) return;
    onAddStory(storyDraft.trim());
    setStoryDraft("");
    setStoryCreatorOpen(false);
  };

  return (
    <div className="grid h-full min-h-0 min-w-0 grid-cols-1 overflow-x-hidden lg:grid-cols-[1fr_320px] xl:grid-cols-[1fr_340px]">
      <section
        aria-label="Moments feed"
        className="min-h-0 min-w-0 overflow-x-hidden overflow-y-auto border-b border-neutral-200 bg-white px-4 py-4 dark:border-[#262626] dark:bg-black lg:border-r lg:border-b-0 xl:px-8"
      >
        <div className="mx-auto min-w-0 max-w-2xl">
          <div className="mb-4 flex items-center justify-between">
            <h1 className="font-display text-lg font-bold text-neutral-950 dark:text-white">
              Moments
            </h1>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setSearchDrawerOpen(true)}
                aria-label="Open Moments search and trending drawer"
                className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-neutral-200 bg-neutral-50 text-neutral-700 transition-colors hover:bg-neutral-100 hover:text-neutral-950 dark:border-[#262626] dark:bg-[#121212] dark:text-neutral-300 dark:hover:text-white lg:hidden"
              >
                <Search className="h-4 w-4" aria-hidden="true" />
              </button>
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-purple-600 text-xs font-semibold text-white">
                {user.initials}
              </span>
            </div>
          </div>

          <div
            role="tablist"
            aria-label="Moments feed tabs"
            className="mb-4 flex items-center gap-2"
          >
            {tabs.map((tab) => {
              const active = activeTab === tab;
              return (
                <button
                  key={tab}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setActiveTab(tab)}
                  className={`rounded-full px-4 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors ${
                    active
                      ? "bg-neutral-950 text-white dark:bg-white dark:text-black"
                      : "border border-neutral-200 text-neutral-600 hover:text-neutral-950 dark:border-[#262626] dark:text-neutral-400 dark:hover:text-white"
                  }`}
                >
                  {tab}
                </button>
              );
            })}
          </div>

          <div
            aria-label="Stories"
            className="mb-4 flex items-center gap-4 overflow-x-auto pb-2"
          >
            {stories.map((story) => (
              <div key={story.id} className="flex shrink-0 flex-col items-center gap-1.5">
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => setActiveStory(story)}
                    aria-label={`View story by ${story.label}`}
                    className={`flex h-14 w-14 items-center justify-center rounded-full border-2 p-0.5 transition-transform hover:scale-[1.03] ${
                      story.viewed
                        ? "border-neutral-300 dark:border-neutral-700"
                        : "border-neutral-950 dark:border-white"
                    }`}
                  >
                    <span className="flex h-full w-full items-center justify-center rounded-full bg-purple-600 text-xs font-bold text-white">
                      {story.initials}
                    </span>
                  </button>
                  {story.isOwn && (
                    <button
                      type="button"
                      onClick={() => setStoryCreatorOpen(true)}
                      aria-label="Add to My Story"
                      className="absolute -right-0.5 -bottom-0.5 flex h-5 w-5 items-center justify-center rounded-full border border-neutral-200 bg-white text-neutral-950 dark:border-[#262626] dark:bg-white dark:text-black"
                    >
                      <Plus className="h-3 w-3" aria-hidden="true" />
                    </button>
                  )}
                </div>
                <span className="text-[11px] text-neutral-600 dark:text-neutral-400">
                  {story.label}
                </span>
              </div>
            ))}
          </div>

          <form
            onSubmit={handlePostSubmit}
            className="mb-5 flex min-w-0 items-center gap-2 rounded-xl border border-neutral-200 bg-neutral-50 px-3 py-2.5 sm:gap-3 sm:px-3.5 dark:border-[#262626] dark:bg-[#121212]"
          >
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-purple-600 text-xs font-semibold text-white">
              {user.initials}
            </span>
            <input
              ref={composerInputRef}
              type="text"
              value={composerText}
              onChange={(event) => setComposerText(event.target.value)}
              placeholder="Share a moment..."
              aria-label="Share a moment"
              className="min-w-0 flex-1 bg-transparent text-sm text-neutral-950 placeholder:text-neutral-500 focus:outline-none dark:text-white"
            />
            <StatefulActionButton
              type="submit"
              variant="pill"
              state={postState}
              idleLabel="Post Moment"
              loadingLabel="Posting..."
              successLabel="Posted"
              errorLabel="Retry"
              ariaLabel="Post Moment"
              idleIcon={<Send className="h-3.5 w-3.5" aria-hidden="true" />}
              className="shrink-0"
            />
          </form>

          {selectedTopic && (
            <div className="mb-4 flex items-center justify-between rounded-lg border border-neutral-200 px-3 py-2 text-xs dark:border-[#262626]">
              <span className="text-neutral-600 dark:text-neutral-400">
                Filtering by topic:{" "}
                <strong className="text-neutral-950 dark:text-white">{selectedTopic}</strong>
              </span>
              <button
                type="button"
                onClick={() => setSelectedTopic(null)}
                className="font-medium text-neutral-950 hover:underline dark:text-white"
              >
                Clear
              </button>
            </div>
          )}

          <div className="space-y-4">
            {filteredMoments.length === 0 ? (
              <div className="rounded-xl border border-neutral-200 bg-neutral-50 p-6 text-center dark:border-[#262626] dark:bg-[#121212]">
                <p className="text-sm font-semibold text-neutral-950 dark:text-white">
                  No Moments match this filter
                </p>
                <p className="mt-1 text-xs text-neutral-500">
                  Clear your active topic or search filter, or share a fresh Moment above.
                </p>
                <div className="mt-4 flex flex-wrap justify-center gap-2">
                  {(searchQuery || selectedTopic || activeTab !== "For you") && (
                    <button
                      type="button"
                      onClick={() => {
                        setSearchQuery("");
                        setSelectedTopic(null);
                        setActiveTab("For you");
                      }}
                      className="rounded-full bg-neutral-950 px-4 py-1.5 text-xs font-semibold text-white dark:bg-white dark:text-black"
                    >
                      Clear filters
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => composerInputRef.current?.focus()}
                    className="rounded-full border border-neutral-200 px-4 py-1.5 text-xs font-semibold text-neutral-950 hover:bg-neutral-100 dark:border-[#262626] dark:text-white dark:hover:bg-[#191919]"
                  >
                    Write a Moment
                  </button>
                </div>
              </div>
            ) : (
              filteredMoments.map((moment) => (
              <article
                key={moment.id}
                className="min-w-0 overflow-hidden rounded-xl border border-neutral-200 bg-white p-4 dark:border-[#262626] dark:bg-[#121212]"
              >
                <div className="flex min-w-0 items-start gap-3">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-neutral-200 bg-neutral-100 text-xs font-semibold text-neutral-950 dark:border-[#262626] dark:bg-black dark:text-white">
                    {moment.authorInitials}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5 text-xs">
                      <span className="font-semibold text-neutral-950 dark:text-white">
                        {moment.authorName}
                      </span>
                      <span className="text-neutral-500">{moment.authorHandle}</span>
                      <span aria-hidden="true" className="text-neutral-500">
                        ·
                      </span>
                      <span className="text-neutral-500">{moment.timestamp}</span>
                      <span aria-hidden="true" className="text-neutral-500">
                        ·
                      </span>
                      <span className="text-neutral-500">{moment.topic}</span>
                    </div>

                    <button
                      type="button"
                      onClick={() => setSelectedMomentId(moment.id)}
                      aria-label={`Open moment by ${moment.authorName}`}
                      className="mt-2 block w-full min-w-0 text-left"
                    >
                      <p className="break-words [overflow-wrap:anywhere] text-sm leading-relaxed text-neutral-900 dark:text-neutral-100">
                        {moment.content}
                      </p>

                      {moment.imageUrl && !failedImages[moment.id] && (
                        <div className="mt-3 aspect-[16/10] w-full overflow-hidden rounded-xl border border-neutral-200 bg-neutral-100 dark:border-[#262626] dark:bg-black">
                          <img
                            src={moment.imageUrl}
                            alt={moment.imageAlt || "Moment attachment"}
                            width={800}
                            height={500}
                            loading="lazy"
                            decoding="async"
                            referrerPolicy="no-referrer"
                            onError={() =>
                              setFailedImages((prev) => ({ ...prev, [moment.id]: true }))
                            }
                            className="h-full w-full object-cover"
                          />
                        </div>
                      )}
                    </button>

                    <div className="mt-3 flex min-w-0 flex-wrap items-center justify-between gap-2 text-xs text-neutral-500 dark:text-neutral-400">
                      <div className="flex items-center gap-4 sm:gap-5">
                        <button
                          type="button"
                          onClick={() => setSelectedMomentId(moment.id)}
                          aria-label={`Reply to ${moment.authorName} (${moment.repliesCount})`}
                          className="inline-flex items-center gap-1.5 font-mono-tabular hover:text-neutral-950 dark:hover:text-white"
                        >
                          <MessageCircle className="h-4 w-4" aria-hidden="true" />
                          <span>{moment.repliesCount}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => onToggleRepost(moment.id)}
                          aria-label={`Repost (${moment.repostsCount})`}
                          aria-pressed={Boolean(moment.reposted)}
                          className={`inline-flex items-center gap-1.5 font-mono-tabular hover:text-neutral-950 dark:hover:text-white ${
                            moment.reposted ? "font-semibold text-neutral-950 dark:text-white" : ""
                          }`}
                        >
                          <Repeat2 className="h-4 w-4" aria-hidden="true" />
                          <span>{moment.repostsCount}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => onToggleLike(moment.id)}
                          aria-label={`Like (${moment.likesCount})`}
                          aria-pressed={Boolean(moment.liked)}
                          className={`niex-btn-choreo inline-flex items-center gap-1.5 rounded-full px-1.5 py-0.5 font-mono-tabular hover:text-neutral-950 active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-950 dark:hover:text-white dark:focus-visible:outline-white ${
                            moment.liked
                              ? "font-semibold text-neutral-950 dark:text-white"
                              : ""
                          }`}
                        >
                          <Heart
                            className={`niex-morph-icon h-4 w-4 ${
                              moment.liked
                                ? "scale-110 fill-current opacity-100"
                                : "scale-100 opacity-80"
                            }`}
                            aria-hidden="true"
                          />
                          <span>{moment.likesCount}</span>
                        </button>
                      </div>

                      <div className="flex items-center gap-3">
                        <button
                          type="button"
                          onClick={() => onToggleBookmark(moment.id)}
                          aria-label="Bookmark moment"
                          aria-pressed={Boolean(moment.bookmarked)}
                          className={`niex-btn-choreo rounded-full p-1 hover:text-neutral-950 active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-950 dark:hover:text-white dark:focus-visible:outline-white ${
                            moment.bookmarked
                              ? "text-neutral-950 dark:text-white"
                              : ""
                          }`}
                        >
                          <Bookmark
                            className={`niex-morph-icon h-4 w-4 ${
                              moment.bookmarked
                                ? "scale-110 fill-current opacity-100"
                                : "scale-100 opacity-80"
                            }`}
                            aria-hidden="true"
                          />
                        </button>
                        <button
                          type="button"
                          onClick={() => setSelectedMomentId(moment.id)}
                          aria-label="Open moment details"
                          className="hover:text-neutral-950 dark:hover:text-white"
                        >
                          <Share className="h-4 w-4" aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </article>
            ))
            )}
          </div>
        </div>
      </section>

      <aside
        aria-label="Moments discovery sidebar"
        className="hidden min-h-0 space-y-4 overflow-y-auto bg-white p-4 dark:bg-black lg:block"
      >
        <div className="relative">
          <Search
            className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-neutral-500"
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchQuery}
            onChange={(event) => setSearchQuery(event.target.value)}
            placeholder="Search Moments"
            aria-label="Search Moments"
            className="w-full rounded-full border border-neutral-200 bg-neutral-50 py-2 pr-4 pl-9 text-sm text-neutral-950 placeholder:text-neutral-500 focus:border-neutral-950 focus:outline-none dark:border-[#262626] dark:bg-[#121212] dark:text-white"
          />
        </div>

        <div className="rounded-xl border border-neutral-200 bg-white p-4 dark:border-[#262626] dark:bg-[#121212]">
          <h2 className="font-display text-sm font-bold text-neutral-950 dark:text-white">
            Trending
          </h2>
          <ul className="mt-3 space-y-3">
            {trending.map((item) => (
              <li key={item.id}>
                <button
                  type="button"
                  onClick={() =>
                    setSelectedTopic((prev) =>
                      prev === item.title ? null : item.title
                    )
                  }
                  className="block w-full text-left"
                >
                  <p className="text-[11px] text-neutral-500">{item.category}</p>
                  <p className="text-sm font-semibold text-neutral-950 hover:underline dark:text-white">
                    {item.title}
                  </p>
                </button>
              </li>
            ))}
          </ul>
        </div>

        <div className="rounded-xl border border-neutral-200 bg-white p-4 dark:border-[#262626] dark:bg-[#121212]">
          <h2 className="font-display text-sm font-bold text-neutral-950 dark:text-white">
            Topics
          </h2>
          <div className="mt-3 flex flex-wrap gap-2">
            {topics.map((topic) => {
              const active = selectedTopic === topic;
              return (
                <button
                  key={topic}
                  type="button"
                  onClick={() =>
                    setSelectedTopic((prev) => (prev === topic ? null : topic))
                  }
                  aria-pressed={active}
                  className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
                    active
                      ? "border-neutral-950 bg-neutral-950 text-white dark:border-white dark:bg-white dark:text-black"
                      : "border-neutral-200 text-neutral-700 hover:border-neutral-400 dark:border-[#262626] dark:text-neutral-300 dark:hover:border-neutral-600"
                  }`}
                >
                  {topic}
                </button>
              );
            })}
          </div>
        </div>

        <div className="rounded-xl border border-neutral-200 bg-white p-4 dark:border-[#262626] dark:bg-[#121212]">
          <h2 className="font-display text-sm font-bold text-neutral-950 dark:text-white">
            Who to follow
          </h2>
          <ul className="mt-3 space-y-3">
            {suggestedUsers.map((person) => (
              <li key={person.id} className="flex items-center justify-between gap-2">
                <div className="flex min-w-0 items-center gap-2.5">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-neutral-900 text-xs font-semibold text-white dark:bg-neutral-800">
                    {person.initials}
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-xs font-semibold text-neutral-950 dark:text-white">
                      {person.displayName}
                    </p>
                    <p className="truncate text-[11px] text-neutral-500">
                      {person.handle}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onToggleFollow(person.id)}
                  className={`shrink-0 rounded-full px-3.5 py-1 text-xs font-semibold transition-colors ${
                    person.following
                      ? "border border-neutral-200 text-neutral-700 dark:border-[#262626] dark:text-neutral-300"
                      : "bg-neutral-950 text-white dark:bg-white dark:text-black"
                  }`}
                >
                  {person.following ? "Following" : "Follow"}
                </button>
              </li>
            ))}
          </ul>
        </div>
      </aside>

      <PostDetailModal
        post={modalTarget}
        activeIdentityLabel={`${user.displayName} (@${user.handle})`}
        isProxyMode={false}
        onClose={() => setSelectedMomentId(null)}
        onToggleLike={onToggleLike}
        onToggleBookmark={onToggleBookmark}
        onAddReply={onAddReply}
        onReportPost={onReportPost}
      />

      {activeStory && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Story from ${activeStory.label}`}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
        >
          <div className="w-full max-w-sm rounded-xl border border-neutral-200 bg-white p-5 dark:border-[#262626] dark:bg-[#121212]">
            <div className="mb-3 flex items-center justify-between">
              <span className="text-xs font-semibold text-neutral-950 dark:text-white">
                {activeStory.label} · {activeStory.handle}
              </span>
              <button
                type="button"
                onClick={() => setActiveStory(null)}
                aria-label="Close story viewer"
                className="rounded-lg p-1 text-neutral-500 hover:bg-neutral-100 dark:hover:bg-neutral-800"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
            <p className="py-6 text-center text-base font-medium text-neutral-950 dark:text-white">
              {activeStory.previewText}
            </p>
          </div>
        </div>
      )}

      {storyCreatorOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Create story"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
        >
          <form
            onSubmit={handleStorySubmit}
            className="w-full max-w-sm rounded-xl border border-neutral-200 bg-white p-5 dark:border-[#262626] dark:bg-[#121212]"
          >
            <div className="mb-3 flex items-center justify-between">
              <h2 className="font-display text-base font-bold text-neutral-950 dark:text-white">
                Update My Story
              </h2>
              <button
                type="button"
                onClick={() => setStoryCreatorOpen(false)}
                aria-label="Close story creator"
                className="rounded-lg p-1 text-neutral-500 hover:bg-neutral-100 dark:hover:bg-neutral-800"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
            <textarea
              rows={3}
              value={storyDraft}
              onChange={(e) => setStoryDraft(e.target.value)}
              placeholder="What are you building or listening to right now?"
              aria-label="Story text"
              className="w-full rounded-lg border border-neutral-200 bg-neutral-50 p-3 text-sm text-neutral-950 focus:border-neutral-950 focus:outline-none dark:border-[#262626] dark:bg-black dark:text-white"
            />
            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setStoryCreatorOpen(false)}
                className="rounded-lg border border-neutral-200 px-3 py-1.5 text-xs font-medium text-neutral-700 dark:border-[#262626] dark:text-neutral-300"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-lg bg-neutral-950 px-4 py-1.5 text-xs font-semibold text-white dark:bg-white dark:text-black"
              >
                Share Story
              </button>
            </div>
          </form>
        </div>
      )}

      {searchDrawerOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Search Moments and Trending"
          onClick={(event) => {
            if (event.target === event.currentTarget) {
              setSearchDrawerOpen(false);
            }
          }}
          className="fixed inset-0 z-50 flex justify-end bg-black/75 lg:hidden"
        >
          <div className="flex h-full w-full max-w-sm flex-col overflow-y-auto border-l border-neutral-200 bg-white p-4 dark:border-[#262626] dark:bg-black">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="font-display text-base font-bold text-neutral-950 dark:text-white">
                Search &amp; Trending
              </h2>
              <button
                type="button"
                onClick={() => setSearchDrawerOpen(false)}
                aria-label="Close search and trending drawer"
                className="rounded-lg p-1.5 text-neutral-500 hover:bg-neutral-100 dark:hover:bg-[#121212]"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <div className="space-y-4">
              <div className="relative">
                <Search
                  className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-neutral-500"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(event) => setSearchQuery(event.target.value)}
                  placeholder="Search Moments"
                  aria-label="Mobile search Moments"
                  className="w-full rounded-full border border-neutral-200 bg-neutral-50 py-2 pr-4 pl-9 text-sm text-neutral-950 placeholder:text-neutral-500 focus:border-neutral-950 focus:outline-none dark:border-[#262626] dark:bg-[#121212] dark:text-white"
                />
              </div>

              <div className="rounded-xl border border-neutral-200 bg-white p-4 dark:border-[#262626] dark:bg-[#121212]">
                <h3 className="font-display text-sm font-bold text-neutral-950 dark:text-white">
                  Trending
                </h3>
                <ul className="mt-3 space-y-3">
                  {trending.map((item) => (
                    <li key={item.id}>
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedTopic((prev) =>
                            prev === item.title ? null : item.title
                          );
                          setSearchDrawerOpen(false);
                        }}
                        className="block w-full text-left"
                      >
                        <p className="text-[11px] text-neutral-500">{item.category}</p>
                        <p className="text-sm font-semibold text-neutral-950 hover:underline dark:text-white">
                          {item.title}
                        </p>
                      </button>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="rounded-xl border border-neutral-200 bg-white p-4 dark:border-[#262626] dark:bg-[#121212]">
                <h3 className="font-display text-sm font-bold text-neutral-950 dark:text-white">
                  Topics
                </h3>
                <div className="mt-3 flex flex-wrap gap-2">
                  {topics.map((topic) => {
                    const active = selectedTopic === topic;
                    return (
                      <button
                        key={topic}
                        type="button"
                        onClick={() => {
                          setSelectedTopic((prev) => (prev === topic ? null : topic));
                          setSearchDrawerOpen(false);
                        }}
                        aria-pressed={active}
                        className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
                          active
                            ? "border-neutral-950 bg-neutral-950 text-white dark:border-white dark:bg-white dark:text-black"
                            : "border-neutral-200 text-neutral-700 hover:border-neutral-400 dark:border-[#262626] dark:text-neutral-300 dark:hover:border-neutral-600"
                        }`}
                      >
                        {topic}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
