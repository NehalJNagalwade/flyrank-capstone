import React, { useState } from "react";
import {
  Aperture,
  ArrowLeft,
  BadgeCheck,
  Bell,
  ChevronRight,
  HardDrive,
  HelpCircle,
  KeyRound,
  Laptop,
  Lock,
  LogOut,
  Mail,
  Palette,
  Search,
  Shield,
  ShieldCheck,
  Trash2,
  User,
  UserPlus,
} from "lucide-react";
import type { ThemeMode, UserProfile } from "../types/niexcord";
import { ThemeToggle } from "../components/ThemeToggle";
import { NiexAIEmblem } from "../components/NiexLogo";

interface SettingsPageProps {
  user: UserProfile;
  theme: ThemeMode;
  onToggleTheme: () => void;
  onLogout: () => void;
}

type SettingsCategory =
  | "Your account"
  | "Privacy"
  | "Notifications"
  | "Moments"
  | "Appearance"
  | "Stories"
  | "Storage"
  | "Niex AI"
  | "Help";

export const SettingsPage: React.FC<SettingsPageProps> = ({
  user,
  theme,
  onToggleTheme,
  onLogout,
}) => {
  const [activeCat, setActiveCat] = useState<SettingsCategory>("Your account");
  const [mobileDetailOpen, setMobileDetailOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [twoFactorEnabled, setTwoFactorEnabled] = useState(false);
  const [proxyEmailEnabled, setProxyEmailEnabled] = useState(false);

  const proxyAlias = `${user.handle === "admin_neix" ? "admin" : user.handle}.proxy@relay.niexcord.app`;
  const displayedEmail = proxyEmailEnabled ? proxyAlias : user.email;

  const categories: { label: SettingsCategory; group: number }[] = [
    { label: "Your account", group: 1 },
    { label: "Privacy", group: 1 },
    { label: "Notifications", group: 1 },
    { label: "Moments", group: 1 },
    { label: "Appearance", group: 2 },
    { label: "Stories", group: 2 },
    { label: "Storage", group: 2 },
    { label: "Niex AI", group: 2 },
    { label: "Help", group: 3 },
  ];

  const visibleCategories = categories.filter((c) =>
    c.label.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="grid h-full min-h-0 min-w-0 grid-cols-1 overflow-x-hidden lg:grid-cols-[300px_1fr]">
      <section
        aria-label="Settings categories"
        className={`${
          mobileDetailOpen ? "hidden lg:flex" : "flex"
        } min-h-0 min-w-0 flex-col justify-between border-b border-neutral-200 bg-white p-4 dark:border-[#262626] dark:bg-black lg:border-r lg:border-b-0`}
      >
        <div>
          <h1 className="font-display text-lg font-bold text-neutral-950 dark:text-white">
            Settings
          </h1>

          <div className="relative mt-3 mb-4">
            <Search
              className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-neutral-500"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search Settings"
              aria-label="Search Settings"
              className="w-full rounded-full border border-neutral-200 bg-neutral-50 py-1.5 pr-3 pl-8 text-xs text-neutral-950 placeholder:text-neutral-500 focus:border-neutral-950 focus:outline-none dark:border-[#262626] dark:bg-[#121212] dark:text-white"
            />
          </div>

          <nav aria-label="Settings menu" className="space-y-1">
            {visibleCategories.map((item) => {
              const active = activeCat === item.label;
              return (
                <button
                  key={item.label}
                  type="button"
                  onClick={() => {
                    setActiveCat(item.label);
                    setMobileDetailOpen(true);
                  }}
                  aria-current={active ? "page" : undefined}
                  className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-sm transition-colors ${
                    active
                      ? "bg-neutral-100 font-semibold text-neutral-950 dark:bg-[#171717] dark:text-white"
                      : "text-neutral-700 hover:bg-neutral-100/70 dark:text-neutral-300 dark:hover:bg-[#121212]"
                  }`}
                >
                  <span>{item.label}</span>
                  <ChevronRight className="h-4 w-4 text-neutral-500" aria-hidden="true" />
                </button>
              );
            })}
          </nav>

          <div className="mt-5 border-t border-neutral-200 pt-4 dark:border-[#262626]">
            <button
              type="button"
              onClick={onLogout}
              aria-label={`Log out @${user.handle}`}
              className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm font-medium text-red-500 hover:bg-red-500/10"
            >
              <LogOut className="h-4 w-4" aria-hidden="true" />
              <span>Log out @{user.handle}</span>
            </button>
            <p className="mt-3 px-3 font-mono-tabular text-xs text-neutral-500">
              Niexcord v1.5.0
            </p>
          </div>
        </div>
      </section>

      <section
        aria-label={`${activeCat} settings detail`}
        className={`${
          mobileDetailOpen ? "block" : "hidden lg:block"
        } min-h-0 min-w-0 overflow-x-hidden overflow-y-auto bg-white p-5 dark:bg-black md:p-6 lg:p-8`}
      >
        <div className="max-w-2xl">
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setMobileDetailOpen(false)}
              aria-label="Back to settings menu"
              className="inline-flex items-center gap-1 rounded-lg border border-neutral-200 px-2.5 py-1 text-xs font-semibold text-neutral-700 hover:bg-neutral-100 dark:border-[#262626] dark:text-neutral-200 dark:hover:bg-[#121212] lg:hidden"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Back</span>
            </button>
            <h2 className="font-display text-lg font-bold text-neutral-950 dark:text-white">
              {activeCat}
            </h2>
          </div>

          {activeCat === "Your account" && (
            <>
              <p className="mt-1 text-xs text-neutral-500 dark:text-neutral-400">
                Your profile, sign-in and security, and account access.
              </p>

              <div className="mt-5 divide-y divide-neutral-200 rounded-xl border border-neutral-200 bg-white dark:divide-[#262626] dark:border-[#262626] dark:bg-[#121212]">
                <div className="flex items-center justify-between px-4 py-3.5">
                  <div className="flex items-center gap-3">
                    <User className="h-4 w-4 text-neutral-500" aria-hidden="true" />
                    <div>
                      <p className="text-sm font-medium text-neutral-950 dark:text-white">
                        Profile
                      </p>
                      <p className="text-xs text-neutral-500">
                        {user.displayName} (@{user.handle}) · Role: {user.role}
                      </p>
                    </div>
                  </div>
                  <ChevronRight className="h-4 w-4 text-neutral-500" aria-hidden="true" />
                </div>

                <div className="flex items-center justify-between px-4 py-3.5">
                  <div className="flex items-center gap-3">
                    <Mail className="h-4 w-4 text-neutral-500" aria-hidden="true" />
                    <div>
                      <p className="text-sm font-medium text-neutral-950 dark:text-white">
                        Email
                      </p>
                      <p className="text-xs text-neutral-500">{displayedEmail}</p>
                    </div>
                  </div>
                  <ChevronRight className="h-4 w-4 text-neutral-500" aria-hidden="true" />
                </div>

                <div className="flex items-center justify-between px-4 py-3.5">
                  <div className="flex items-center gap-3">
                    <Shield className="h-4 w-4 text-neutral-500" aria-hidden="true" />
                    <div>
                      <p className="text-sm font-medium text-neutral-950 dark:text-white">
                        Proxy Email Alias
                      </p>
                      <p className="text-xs text-neutral-500">
                        Mask your primary inbox with {proxyAlias}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={proxyEmailEnabled}
                    aria-label="Toggle proxy email alias"
                    onClick={() => setProxyEmailEnabled((prev) => !prev)}
                    className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors ${
                      proxyEmailEnabled
                        ? "bg-neutral-950 dark:bg-white"
                        : "bg-neutral-300 dark:bg-neutral-700"
                    }`}
                  >
                    <span
                      className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform dark:bg-black ${
                        proxyEmailEnabled ? "translate-x-6" : "translate-x-1"
                      }`}
                    />
                  </button>
                </div>

                <div className="flex items-center justify-between px-4 py-3.5">
                  <div className="flex items-center gap-3">
                    <BadgeCheck className="h-4 w-4 text-neutral-500" aria-hidden="true" />
                    <div>
                      <p className="text-sm font-medium text-neutral-950 dark:text-white">
                        Verified
                      </p>
                      <p className="text-xs text-neutral-500">
                        Get the Verified check on your profile
                      </p>
                    </div>
                  </div>
                  <ChevronRight className="h-4 w-4 text-neutral-500" aria-hidden="true" />
                </div>
              </div>

              <h3 className="mt-6 font-display text-base font-bold text-neutral-950 dark:text-white">
                Security
              </h3>

              <div className="mt-3 divide-y divide-neutral-200 rounded-xl border border-neutral-200 bg-white dark:divide-[#262626] dark:border-[#262626] dark:bg-[#121212]">
                <div className="flex items-center justify-between px-4 py-3.5">
                  <div className="flex items-center gap-3">
                    <Lock className="h-4 w-4 text-neutral-500" aria-hidden="true" />
                    <div>
                      <p className="text-sm font-medium text-neutral-950 dark:text-white">
                        Two-factor authentication
                      </p>
                      <p className="text-xs text-neutral-500">
                        Ask for a code sent to your email when you sign in.
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={twoFactorEnabled}
                    aria-label="Toggle two-factor authentication"
                    onClick={() => setTwoFactorEnabled((prev) => !prev)}
                    className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors ${
                      twoFactorEnabled
                        ? "bg-neutral-950 dark:bg-white"
                        : "bg-neutral-300 dark:bg-neutral-700"
                    }`}
                  >
                    <span
                      className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform dark:bg-black ${
                        twoFactorEnabled ? "translate-x-6" : "translate-x-1"
                      }`}
                    />
                  </button>
                </div>

                <div className="flex items-center justify-between px-4 py-3.5">
                  <div className="flex items-center gap-3">
                    <KeyRound className="h-4 w-4 text-neutral-500" aria-hidden="true" />
                    <div>
                      <p className="text-sm font-medium text-neutral-950 dark:text-white">
                        Password
                      </p>
                      <p className="text-xs text-neutral-500">Change your password</p>
                    </div>
                  </div>
                  <ChevronRight className="h-4 w-4 text-neutral-500" aria-hidden="true" />
                </div>

                <div className="flex items-center justify-between px-4 py-3.5">
                  <div className="flex items-center gap-3">
                    <Laptop className="h-4 w-4 text-neutral-500" aria-hidden="true" />
                    <div>
                      <p className="text-sm font-medium text-neutral-950 dark:text-white">
                        Linked devices
                      </p>
                      <p className="text-xs text-neutral-500">Where you&apos;re signed in</p>
                    </div>
                  </div>
                  <ChevronRight className="h-4 w-4 text-neutral-500" aria-hidden="true" />
                </div>

                <div className="flex items-center justify-between px-4 py-3.5">
                  <div className="flex items-center gap-3">
                    <UserPlus className="h-4 w-4 text-neutral-500" aria-hidden="true" />
                    <div>
                      <p className="text-sm font-medium text-neutral-950 dark:text-white">
                        Add account
                      </p>
                      <p className="text-xs text-neutral-500">
                        Switch between standard user and admin sessions
                      </p>
                    </div>
                  </div>
                  <ChevronRight className="h-4 w-4 text-neutral-500" aria-hidden="true" />
                </div>

                <div className="flex items-center justify-between px-4 py-3.5">
                  <div className="flex items-center gap-3">
                    <Trash2 className="h-4 w-4 text-red-500" aria-hidden="true" />
                    <div>
                      <p className="text-sm font-medium text-red-500">Delete account</p>
                      <p className="text-xs text-neutral-500">
                        Permanently delete your account and all associated data.
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </>
          )}

          {activeCat === "Appearance" && (
            <div className="mt-4 rounded-xl border border-neutral-200 bg-white p-5 dark:border-[#262626] dark:bg-[#121212]">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <Palette className="h-5 w-5 text-neutral-500" aria-hidden="true" />
                  <div>
                    <p className="text-sm font-semibold text-neutral-950 dark:text-white">
                      Theme Mode
                    </p>
                    <p className="text-xs text-neutral-500">
                      Switch between pure-black OLED (#000000) and high-contrast Pure White (#FFFFFF).
                    </p>
                  </div>
                </div>
                <ThemeToggle
                  theme={theme}
                  onToggle={onToggleTheme}
                  variant="segmented"
                />
              </div>
            </div>
          )}

          {activeCat === "Help" && (
            <div className="mt-4 space-y-3 rounded-xl border border-neutral-200 bg-white p-5 dark:border-[#262626] dark:bg-[#121212]">
              <div className="flex items-center gap-2.5">
                <HelpCircle className="h-5 w-5 text-neutral-500" aria-hidden="true" />
                <p className="text-sm font-semibold text-neutral-950 dark:text-white">
                  Niexcord Support & Documentation
                </p>
              </div>
              <p className="text-xs text-neutral-500">
                Niexcord Web 1.5.0 · Protected by role-based access control and server-side
                AI proxying.
              </p>
            </div>
          )}

          {activeCat !== "Your account" &&
            activeCat !== "Appearance" &&
            activeCat !== "Help" && (
              <div className="mt-4 rounded-xl border border-neutral-200 bg-white p-5 dark:border-[#262626] dark:bg-[#121212]">
                <div className="flex items-center gap-3">
                  {activeCat === "Privacy" && <ShieldCheck className="h-5 w-5 text-neutral-500" />}
                  {activeCat === "Notifications" && <Bell className="h-5 w-5 text-neutral-500" />}
                  {activeCat === "Moments" && <Aperture className="h-5 w-5 text-neutral-500" />}
                  {activeCat === "Stories" && <Aperture className="h-5 w-5 text-neutral-500" />}
                  {activeCat === "Storage" && <HardDrive className="h-5 w-5 text-neutral-500" />}
                  {activeCat === "Niex AI" && <NiexAIEmblem size={20} />}
                  <div>
                    <p className="text-sm font-semibold text-neutral-950 dark:text-white">
                      {activeCat} preferences
                    </p>
                    <p className="mt-0.5 text-xs text-neutral-500">
                      All defaults are calibrated for privacy-first sync across Niexcord Web 1.5.0.
                    </p>
                  </div>
                </div>
              </div>
            )}
        </div>
      </section>
    </div>
  );
};
