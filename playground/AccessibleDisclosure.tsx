import React, { useId, useState } from "react";

export interface AccessibleDisclosureProps {
  id?: string;
  summary: string;
  children: React.ReactNode;
  defaultOpen?: boolean;
  onToggle?: (isOpen: boolean) => void;
}

export const AccessibleDisclosure: React.FC<AccessibleDisclosureProps> = ({
  id,
  summary,
  children,
  defaultOpen = false,
  onToggle,
}) => {
  const generatedId = useId();
  const panelId = id ? `${id}-panel` : `${generatedId}-panel`;
  const [isOpen, setIsOpen] = useState<boolean>(defaultOpen);

  const toggle = () => {
    setIsOpen((prev) => {
      const next = !prev;
      onToggle?.(next);
      return next;
    });
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLButtonElement>) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      toggle();
    }
  };

  return (
    <div className="rounded-xl border border-neutral-200 bg-white dark:border-[#262626] dark:bg-[#121212]">
      <button
        type="button"
        aria-expanded={isOpen}
        aria-controls={panelId}
        onClick={toggle}
        onKeyDown={handleKeyDown}
        className="flex w-full items-center justify-between px-4 py-3 text-left text-sm font-semibold text-neutral-950 transition-colors hover:bg-neutral-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-950 dark:text-white dark:hover:bg-[#171717] dark:focus-visible:outline-white"
      >
        <span>{summary}</span>
        <span aria-hidden="true" className="font-mono text-xs text-neutral-500">
          {isOpen ? "−" : "+"}
        </span>
      </button>

      <div
        id={panelId}
        hidden={!isOpen}
        className="border-t border-neutral-200 px-4 py-3 text-xs leading-relaxed text-neutral-700 dark:border-[#262626] dark:text-neutral-300"
      >
        {isOpen ? children : null}
      </div>
    </div>
  );
};
