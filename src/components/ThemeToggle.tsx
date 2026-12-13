import React from "react";
import { Moon, Sun } from "lucide-react";
import type { ThemeMode } from "../types/niexcord";

interface ThemeToggleProps {
  theme: ThemeMode;
  onToggle: () => void;
  variant?: "compact" | "segmented";
}

export const ThemeToggle: React.FC<ThemeToggleProps> = ({
  theme,
  onToggle,
  variant = "compact",
}) => {
  if (variant === "segmented") {
    return (
      <div
        role="group"
        aria-label="Theme appearance"
        className="inline-flex items-center gap-1 rounded-lg border border-neutral-200 bg-neutral-100 p-1 dark:border-[#262626] dark:bg-[#121212]"
      >
        <button
          type="button"
          onClick={() => {
            if (theme !== "dark") onToggle();
          }}
          aria-pressed={theme === "dark"}
          aria-label="Switch to Dark OLED theme"
          className={`inline-flex items-center gap-2 rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors ${
            theme === "dark"
              ? "bg-white text-black shadow-xs dark:bg-white dark:text-black"
              : "text-neutral-600 hover:text-neutral-950 dark:text-neutral-400 dark:hover:text-white"
          }`}
        >
          <Moon className="h-3.5 w-3.5" aria-hidden="true" />
          OLED Dark
        </button>
        <button
          type="button"
          onClick={() => {
            if (theme !== "light") onToggle();
          }}
          aria-pressed={theme === "light"}
          aria-label="Switch to Pure White Light theme"
          className={`inline-flex items-center gap-2 rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors ${
            theme === "light"
              ? "bg-neutral-950 text-white shadow-xs"
              : "text-neutral-600 hover:text-neutral-950 dark:text-neutral-400 dark:hover:text-white"
          }`}
        >
          <Sun className="h-3.5 w-3.5" aria-hidden="true" />
          Pure Light
        </button>
      </div>
    );
  }

  return (
    <button
      type="button"
      onClick={onToggle}
      aria-label={theme === "dark" ? "Switch to light theme" : "Switch to dark theme"}
      title={theme === "dark" ? "Switch to light theme" : "Switch to dark theme"}
      className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-neutral-200 bg-white text-neutral-700 transition-colors hover:bg-neutral-100 hover:text-neutral-950 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-950 dark:border-[#262626] dark:bg-[#121212] dark:text-neutral-300 dark:hover:bg-neutral-900 dark:hover:text-white dark:focus-visible:outline-white"
    >
      {theme === "dark" ? (
        <Sun className="h-4 w-4" aria-hidden="true" />
      ) : (
        <Moon className="h-4 w-4" aria-hidden="true" />
      )}
    </button>
  );
};
