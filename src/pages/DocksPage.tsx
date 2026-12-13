import React, { useState } from "react";
import { BadgeCheck, Globe, KeyRound, Plus, Search, Shield, Users, X } from "lucide-react";
import type {
  Dock,
  ProxyIdentity,
  RadioStation,
  RadioTrack,
  UserProfile,
} from "../types/niexcord";
import { NiexLogo } from "../components/NiexLogo";
import type { PostDetailTarget } from "../components/PostDetailModal";
import { ProxyChannelView } from "../components/ProxyChannelView";
import { RadioPlayer } from "../components/RadioPlayer";

interface DocksPageProps {
  user: UserProfile;
  docks: Dock[];
  proxyIdentities: ProxyIdentity[];
  stations: RadioStation[];
  tracks: RadioTrack[];
  activeStationId: string | null;
  isRadioPlaying: boolean;
  onSelectStation: (stationId: string) => void;
  onToggleRadioPlay: () => void;
  onToggleJoinDock: (dockId: string) => void;
  onCreateDock: (name: string, description: string, category: Dock["category"]) => void;
  onJoinByCode: (code: string) => boolean;
  onCreateDockPost: (
    dockId: string,
    channelId: string,
    title: string,
    content: string,
    identity: ProxyIdentity | null
  ) => void;
  onTogglePostLike: (dockId: string, postId: string) => void;
  onAddDockReply: (
    dockId: string,
    postId: string,
    content: string,
    identity: ProxyIdentity | null
  ) => void;
  onReportPost: (post: PostDetailTarget, reason: string) => void;
}

export const DocksPage: React.FC<DocksPageProps> = ({
  user,
  docks,
  proxyIdentities,
  stations,
  tracks,
  activeStationId,
  isRadioPlaying,
  onSelectStation,
  onToggleRadioPlay,
  onToggleJoinDock,
  onCreateDock,
  onJoinByCode,
  onCreateDockPost,
  onTogglePostLike,
  onAddDockReply,
  onReportPost,
}) => {
  const [scopeFilter, setScopeFilter] = useState<"Personal" | "Public">("Personal");
  const [dockSearch, setDockSearch] = useState("");
  const [selectedDockId, setSelectedDockId] = useState<string | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [joinOpen, setJoinOpen] = useState(false);

  const [newDockName, setNewDockName] = useState("");
  const [newDockDesc, setNewDockDesc] = useState("");
  const [newDockCategory, setNewDockCategory] = useState<Dock["category"]>("Community");
  const [inviteCodeInput, setInviteCodeInput] = useState("");
  const [joinFeedback, setJoinFeedback] = useState<string | null>(null);

  const joinedDocks = docks.filter((dock) => {
    const matchesJoined = scopeFilter === "Personal" ? dock.joined : true;
    const matchesSearch = dock.name.toLowerCase().includes(dockSearch.toLowerCase());
    return matchesJoined && matchesSearch;
  });

  const discoverDocks = docks.filter((d) => d.category !== "Official");
  const activeDock = docks.find((d) => d.id === selectedDockId) ?? null;

  const handleCreateSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    if (!newDockName.trim()) return;
    onCreateDock(
      newDockName.trim(),
      newDockDesc.trim() || "Independent community space on Niexcord.",
      newDockCategory
    );
    setNewDockName("");
    setNewDockDesc("");
    setCreateOpen(false);
  };

  const handleJoinSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    if (!inviteCodeInput.trim()) return;
    const ok = onJoinByCode(inviteCodeInput.trim());
    if (ok) {
      setInviteCodeInput("");
      setJoinFeedback(null);
      setJoinOpen(false);
    } else {
      setJoinFeedback("No dock found for that invite code. Try ACE-2026 or AI-ADDA.");
    }
  };

  return (
    <div className="grid h-full min-h-0 grid-cols-1 lg:grid-cols-[290px_1fr]">
      <section
        aria-label="Joined docks list"
        className="flex min-h-0 flex-col border-b border-neutral-200 bg-white p-4 dark:border-[#262626] dark:bg-black lg:border-r lg:border-b-0"
      >
        <div className="mb-3 flex items-center justify-between">
          <h1 className="font-display text-lg font-bold text-neutral-950 dark:text-white">
            Docks
          </h1>
          <button
            type="button"
            onClick={() => setCreateOpen(true)}
            aria-label="Create new dock"
            className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-neutral-950 text-white hover:bg-neutral-800 dark:bg-white dark:text-black dark:hover:bg-neutral-200"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div
          role="group"
          aria-label="Dock visibility filter"
          className="mb-3 grid grid-cols-2 gap-1 rounded-lg border border-neutral-200 bg-neutral-100 p-1 dark:border-[#262626] dark:bg-[#121212]"
        >
          <button
            type="button"
            onClick={() => setScopeFilter("Personal")}
            aria-pressed={scopeFilter === "Personal"}
            className={`inline-flex items-center justify-center gap-1.5 rounded-md py-1.5 text-xs font-medium transition-colors ${
              scopeFilter === "Personal"
                ? "bg-white text-neutral-950 shadow-xs dark:bg-[#262626] dark:text-white"
                : "text-neutral-600 hover:text-neutral-950 dark:text-neutral-400 dark:hover:text-white"
            }`}
          >
            <Users className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Personal</span>
          </button>
          <button
            type="button"
            onClick={() => setScopeFilter("Public")}
            aria-pressed={scopeFilter === "Public"}
            className={`inline-flex items-center justify-center gap-1.5 rounded-md py-1.5 text-xs font-medium transition-colors ${
              scopeFilter === "Public"
                ? "bg-white text-neutral-950 shadow-xs dark:bg-[#262626] dark:text-white"
                : "text-neutral-600 hover:text-neutral-950 dark:text-neutral-400 dark:hover:text-white"
            }`}
          >
            <Globe className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Public</span>
          </button>
        </div>

        <div className="relative mb-3">
          <Search
            className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-neutral-500"
            aria-hidden="true"
          />
          <input
            type="search"
            value={dockSearch}
            onChange={(event) => setDockSearch(event.target.value)}
            placeholder="Search your docks..."
            aria-label="Search your docks"
            className="w-full rounded-lg border border-neutral-200 bg-neutral-100 py-1.5 pr-3 pl-8 text-sm text-neutral-950 placeholder:text-neutral-500 focus:border-neutral-950 focus:outline-none dark:border-[#262626] dark:bg-[#121212] dark:text-white"
          />
        </div>

        <ul className="flex-1 space-y-2 overflow-y-auto">
          {joinedDocks.map((dock) => {
            const active = dock.id === selectedDockId;
            return (
              <li key={dock.id}>
                <button
                  type="button"
                  onClick={() => setSelectedDockId(dock.id)}
                  className={`flex w-full items-center gap-3 rounded-xl border p-2.5 text-left transition-colors ${
                    active
                      ? "border-neutral-950 bg-neutral-100 dark:border-white dark:bg-[#171717]"
                      : "border-neutral-200 bg-white hover:border-neutral-400 dark:border-[#262626] dark:bg-[#121212] dark:hover:border-neutral-600"
                  }`}
                >
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-neutral-200 bg-neutral-50 dark:border-[#262626] dark:bg-black">
                    {dock.verified ? (
                      <NiexLogo size={24} />
                    ) : (
                      <span className="font-display text-xs font-bold text-neutral-950 dark:text-white">
                        {dock.name.slice(0, 2).toUpperCase()}
                      </span>
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <span className="truncate text-sm font-semibold text-neutral-950 dark:text-white">
                        {dock.name}
                      </span>
                      {dock.verified && (
                        <BadgeCheck
                          className="h-3.5 w-3.5 shrink-0 text-sky-500"
                          aria-label="Verified dock"
                        />
                      )}
                    </div>
                    <p className="truncate text-xs text-neutral-500 dark:text-neutral-400">
                      {dock.unreadLabel ? `${dock.unreadLabel} · ${dock.lastActivity}` : `${dock.memberCount} members`}
                    </p>
                  </div>
                </button>
              </li>
            );
          })}
        </ul>
      </section>

      <section
        aria-label="Dock discovery and active channel"
        className="min-h-0 overflow-y-auto bg-white dark:bg-black"
      >
        {activeDock ? (
          <ProxyChannelView
            dock={activeDock}
            proxyIdentities={proxyIdentities}
            userHandle={user.handle}
            userName={user.displayName}
            onBack={() => setSelectedDockId(null)}
            onToggleJoin={onToggleJoinDock}
            onCreatePost={onCreateDockPost}
            onTogglePostLike={onTogglePostLike}
            onAddReply={onAddDockReply}
            onReportPost={onReportPost}
          />
        ) : (
          <div className="p-6 lg:p-8">
            <div className="mb-5">
              <h2 className="font-display text-2xl font-bold text-neutral-950 dark:text-white">
                Discover docks
              </h2>
              <p className="mt-1 text-sm text-neutral-500 dark:text-neutral-400">
                Active public docks with Proxy Channels you can inspect or join.
              </p>

              <div className="mt-4 flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => setCreateOpen(true)}
                  className="inline-flex items-center gap-2 rounded-full bg-neutral-950 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-neutral-800 dark:bg-white dark:text-black dark:hover:bg-neutral-200"
                >
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Create dock</span>
                </button>
                <button
                  type="button"
                  onClick={() => setJoinOpen(true)}
                  className="inline-flex items-center gap-2 rounded-full border border-neutral-200 bg-white px-4 py-2 text-xs font-semibold text-neutral-950 transition-colors hover:bg-neutral-100 dark:border-[#262626] dark:bg-[#121212] dark:text-white dark:hover:bg-[#191919]"
                >
                  <KeyRound className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Join dock</span>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
              {discoverDocks.map((dock) => (
                <article
                  key={dock.id}
                  className="flex flex-col justify-between rounded-xl border border-neutral-200 bg-white p-4 transition-colors hover:border-neutral-400 dark:border-[#262626] dark:bg-[#121212] dark:hover:border-neutral-600"
                >
                  <div>
                    <button
                      type="button"
                      onClick={() => setSelectedDockId(dock.id)}
                      aria-label={`Open ${dock.name} channels`}
                      className="flex w-full items-start gap-3 text-left"
                    >
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-neutral-200 bg-neutral-50 font-display text-xs font-bold text-neutral-950 dark:border-[#262626] dark:bg-black dark:text-white">
                        {dock.name.slice(0, 2).toUpperCase()}
                      </span>
                      <div className="min-w-0 flex-1">
                        <h3 className="truncate font-display text-sm font-bold text-neutral-950 dark:text-white">
                          {dock.name}
                        </h3>
                        <p className="font-mono-tabular text-xs text-neutral-500 dark:text-neutral-400">
                          {dock.memberCount} members
                        </p>
                      </div>
                    </button>
                    <p className="mt-3 line-clamp-2 text-xs leading-relaxed text-neutral-600 dark:text-neutral-300">
                      {dock.description}
                    </p>
                  </div>

                  <div className="mt-4 flex items-center justify-between border-t border-neutral-200 pt-3 text-xs dark:border-[#262626]">
                    <span className="inline-flex items-center gap-1.5 text-neutral-500 dark:text-neutral-400">
                      <Shield className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{dock.category} · Proxy ready</span>
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setSelectedDockId(dock.id)}
                        className="font-semibold text-neutral-950 hover:underline dark:text-white"
                      >
                        Open
                      </button>
                      <button
                        type="button"
                        onClick={() => onToggleJoinDock(dock.id)}
                        className="text-neutral-500 hover:text-neutral-950 dark:hover:text-white"
                      >
                        {dock.joined ? "Joined" : "Join"}
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>

            <RadioPlayer
              stations={stations}
              tracks={tracks}
              activeStationId={activeStationId}
              isPlaying={isRadioPlaying}
              onSelectStation={onSelectStation}
              onTogglePlay={onToggleRadioPlay}
            />
          </div>
        )}
      </section>

      {createOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Create a new dock"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
        >
          <form
            onSubmit={handleCreateSubmit}
            className="w-full max-w-md rounded-xl border border-neutral-200 bg-white p-5 dark:border-[#262626] dark:bg-[#121212]"
          >
            <div className="mb-4 flex items-center justify-between">
              <h2 className="font-display text-base font-bold text-neutral-950 dark:text-white">
                Create dock
              </h2>
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                aria-label="Close create dock modal"
                className="rounded-lg p-1 text-neutral-500 hover:bg-neutral-100 dark:hover:bg-neutral-800"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
            <div className="space-y-3">
              <div>
                <label
                  htmlFor="dock-name-input"
                  className="mb-1 block text-xs font-medium text-neutral-700 dark:text-neutral-300"
                >
                  Dock name
                </label>
                <input
                  id="dock-name-input"
                  type="text"
                  value={newDockName}
                  onChange={(e) => setNewDockName(e.target.value)}
                  placeholder="e.g., Systems Craft"
                  required
                  className="w-full rounded-lg border border-neutral-200 bg-neutral-50 px-3 py-2 text-sm text-neutral-950 focus:border-neutral-950 focus:outline-none dark:border-[#262626] dark:bg-black dark:text-white"
                />
              </div>
              <div>
                <label
                  htmlFor="dock-desc-input"
                  className="mb-1 block text-xs font-medium text-neutral-700 dark:text-neutral-300"
                >
                  Description
                </label>
                <textarea
                  id="dock-desc-input"
                  rows={2}
                  value={newDockDesc}
                  onChange={(e) => setNewDockDesc(e.target.value)}
                  placeholder="What do members discuss here?"
                  className="w-full rounded-lg border border-neutral-200 bg-neutral-50 px-3 py-2 text-sm text-neutral-950 focus:border-neutral-950 focus:outline-none dark:border-[#262626] dark:bg-black dark:text-white"
                />
              </div>
              <div>
                <label
                  htmlFor="dock-cat-select"
                  className="mb-1 block text-xs font-medium text-neutral-700 dark:text-neutral-300"
                >
                  Category
                </label>
                <select
                  id="dock-cat-select"
                  value={newDockCategory}
                  onChange={(e) => setNewDockCategory(e.target.value as Dock["category"])}
                  className="w-full rounded-lg border border-neutral-200 bg-neutral-50 px-3 py-2 text-sm text-neutral-950 dark:border-[#262626] dark:bg-black dark:text-white"
                >
                  <option value="Community">Community</option>
                  <option value="Public">Public</option>
                  <option value="Standard">Standard</option>
                </select>
              </div>
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                className="rounded-lg border border-neutral-200 px-3 py-1.5 text-xs font-medium text-neutral-700 dark:border-[#262626] dark:text-neutral-300"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-lg bg-neutral-950 px-4 py-1.5 text-xs font-semibold text-white dark:bg-white dark:text-black"
              >
                Create
              </button>
            </div>
          </form>
        </div>
      )}

      {joinOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Join a dock with invite code"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
        >
          <form
            onSubmit={handleJoinSubmit}
            className="w-full max-w-sm rounded-xl border border-neutral-200 bg-white p-5 dark:border-[#262626] dark:bg-[#121212]"
          >
            <div className="mb-4 flex items-center justify-between">
              <h2 className="font-display text-base font-bold text-neutral-950 dark:text-white">
                Join dock
              </h2>
              <button
                type="button"
                onClick={() => setJoinOpen(false)}
                aria-label="Close join dock modal"
                className="rounded-lg p-1 text-neutral-500 hover:bg-neutral-100 dark:hover:bg-neutral-800"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
            <label
              htmlFor="invite-code-input"
              className="mb-1 block text-xs font-medium text-neutral-700 dark:text-neutral-300"
            >
              Invite code (e.g., ACE-2026, AI-ADDA, TEL-03)
            </label>
            <input
              id="invite-code-input"
              type="text"
              value={inviteCodeInput}
              onChange={(e) => setInviteCodeInput(e.target.value)}
              placeholder="Enter invite code..."
              className="w-full rounded-lg border border-neutral-200 bg-neutral-50 px-3 py-2 font-mono-tabular text-sm text-neutral-950 focus:border-neutral-950 focus:outline-none dark:border-[#262626] dark:bg-black dark:text-white"
            />
            {joinFeedback && <p className="mt-2 text-xs text-red-500">{joinFeedback}</p>}
            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setJoinOpen(false)}
                className="rounded-lg border border-neutral-200 px-3 py-1.5 text-xs font-medium text-neutral-700 dark:border-[#262626] dark:text-neutral-300"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-lg bg-neutral-950 px-4 py-1.5 text-xs font-semibold text-white dark:bg-white dark:text-black"
              >
                Join
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
