import React, { useState } from "react";
import {
  Aperture,
  Bell,
  CalendarCheck2,
  ChevronDown,
  ChevronUp,
  HardDrive,
  MessageCircle,
  Settings,
  ShieldAlert,
  ShieldCheck,
  Users,
  Video,
} from "lucide-react";
import type { NotificationItem, RoutePath, ThemeMode, UserProfile } from "../types/niexcord";
import { NiexAIEmblem, NiexLogo } from "./NiexLogo";
import { ThemeToggle } from "./ThemeToggle";

interface SidebarProps {
  currentRoute: RoutePath;
  onNavigate: (route: RoutePath) => void;
  user: UserProfile;
  theme: ThemeMode;
  onToggleTheme: () => void;
  notifications: NotificationItem[];
}

interface NavItemConfig {
  label: string;
  route: RoutePath;
  icon: React.ReactNode;
}

export const Sidebar: React.FC<SidebarProps> = ({
  currentRoute,
  onNavigate,
  user,
  theme,
  onToggleTheme,
  notifications,
}) => {
  const [moreExpanded, setMoreExpanded] = useState(true);
  const unreadCount = notifications.filter((item) => !item.read).length;

  const primaryItems: NavItemConfig[] = [
    { label: "Chats", route: "/chats", icon: <MessageCircle className="h-4 w-4" aria-hidden="true" /> },
    { label: "Docks", route: "/docks", icon: <Users className="h-4 w-4" aria-hidden="true" /> },
    { label: "Moments", route: "/moments", icon: <Aperture className="h-4 w-4" aria-hidden="true" /> },
    {
      label: "Workspace",
      route: "/workspace",
      icon: <CalendarCheck2 className="h-4 w-4" aria-hidden="true" />,
    },
    { label: "Meetings", route: "/meetings", icon: <Video className="h-4 w-4" aria-hidden="true" /> },
    { label: "Niex AI", route: "/niex-ai", icon: <NiexAIEmblem size={16} /> },
  ];

  const moreItems: NavItemConfig[] = [
    { label: "Drive", route: "/drive", icon: <HardDrive className="h-4 w-4" aria-hidden="true" /> },
    { label: "Premium", route: "/premium", icon: <ShieldCheck className="h-4 w-4" aria-hidden="true" /> },
    { label: "Settings", route: "/settings", icon: <Settings className="h-4 w-4" aria-hidden="true" /> },
  ];

  if (user.role === "admin") {
    moreItems.push({
      label: "Admin",
      route: "/admin",
      icon: <ShieldAlert className="h-4 w-4" aria-hidden="true" />,
    });
  }

  return (
    <aside
      aria-label="Primary sidebar"
      className="relative hidden w-[232px] shrink-0 flex-col justify-between border-r border-neutral-200 bg-white px-3 py-4 dark:border-[#262626] dark:bg-black md:flex"
    >
      <div className="flex flex-col gap-1">
        <div className="mb-3 flex items-center justify-between px-2">
          <button
            type="button"
            onClick={() => onNavigate("/chats")}
            aria-label="Niexcord home"
            className="flex items-center gap-2.5 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-950 dark:focus-visible:outline-white"
          >
            <NiexLogo size={26} />
            <span className="font-display text-base font-bold tracking-tight text-neutral-950 dark:text-white">
              Niexcord
            </span>
          </button>
          <ThemeToggle theme={theme} onToggle={onToggleTheme} />
        </div>

        <nav aria-label="Main navigation" className="flex flex-col gap-0.5">
          {primaryItems.map((item) => {
            const active = currentRoute === item.route;
            return (
              <button
                key={item.route}
                type="button"
                onClick={() => onNavigate(item.route)}
                aria-current={active ? "page" : undefined}
                aria-label={`Navigate to ${item.label}`}
                className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium whitespace-nowrap transition-colors ${
                  active
                    ? "bg-neutral-100 text-neutral-950 dark:bg-[#171717] dark:text-white"
                    : "text-neutral-600 hover:bg-neutral-100/70 hover:text-neutral-950 dark:text-neutral-400 dark:hover:bg-[#121212] dark:hover:text-white"
                }`}
              >
                {item.icon}
                <span>{item.label}</span>
              </button>
            );
          })}

          <button
            type="button"
            onClick={() => onNavigate("/notifications")}
            aria-current={currentRoute === "/notifications" ? "page" : undefined}
            aria-label={`Navigate to Notifications${unreadCount > 0 ? ` (${unreadCount} unread)` : ""}`}
            className={`flex items-center justify-between rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
              currentRoute === "/notifications"
                ? "bg-neutral-100 text-neutral-950 dark:bg-[#171717] dark:text-white"
                : "text-neutral-600 hover:bg-neutral-100/70 hover:text-neutral-950 dark:text-neutral-400 dark:hover:bg-[#121212] dark:hover:text-white"
            }`}
          >
            <span className="flex items-center gap-3 whitespace-nowrap">
              <Bell className="h-4 w-4" aria-hidden="true" />
              <span>Notifications</span>
            </span>
            {unreadCount > 0 && (
              <span className="font-mono-tabular text-xs font-semibold text-neutral-950 dark:text-white">
                {unreadCount}
              </span>
            )}
          </button>
        </nav>

        <div className="mt-3 border-t border-neutral-200 pt-3 dark:border-[#262626]">
          <button
            type="button"
            onClick={() => setMoreExpanded((prev) => !prev)}
            aria-expanded={moreExpanded}
            aria-label="Toggle more navigation options"
            className="flex w-full items-center justify-between px-3 py-1.5 text-xs font-medium text-neutral-500 transition-colors hover:text-neutral-950 dark:text-neutral-500 dark:hover:text-neutral-200"
          >
            <span>More</span>
            {moreExpanded ? (
              <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
            )}
          </button>

          {moreExpanded && (
            <nav aria-label="More navigation" className="mt-1 flex flex-col gap-0.5">
              {moreItems.map((item) => {
                const active = currentRoute === item.route;
                return (
                  <button
                    key={item.route}
                    type="button"
                    onClick={() => onNavigate(item.route)}
                    aria-current={active ? "page" : undefined}
                    aria-label={`Navigate to ${item.label}`}
                    className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium whitespace-nowrap transition-colors ${
                      active
                        ? "bg-neutral-100 text-neutral-950 dark:bg-[#171717] dark:text-white"
                        : "text-neutral-600 hover:bg-neutral-100/70 hover:text-neutral-950 dark:text-neutral-400 dark:hover:bg-[#121212] dark:hover:text-white"
                    }`}
                  >
                    {item.icon}
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>
          )}
        </div>
      </div>

      <div className="flex flex-col gap-2 border-t border-neutral-200 pt-3 dark:border-[#262626]">
        <button
          type="button"
          onClick={() => onNavigate("/settings")}
          aria-label="Open account settings"
          className="flex items-center gap-2.5 rounded-lg px-2 py-2 text-left transition-colors hover:bg-neutral-100 dark:hover:bg-[#121212]"
        >
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-purple-600 text-xs font-semibold text-white">
            {user.initials}
          </span>
          <span className="min-w-0 flex-1">
            <span className="block truncate text-sm font-medium text-neutral-950 dark:text-white">
              {user.role === "admin" ? "Admin" : "You"}
            </span>
            <span className="block truncate text-xs text-neutral-500 dark:text-neutral-400">
              @{user.handle}
            </span>
          </span>
        </button>
        <p className="px-2 text-[11px] text-neutral-500 dark:text-neutral-500">
          © 2026 Nehal Nagalwade
        </p>
      </div>
    </aside>
  );
};
