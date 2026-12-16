import React, { useEffect, useState } from "react";
import { Bookmark, Flag, Heart, MessageSquare, Send, Shield, X } from "lucide-react";
import type { PostReply } from "../types/niexcord";

export interface PostDetailTarget {
  id: string;
  sourceType: "Moment" | "DockPost";
  dockId?: string;
  title?: string;
  content: string;
  authorAlias: string;
  authorTag: string;
  isProxy: boolean;
  timestamp: string;
  likes: number;
  likedByMe?: boolean;
  bookmarkedByMe?: boolean;
  imageUrl?: string;
  imageAlt?: string;
  replies: PostReply[];
}

interface PostDetailModalProps {
  post: PostDetailTarget | null;
  activeIdentityLabel: string;
  isProxyMode: boolean;
  onClose: () => void;
  onToggleLike: (postId: string) => void;
  onToggleBookmark?: (postId: string) => void;
  onAddReply: (postId: string, content: string) => void;
  onReportPost?: (post: PostDetailTarget, reason: string) => void;
}

export const PostDetailModal: React.FC<PostDetailModalProps> = ({
  post,
  activeIdentityLabel,
  isProxyMode,
  onClose,
  onToggleLike,
  onToggleBookmark,
  onAddReply,
  onReportPost,
}) => {
  const [replyText, setReplyText] = useState("");
  const [reported, setReported] = useState(false);

  useEffect(() => {
    setReported(false);
  }, [post?.id]);

  useEffect(() => {
    if (!post) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [post, onClose]);

  if (!post) return null;

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    const trimmed = replyText.trim();
    if (!trimmed) return;
    onAddReply(post.id, trimmed);
    setReplyText("");
  };

  const handleReport = () => {
    if (!onReportPost || reported) return;
    onReportPost(post, "Flagged by member for Admin moderation review");
    setReported(true);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={post.title ? `Post details: ${post.title}` : "Post details"}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
    >
      <div className="flex max-h-[88vh] w-full max-w-2xl flex-col overflow-hidden rounded-xl border border-neutral-200 bg-white dark:border-[#262626] dark:bg-[#121212]">
        <div className="flex items-center justify-between border-b border-neutral-200 px-5 py-3.5 dark:border-[#262626]">
          <div className="flex items-center gap-2 text-xs text-neutral-600 dark:text-neutral-400">
            {post.isProxy && <Shield className="h-3.5 w-3.5" aria-hidden="true" />}
            <span className="font-semibold text-neutral-950 dark:text-white">
              {post.authorAlias}
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-mono-tabular">{post.authorTag}</span>
            <span aria-hidden="true">·</span>
            <span>{post.timestamp}</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close post details"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-neutral-500 transition-colors hover:bg-neutral-100 hover:text-neutral-950 dark:hover:bg-neutral-800 dark:hover:text-white"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-4">
          {post.title && (
            <h2 className="font-display text-lg font-semibold text-neutral-950 dark:text-white">
              {post.title}
            </h2>
          )}
          <p className="mt-2 text-sm leading-relaxed text-neutral-800 dark:text-neutral-200">
            {post.content}
          </p>

          {post.imageUrl && (
            <div className="mt-3 aspect-[16/10] w-full overflow-hidden rounded-lg border border-neutral-200 bg-neutral-100 dark:border-[#262626] dark:bg-black">
              <img
                src={post.imageUrl}
                alt={post.imageAlt || "Post media"}
                width={800}
                height={500}
                loading="lazy"
                decoding="async"
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover"
              />
            </div>
          )}

          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-y border-neutral-200 py-2.5 text-xs text-neutral-600 dark:border-[#262626] dark:text-neutral-400">
            <div className="flex items-center gap-4">
              <button
                type="button"
                onClick={() => onToggleLike(post.id)}
                aria-label={`Like post (${post.likes} likes)`}
                aria-pressed={Boolean(post.likedByMe)}
                className={`inline-flex items-center gap-1.5 font-mono-tabular transition-colors ${
                  post.likedByMe
                    ? "font-semibold text-neutral-950 dark:text-white"
                    : "hover:text-neutral-950 dark:hover:text-white"
                }`}
              >
                <Heart
                  className={`h-4 w-4 ${post.likedByMe ? "fill-current" : ""}`}
                  aria-hidden="true"
                />
                <span>{post.likes}</span>
              </button>
              <span className="inline-flex items-center gap-1.5 font-mono-tabular">
                <MessageSquare className="h-4 w-4" aria-hidden="true" />
                <span>{post.replies.length} replies</span>
              </span>
              {onToggleBookmark && (
                <button
                  type="button"
                  onClick={() => onToggleBookmark(post.id)}
                  aria-label="Bookmark post"
                  aria-pressed={Boolean(post.bookmarkedByMe)}
                  className="inline-flex items-center gap-1.5 hover:text-neutral-950 dark:hover:text-white"
                >
                  <Bookmark
                    className={`h-4 w-4 ${post.bookmarkedByMe ? "fill-current" : ""}`}
                    aria-hidden="true"
                  />
                  <span>{post.bookmarkedByMe ? "Saved" : "Save"}</span>
                </button>
              )}
            </div>

            {onReportPost && (
              <button
                type="button"
                onClick={handleReport}
                disabled={reported}
                aria-label="Report post to admin moderation queue"
                className="inline-flex items-center gap-1.5 text-xs font-medium text-neutral-500 transition-colors hover:text-red-500 disabled:text-amber-500"
              >
                <Flag className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{reported ? "Reported to Admin" : "Report post"}</span>
              </button>
            )}
          </div>

          <div className="mt-4 space-y-3">
            <h3 className="text-xs font-semibold text-neutral-500 dark:text-neutral-400">
              Threaded Replies
            </h3>
            {post.replies.length === 0 ? (
              <p className="py-4 text-xs text-neutral-500 dark:text-neutral-400">
                No replies yet. Start the thread below.
              </p>
            ) : (
              <ul className="space-y-3">
                {post.replies.map((reply) => (
                  <li
                    key={reply.id}
                    className="rounded-lg border border-neutral-200 bg-neutral-50 p-3 dark:border-[#262626] dark:bg-black"
                  >
                    <div className="flex items-center gap-2 text-xs text-neutral-500 dark:text-neutral-400">
                      <span className="font-semibold text-neutral-950 dark:text-white">
                        {reply.authorAlias}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono-tabular">{reply.authorHandle}</span>
                      <span aria-hidden="true">·</span>
                      <span>{reply.timestamp}</span>
                    </div>
                    <p className="mt-1.5 text-sm text-neutral-800 dark:text-neutral-200">
                      {reply.content}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        <form
          onSubmit={handleSubmit}
          className="border-t border-neutral-200 bg-neutral-50 px-5 py-3 dark:border-[#262626] dark:bg-black"
        >
          <div className="mb-2 flex items-center justify-between text-xs text-neutral-500 dark:text-neutral-400">
            <span>
              Replying as{" "}
              <strong className="text-neutral-950 dark:text-white">{activeIdentityLabel}</strong>
              {isProxyMode ? " (Alias-masked)" : ""}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <input
              type="text"
              value={replyText}
              onChange={(event) => setReplyText(event.target.value)}
              placeholder="Write a reply..."
              aria-label="Reply text"
              className="flex-1 rounded-lg border border-neutral-200 bg-white px-3 py-2 text-sm text-neutral-950 placeholder:text-neutral-500 focus:border-neutral-950 focus:outline-none dark:border-[#262626] dark:bg-[#121212] dark:text-white dark:focus:border-white"
            />
            <button
              type="submit"
              aria-label="Send reply"
              className="inline-flex items-center gap-1.5 rounded-lg bg-neutral-950 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-neutral-800 dark:bg-white dark:text-black dark:hover:bg-neutral-200"
            >
              <Send className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Reply</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
