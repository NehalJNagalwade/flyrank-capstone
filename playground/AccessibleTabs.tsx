import React, { useId, useRef, useState } from "react";

export interface AccessibleTabItem {
  id: string;
  label: string;
  content: React.ReactNode;
  disabled?: boolean;
}

export interface AccessibleTabsProps {
  items: AccessibleTabItem[];
  ariaLabel: string;
  defaultTabId?: string;
  onTabChange?: (tabId: string) => void;
}

export const AccessibleTabs: React.FC<AccessibleTabsProps> = ({
  items,
  ariaLabel,
  defaultTabId,
  onTabChange,
}) => {
  const baseId = useId();
  const firstEnabled = items.find((item) => !item.disabled)?.id ?? items[0]?.id ?? "";
  const [activeId, setActiveId] = useState<string>(defaultTabId ?? firstEnabled);
  const tabRefs = useRef<Record<string, HTMLButtonElement | null>>({});

  const selectTab = (tabId: string) => {
    setActiveId(tabId);
    onTabChange?.(tabId);
  };

  const handleKeyDown = (
    event: React.KeyboardEvent<HTMLButtonElement>,
    currentIndex: number
  ) => {
    const enabledIndices = items
      .map((item, idx) => (item.disabled ? -1 : idx))
      .filter((idx) => idx !== -1);

    if (enabledIndices.length === 0) return;

    const currentPos = enabledIndices.indexOf(currentIndex);
    let targetIndex: number | null = null;

    if (event.key === "ArrowRight") {
      const nextPos = currentPos === -1 ? 0 : (currentPos + 1) % enabledIndices.length;
      targetIndex = enabledIndices[nextPos];
    } else if (event.key === "ArrowLeft") {
      const prevPos =
        currentPos === -1
          ? enabledIndices.length - 1
          : (currentPos - 1 + enabledIndices.length) % enabledIndices.length;
      targetIndex = enabledIndices[prevPos];
    } else if (event.key === "Home") {
      targetIndex = enabledIndices[0];
    } else if (event.key === "End") {
      targetIndex = enabledIndices[enabledIndices.length - 1];
    }

    if (targetIndex === null) return;

    event.preventDefault();
    const nextItem = items[targetIndex];
    if (!nextItem) return;
    selectTab(nextItem.id);
    tabRefs.current[nextItem.id]?.focus();
  };

  return (
    <div className="w-full">
      <div
        role="tablist"
        aria-label={ariaLabel}
        className="flex flex-wrap gap-1 border-b border-neutral-200 pb-2 dark:border-[#262626]"
      >
        {items.map((item, index) => {
          const isSelected = item.id === activeId;
          const tabId = `${baseId}-tab-${item.id}`;
          const panelId = `${baseId}-panel-${item.id}`;

          return (
            <button
              key={item.id}
              ref={(el) => {
                tabRefs.current[item.id] = el;
              }}
              id={tabId}
              type="button"
              role="tab"
              aria-selected={isSelected}
              aria-controls={panelId}
              disabled={item.disabled}
              tabIndex={isSelected ? 0 : -1}
              onClick={() => {
                if (!item.disabled) selectTab(item.id);
              }}
              onKeyDown={(event) => handleKeyDown(event, index)}
              className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-950 disabled:cursor-not-allowed disabled:opacity-40 dark:focus-visible:outline-white ${
                isSelected
                  ? "bg-neutral-950 text-white dark:bg-white dark:text-black"
                  : "border border-neutral-200 text-neutral-700 hover:bg-neutral-100 dark:border-[#262626] dark:text-neutral-300 dark:hover:bg-[#171717]"
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </div>

      {items.map((item) => {
        const isSelected = item.id === activeId;
        const tabId = `${baseId}-tab-${item.id}`;
        const panelId = `${baseId}-panel-${item.id}`;

        return (
          <div
            key={item.id}
            id={panelId}
            role="tabpanel"
            aria-labelledby={tabId}
            hidden={!isSelected}
            tabIndex={0}
            className="mt-3 rounded-xl border border-neutral-200 bg-neutral-50 p-4 text-sm text-neutral-800 focus:outline-none dark:border-[#262626] dark:bg-black dark:text-neutral-200"
          >
            {isSelected ? item.content : null}
          </div>
        );
      })}
    </div>
  );
};
