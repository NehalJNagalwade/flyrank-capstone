import React, { useRef, useState } from "react";
import { AccessibleDisclosure } from "./AccessibleDisclosure";
import { AccessibleModal } from "./AccessibleModal";
import { AccessibleTabs, type AccessibleTabItem } from "./AccessibleTabs";

export interface PlaygroundDemoProps {
  heading?: string;
}

const DEMO_TABS: AccessibleTabItem[] = [
  {
    id: "dialog",
    label: "Dialog Pattern",
    content:
      "Traps Tab and Shift+Tab focus within the dialog container, closes on Escape or backdrop click, and returns focus to the invoking trigger button.",
  },
  {
    id: "tabs",
    label: "Tabs Pattern",
    content:
      "Implements roving tabIndex (0 on active tab, -1 on inactive tabs) with ArrowLeft, ArrowRight, Home, and End keyboard traversal.",
  },
  {
    id: "disclosure",
    label: "Disclosure Pattern",
    content:
      "Exposes aria-expanded and aria-controls state on the trigger button and toggles cleanly with Enter or Space.",
  },
];

export const PlaygroundDemo: React.FC<PlaygroundDemoProps> = ({
  heading = "Accessible Component Fundamentals",
}) => {
  const [modalOpen, setModalOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement | null>(null);

  return (
    <section
      aria-label={heading}
      className="mx-auto max-w-3xl space-y-6 rounded-2xl border border-neutral-200 bg-white p-6 text-neutral-950 dark:border-[#262626] dark:bg-black dark:text-neutral-50"
    >
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-neutral-200 pb-4 dark:border-[#262626]">
        <div>
          <h1 className="font-display text-lg font-bold">{heading}</h1>
          <p className="mt-1 text-xs text-neutral-500">
            Zero-dependency W3C ARIA Dialog, Tabs, and Disclosure primitives.
          </p>
        </div>

        <button
          ref={triggerRef}
          type="button"
          onClick={() => setModalOpen(true)}
          className="rounded-lg bg-neutral-950 px-4 py-2 text-xs font-semibold text-white hover:bg-neutral-800 dark:bg-white dark:text-black dark:hover:bg-neutral-200"
        >
          Open Accessible Modal
        </button>
      </header>

      <AccessibleTabs items={DEMO_TABS} ariaLabel="W3C ARIA patterns" />

      <AccessibleDisclosure summary="Inspect keyboard and focus guarantees">
        All three primitives use semantic HTML buttons, deterministic ARIA attributes, and
        explicit keyboard event handling without relying on external component libraries.
      </AccessibleDisclosure>

      <AccessibleModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Accessible Focus-Trapped Dialog"
        description="Press Tab, Shift+Tab, or Escape to test keyboard containment."
        triggerRef={triggerRef}
      >
        <div className="space-y-3">
          <input
            type="text"
            aria-label="Modal sample input"
            placeholder="First focusable field..."
            className="w-full rounded-lg border border-neutral-200 bg-neutral-50 px-3 py-2 text-sm text-neutral-950 dark:border-[#262626] dark:bg-black dark:text-white"
          />
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="rounded-lg border border-neutral-200 px-3 py-1.5 text-xs font-semibold dark:border-[#262626]"
            >
              Confirm &amp; Restore Focus
            </button>
          </div>
        </div>
      </AccessibleModal>
    </section>
  );
};
