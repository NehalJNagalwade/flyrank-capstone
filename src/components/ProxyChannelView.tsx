import React, { useState } from "react";
import { ArrowLeft, Hash, Heart, MessageSquare, Plus, Shield, Users } from "lucide-react";
import type { Dock, DockPost, ProxyIdentity } from "../types/niexcord";
import { PostDetailModal, type PostDetailTarget } from "./PostDetailModal";

interface ProxyChannelViewProps {
  dock: Dock;
  proxyIdentities: ProxyIdentity[];
  userHandle: string;
  userName: string;
  onBack: () => void;
  onToggleJoin: (dockId: string) => void;
  onCreatePost: (
    dockId: string,
    channelId: string,
    title: string,
    content: string,
    identity: ProxyIdentity | null
  ) => void;
  onTogglePostLike: (dockId: string, postId: string) => void;
  onAddReply: (
    dockId: string,
    postId: string,
    content: string,
    identity: ProxyIdentity | null
  ) => void;
  onReportPost: (post: PostDetailTarget, reason: string) => void;
}

export const ProxyChannelView: React.FC<ProxyChannelViewProps> = ({
  dock,
  proxyIdentities,
  userHandle,
  userName,
  onBack,
  onToggleJoin,
  onCreatePost,
  onTogglePostLike,
  onAddReply,
  onReportPost,
}) => {
  const [activeChannelId, setActiveChannelId] = useState<string>(
    dock.channels[0]?.id ?? ""
  );
  const [selectedProxy, setSelectedProxy] = useState<ProxyIdentity>(proxyIdentities[0]);
  const [postTitle, setPostTitle] = useState("");
  const [postContent, setPostContent] = useState("");
  const [composerOpen, setComposerOpen] = useState(false);
  const [selectedPostId, setSelectedPostId] = useState<string | null>(null);

  const activeChannel =
    dock.channels.find((ch) => ch.id === activeChannelId) ?? dock.channels[0];
  const channelPosts = dock.posts.filter((p) => p.channelId === activeChannel?.id);

  const selectedPost: DockPost | undefined = dock.posts.find(
    (p) => p.id === selectedPostId
  );

  const modalTarget: PostDetailTarget | null = selectedPost
    ? {
        id: selectedPost.id,
        sourceType: "DockPost",
        dockId: dock.id,
        title: selectedPost.title,
        content: selectedPost.content,
        authorAlias: selectedPost.authorAlias,
        authorTag: selectedPost.authorTag,
        isProxy: selectedPost.isProxy,
        timestamp: selectedPost.timestamp,
        likes: selectedPost.likes,
        likedByMe: selectedPost.likedByMe,
        replies: selectedPost.replies,
      }
    : null;

  const isProxyChannel = Boolean(activeChannel?.isProxyEnabled);
  const activeIdentityLabel = isProxyChannel
    ? `${selectedProxy.alias} (${selectedProxy.tag})`
    : `${userName} (@${userHandle})`;

  const handlePublish = (event: React.FormEvent) => {
    event.preventDefault();
    if (!activeChannel || !postTitle.trim() || !postContent.trim()) return;
    onCreatePost(
      dock.id,
      activeChannel.id,
      postTitle.trim(),
      postContent.trim(),
      isProxyChannel ? selectedProxy : null
    );
    setPostTitle("");
    setPostContent("");
    setComposerOpen(false);
  };

  return (
    <div className="flex h-full flex-col">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-neutral-200 px-5 py-3.5 dark:border-[#262626]">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            aria-label="Back to Docks directory"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-neutral-200 text-neutral-700 hover:bg-neutral-100 dark:border-[#262626] dark:text-neutral-300 dark:hover:bg-[#121212]"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          </button>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="font-display text-base font-bold text-neutral-950 dark:text-white">
                {dock.name}
              </h2>
              <span className="text-xs text-neutral-500">· {dock.category}</span>
            </div>
            <p className="text-xs text-neutral-500 dark:text-neutral-400">
              {dock.description}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1.5 font-mono-tabular text-xs text-neutral-500">
            <Users className="h-3.5 w-3.5" aria-hidden="true" />
            {dock.memberCount} members
          </span>
          <button
            type="button"
            onClick={() => onToggleJoin(dock.id)}
            aria-label={dock.joined ? `Leave ${dock.name}` : `Join ${dock.name}`}
            className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors ${
              dock.joined
                ? "border border-neutral-200 text-neutral-700 hover:bg-neutral-100 dark:border-[#262626] dark:text-neutral-300 dark:hover:bg-[#121212]"
                : "bg-neutral-950 text-white hover:bg-neutral-800 dark:bg-white dark:text-black dark:hover:bg-neutral-200"
            }`}
          >
            {dock.joined ? "Joined" : "Join Dock"}
          </button>
        </div>
      </div>

      <div className="grid min-h-0 flex-1 grid-cols-1 lg:grid-cols-[240px_1fr]">
        <div className="border-b border-neutral-200 p-4 dark:border-[#262626] lg:border-r lg:border-b-0">
          <p className="mb-2 text-xs font-semibold text-neutral-500 dark:text-neutral-400">
            Channels
          </p>
          <div className="space-y-1">
            {dock.channels.map((channel) => {
              const active = channel.id === activeChannel?.id;
              return (
                <button
                  key={channel.id}
                  type="button"
                  onClick={() => setActiveChannelId(channel.id)}
                  aria-current={active ? "true" : undefined}
                  className={`flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left text-sm transition-colors ${
                    active
                      ? "bg-neutral-100 font-semibold text-neutral-950 dark:bg-[#171717] dark:text-white"
                      : "text-neutral-600 hover:bg-neutral-100/70 dark:text-neutral-400 dark:hover:bg-[#121212]"
                  }`}
                >
                  <span className="flex items-center gap-2 truncate">
                    {channel.isProxyEnabled ? (
                      <Shield className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    ) : (
                      <Hash className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    )}
                    <span className="truncate">{channel.name}</span>
                  </span>
                  {channel.isProxyEnabled && (
                    <span className="text-[11px] text-neutral-500">Proxy</span>
                  )}
                </button>
              );
            })}
          </div>

          {isProxyChannel && (
            <div className="mt-5 border-t border-neutral-200 pt-4 dark:border-[#262626]">
              <label
                htmlFor="proxy-identity-select"
                className="block text-xs font-semibold text-neutral-950 dark:text-white"
              >
                Active Proxy Mask
              </label>
              <p className="mt-0.5 text-[11px] text-neutral-500 dark:text-neutral-400">
                Your @{userHandle} handle stays hidden in this channel.
              </p>
              <select
                id="proxy-identity-select"
                value={selectedProxy.id}
                onChange={(event) => {
                  const found = proxyIdentities.find((p) => p.id === event.target.value);
                  if (found) setSelectedProxy(found);
                }}
                aria-label="Select proxy identity mask"
                className="mt-2 w-full rounded-lg border border-neutral-200 bg-white px-2.5 py-2 text-xs text-neutral-950 focus:border-neutral-950 focus:outline-none dark:border-[#262626] dark:bg-[#121212] dark:text-white"
              >
                {proxyIdentities.map((identity) => (
                  <option key={identity.id} value={identity.id}>
                    {identity.alias} · {identity.tag}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>

        <div className="flex min-h-0 flex-col overflow-y-auto p-5">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-display text-base font-semibold text-neutral-950 dark:text-white">
                  #{activeChannel?.name}
                </h3>
                {isProxyChannel && (
                  <span className="inline-flex items-center gap-1 text-xs text-neutral-500">
                    <Shield className="h-3.5 w-3.5" aria-hidden="true" />
                    Proxy Channel
                  </span>
                )}
              </div>
              <p className="text-xs text-neutral-500 dark:text-neutral-400">
                {activeChannel?.description}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setComposerOpen((prev) => !prev)}
              aria-label="New channel post"
              className="inline-flex items-center gap-1.5 rounded-lg bg-neutral-950 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-neutral-800 dark:bg-white dark:text-black dark:hover:bg-neutral-200"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>New post</span>
            </button>
          </div>

          {composerOpen && (
            <form
              onSubmit={handlePublish}
              className="mb-5 rounded-xl border border-neutral-200 bg-neutral-50 p-4 dark:border-[#262626] dark:bg-[#121212]"
            >
              <div className="mb-2 text-xs text-neutral-500 dark:text-neutral-400">
                Posting as{" "}
                <strong className="text-neutral-950 dark:text-white">
                  {activeIdentityLabel}
                </strong>
              </div>
              <input
                type="text"
                value={postTitle}
                onChange={(event) => setPostTitle(event.target.value)}
                placeholder="Post title..."
                aria-label="New post title"
                className="mb-2.5 w-full rounded-lg border border-neutral-200 bg-white px-3 py-2 text-sm text-neutral-950 focus:border-neutral-950 focus:outline-none dark:border-[#262626] dark:bg-black dark:text-white"
              />
              <textarea
                rows={3}
                value={postContent}
                onChange={(event) => setPostContent(event.target.value)}
                placeholder="Share an update, question, or critique..."
                aria-label="New post content"
                className="w-full rounded-lg border border-neutral-200 bg-white px-3 py-2 text-sm text-neutral-950 focus:border-neutral-950 focus:outline-none dark:border-[#262626] dark:bg-black dark:text-white"
              />
              <div className="mt-3 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setComposerOpen(false)}
                  className="rounded-lg border border-neutral-200 px-3 py-1.5 text-xs font-medium text-neutral-700 hover:bg-neutral-100 dark:border-[#262626] dark:text-neutral-300 dark:hover:bg-neutral-900"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-neutral-950 px-4 py-1.5 text-xs font-semibold text-white hover:bg-neutral-800 dark:bg-white dark:text-black dark:hover:bg-neutral-200"
                >
                  Publish
                </button>
              </div>
            </form>
          )}

          {channelPosts.length === 0 ? (
            <div className="rounded-xl border border-neutral-200 bg-neutral-50 p-8 text-center dark:border-[#262626] dark:bg-[#121212]">
              <p className="text-sm font-medium text-neutral-950 dark:text-white">
                No posts in #{activeChannel?.name} yet
              </p>
              <p className="mt-1 text-xs text-neutral-500">
                Start the conversation using your {isProxyChannel ? "Proxy mask" : "profile"}.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {channelPosts.map((post) => (
                <article
                  key={post.id}
                  className="rounded-xl border border-neutral-200 bg-white p-4 transition-colors hover:border-neutral-400 dark:border-[#262626] dark:bg-[#121212] dark:hover:border-neutral-600"
                >
                  <button
                    type="button"
                    onClick={() => setSelectedPostId(post.id)}
                    aria-label={`Open post details: ${post.title}`}
                    className="block w-full text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-950 dark:focus-visible:outline-white"
                  >
                    <div className="flex items-center gap-2 text-xs text-neutral-500 dark:text-neutral-400">
                      {post.isProxy && <Shield className="h-3.5 w-3.5" aria-hidden="true" />}
                      <span className="font-semibold text-neutral-950 dark:text-white">
                        {post.authorAlias}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono-tabular">{post.authorTag}</span>
                      <span aria-hidden="true">·</span>
                      <span>{post.timestamp}</span>
                    </div>
                    <h4 className="mt-2 font-display text-base font-semibold text-neutral-950 dark:text-white">
                      {post.title}
                    </h4>
                    <p className="mt-1.5 line-clamp-2 text-sm text-neutral-600 dark:text-neutral-300">
                      {post.content}
                    </p>
                  </button>

                  <div className="mt-3 flex items-center gap-4 text-xs text-neutral-500 dark:text-neutral-400">
                    <button
                      type="button"
                      onClick={() => onTogglePostLike(dock.id, post.id)}
                      aria-label={`Like ${post.title}`}
                      className={`inline-flex items-center gap-1.5 font-mono-tabular transition-colors hover:text-neutral-950 dark:hover:text-white ${
                        post.likedByMe ? "font-semibold text-neutral-950 dark:text-white" : ""
                      }`}
                    >
                      <Heart
                        className={`h-3.5 w-3.5 ${post.likedByMe ? "fill-current" : ""}`}
                        aria-hidden="true"
                      />
                      <span>{post.likes}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setSelectedPostId(post.id)}
                      aria-label={`View ${post.replies.length} replies on ${post.title}`}
                      className="inline-flex items-center gap-1.5 font-mono-tabular transition-colors hover:text-neutral-950 dark:hover:text-white"
                    >
                      <MessageSquare className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{post.replies.length} replies</span>
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      </div>

      <PostDetailModal
        post={modalTarget}
        activeIdentityLabel={activeIdentityLabel}
        isProxyMode={isProxyChannel}
        onClose={() => setSelectedPostId(null)}
        onToggleLike={(postId) => onTogglePostLike(dock.id, postId)}
        onAddReply={(postId, content) =>
          onAddReply(dock.id, postId, content, isProxyChannel ? selectedProxy : null)
        }
        onReportPost={onReportPost}
      />
    </div>
  );
};
