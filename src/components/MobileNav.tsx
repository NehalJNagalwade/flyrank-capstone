import React, { useState } from "react";
import {
  Aperture,
  Bell,
  CalendarCheck2,
  HardDrive,
  Menu,
  MessageCircle,
  Settings,
  ShieldAlert,
  ShieldCheck,
  Users,
  Video,
  X,
} from "lucide-react";
import type { RoutePath, ThemeMode, UserProfile } from "../types/niexcord";
import { NiexAIEmblem, NiexLogo } from "./NiexLogo";
import { ThemeToggle } from "./ThemeToggle";

interface MobileNavProps {
  currentRoute: RoutePath;
  onNavigate: (route: RoutePath) => void;
  user: UserProfile;
  theme: ThemeMode;
  onToggleTheme: () => void;
}

export const MobileNav: React.FC<MobileNavProps> = ({
  currentRoute,
  onNavigate,
  user,
  theme,
  onToggleTheme,
}) => {
  const [drawerOpen, setDrawerOpen] = useState(false);

  const bottomTabs: { label: string; route: RoutePath; icon: React.ReactNode }[] = [
    { label: "Chats", route: "/chats", icon: <MessageCircle className="h-4 w-4" aria-hidden="true" /> },
    { label: "Docks", route: "/docks", icon: <Users className="h-4 w-4" aria-hidden="true" /> },
    { label: "Moments", route: "/moments", icon: <Aperture className="h-4 w-4" aria-hidden="true" /> },
    { label: "Niex AI", route: "/niex-ai", icon: <NiexAIEmblem size={16} /> },
    { label: "Workspace", route: "/workspace", icon: <CalendarCheck2 className="h-4 w-4" aria-hidden="true" /> },
  ];

  const allRoutes: { label: string; route: RoutePath; icon: React.ReactNode }[] = [
    ...bottomTabs,
    { label: "Meetings", route: "/meetings", icon: <Video className="h-4 w-4" aria-hidden="true" /> },
    { label: "Notifications", route: "/notifications", icon: <Bell className="h-4 w-4" aria-hidden="true" /> },
    { label: "Drive", route: "/drive", icon: <HardDrive className="h-4 w-4" aria-hidden="true" /> },
    { label: "Premium", route: "/premium", icon: <ShieldCheck className="h-4 w-4" aria-hidden="true" /> },
    { label: "Settings", route: "/settings", icon: <Settings className="h-4 w-4" aria-hidden="true" /> },
  ];

  if (user.role === "admin") {
    allRoutes.push({
      label: "Admin",
      route: "/admin",
      icon: <ShieldAlert className="h-4 w-4" aria-hidden="true" />,
    });
  }

  return (
    <>
      <header className="flex h-12 shrink-0 items-center justify-between border-b border-neutral-200 bg-white px-3 dark:border-[#262626] dark:bg-black md:hidden">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            aria-label="Open navigation menu"
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-neutral-700 hover:bg-neutral-100 dark:text-neutral-300 dark:hover:bg-[#121212]"
          >
            <Menu className="h-5 w-5" aria-hidden="true" />
          </button>
          <NiexLogo size={22} />
          <span className="font-display text-sm font-bold text-neutral-950 dark:text-white">
            Niexcord
          </span>
        </div>
        <ThemeToggle theme={theme} onToggle={onToggleTheme} />
      </header>

      {drawerOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Mobile navigation drawer"
          className="fixed inset-0 z-50 flex md:hidden"
        >
          <div
            className="fixed inset-0 bg-black/70"
            onClick={() => setDrawerOpen(false)}
            aria-hidden="true"
          />
          <div className="relative z-10 flex w-72 max-w-[85vw] flex-col justify-between border-r border-neutral-200 bg-white p-4 dark:border-[#262626] dark:bg-black">
            <div>
              <div className="mb-4 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <NiexLogo size={24} />
                  <span className="font-display text-base font-bold text-neutral-950 dark:text-white">
                    Niexcord
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setDrawerOpen(false)}
                  aria-label="Close navigation menu"
                  className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-neutral-600 hover:bg-neutral-100 dark:text-neutral-400 dark:hover:bg-[#121212]"
                >
                  <X className="h-5 w-5" aria-hidden="true" />
                </button>
              </div>
              <nav aria-label="Mobile routes" className="flex flex-col gap-1">
                {allRoutes.map((item) => {
                  const active = currentRoute === item.route;
                  return (
                    <button
                      key={item.route}
                      type="button"
                      onClick={() => {
                        onNavigate(item.route);
                        setDrawerOpen(false);
                      }}
                      aria-current={active ? "page" : undefined}
                      className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium ${
                        active
                          ? "bg-neutral-100 text-neutral-950 dark:bg-[#171717] dark:text-white"
                          : "text-neutral-600 hover:bg-neutral-100 dark:text-neutral-400 dark:hover:bg-[#121212]"
                      }`}
                    >
                      {item.icon}
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </nav>
            </div>
            <div className="border-t border-neutral-200 pt-3 dark:border-[#262626]">
              <div className="flex items-center gap-2.5">
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-purple-600 text-xs font-semibold text-white">
                  {user.initials}
                </span>
                <div>
                  <p className="text-sm font-medium text-neutral-950 dark:text-white">
                    {user.displayName}
                  </p>
                  <p className="text-xs text-neutral-500">@{user.handle}</p>
                </div>
              </div>
              <p className="mt-2 text-[11px] text-neutral-500">© 2026 Nehal Nagalwade</p>
            </div>
          </div>
        </div>
      )}

      <nav
        aria-label="Mobile bottom navigation"
        className="fixed right-0 bottom-0 left-0 z-30 flex h-13 items-center justify-around border-t border-neutral-200 bg-white px-1 dark:border-[#262626] dark:bg-black md:hidden"
      >
        {bottomTabs.map((tab) => {
          const active = currentRoute === tab.route;
          return (
            <button
              key={tab.route}
              type="button"
              onClick={() => onNavigate(tab.route)}
              aria-current={active ? "page" : undefined}
              aria-label={tab.label}
              className={`flex flex-col items-center justify-center gap-0.5 px-2 py-1 text-[11px] font-medium ${
                active
                  ? "text-neutral-950 dark:text-white"
                  : "text-neutral-500 dark:text-neutral-400"
              }`}
            >
              {tab.icon}
              <span>{tab.label}</span>
            </button>
          );
        })}
      </nav>
    </>
  );
};
