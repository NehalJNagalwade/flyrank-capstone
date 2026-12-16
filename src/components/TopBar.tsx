import React from "react";
import { Bell, Menu } from "lucide-react";
import type { NotificationItem, RoutePath, ThemeMode, UserProfile } from "../types/niexcord";
import { NiexLogo } from "./NiexLogo";
import { ThemeToggle } from "./ThemeToggle";

interface TopBarProps {
  currentRoute: RoutePath;
  onNavigate: (route: RoutePath) => void;
  user: UserProfile;
  theme: ThemeMode;
  onToggleTheme: () => void;
  notifications: NotificationItem[];
  onOpenMobileMenu: () => void;
}

const ROUTE_LABELS: Record<RoutePath, string> = {
  "/login": "Sign in",
  "/chats": "Chats",
  "/docks": "Docks",
  "/moments": "Moments",
  "/workspace": "Workspace",
  "/meetings": "Meetings",
  "/niex-ai": "Niex AI",
  "/motion-lab": "Motion Lab",
  "/3d-lab": "3D Lab",
  "/hero": "Signature Hero",
  "/drive": "Drive",
  "/premium": "Premium",
  "/notifications": "Notifications",
  "/settings": "Settings",
  "/admin": "Admin",
  "/health": "Health",
};

export const TopBar: React.FC<TopBarProps> = ({
  currentRoute,
  onNavigate,
  user,
  theme,
  onToggleTheme,
  notifications,
  onOpenMobileMenu,
}) => {
  const unreadCount = notifications.filter((item) => !item.read).length;

  return (
    <header
      aria-label="Top application bar"
      className="flex h-12 shrink-0 items-center justify-between gap-4 border-b border-neutral-200 bg-white px-3 dark:border-[#262626] dark:bg-black md:px-5"
    >
      <div className="flex min-w-0 items-center gap-2.5">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label="Open navigation menu"
          className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-neutral-700 hover:bg-neutral-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-950 dark:text-neutral-300 dark:hover:bg-[#121212] dark:focus-visible:outline-white md:hidden"
        >
          <Menu className="h-5 w-5" aria-hidden="true" />
        </button>

        <div className="flex items-center gap-2 md:hidden">
          <NiexLogo size={22} />
          <span className="font-display text-sm font-bold whitespace-nowrap text-neutral-950 dark:text-white">
            Niexcord
          </span>
        </div>

        <span className="hidden truncate font-display text-sm font-semibold whitespace-nowrap text-neutral-950 dark:text-white md:inline">
          {ROUTE_LABELS[currentRoute]}
        </span>
      </div>

      <div className="flex shrink-0 items-center gap-2">
        <button
          type="button"
          onClick={() => onNavigate("/notifications")}
          aria-current={currentRoute === "/notifications" ? "page" : undefined}
          aria-label={`Navigate to Notifications${unreadCount > 0 ? ` (${unreadCount} unread)` : ""}`}
          className={`relative inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-950 dark:focus-visible:outline-white ${
            currentRoute === "/notifications"
              ? "border-neutral-950 bg-neutral-100 text-neutral-950 dark:border-white dark:bg-[#171717] dark:text-white"
              : "border-neutral-200 bg-white text-neutral-700 hover:bg-neutral-100 hover:text-neutral-950 dark:border-[#262626] dark:bg-[#121212] dark:text-neutral-300 dark:hover:bg-neutral-900 dark:hover:text-white"
          }`}
        >
          <Bell className="h-4 w-4" aria-hidden="true" />
          {unreadCount > 0 && (
            <span
              aria-hidden="true"
              className="absolute -top-1 -right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-600 px-1 font-mono-tabular text-[10px] font-bold text-white"
            >
              {unreadCount > 9 ? "9+" : unreadCount}
            </span>
          )}
        </button>

        <ThemeToggle theme={theme} onToggle={onToggleTheme} />

        <button
          type="button"
          onClick={() => onNavigate("/settings")}
          aria-label="Open profile settings"
          className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-purple-600 text-xs font-semibold text-white transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-950 dark:focus-visible:outline-white"
        >
          {user.initials}
        </button>
      </div>
    </header>
  );
};
