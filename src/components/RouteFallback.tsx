import React from "react";

export const RouteFallback: React.FC = () => (
  <div
    role="status"
    aria-label="Loading view"
    className="flex h-full min-h-0 w-full flex-col gap-4 bg-white p-6 dark:bg-black"
  >
    <div className="h-6 w-40 animate-pulse rounded-lg bg-neutral-200 dark:bg-[#171717]" />
    <div className="h-24 w-full max-w-2xl animate-pulse rounded-xl border border-neutral-200 bg-neutral-50 dark:border-[#262626] dark:bg-[#121212]" />
    <div className="h-36 w-full max-w-2xl animate-pulse rounded-xl border border-neutral-200 bg-neutral-50 dark:border-[#262626] dark:bg-[#121212]" />
  </div>
);
