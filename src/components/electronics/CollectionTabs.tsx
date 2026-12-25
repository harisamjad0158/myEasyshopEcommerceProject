"use client";

import { useT } from "@/lib/i18n/client";
import { cn } from "@/lib/utils";
import { KeyboardEvent, ReactNode, useRef, useState } from "react";

export type CollectionTab = { id: string; label: string; panel: ReactNode };

/** One product collection at a time instead of a long stack of rows. */
const CollectionTabs = ({ tabs, label = "Electronics collections" }: { tabs: CollectionTab[]; label?: string }) => {
  const t = useT();
  const [active, setActive] = useState(tabs[0].id);
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);

  const onKeyDown = (event: KeyboardEvent, index: number) => {
    const next = {
      ArrowRight: (index + 1) % tabs.length,
      ArrowLeft: (index - 1 + tabs.length) % tabs.length,
      Home: 0,
      End: tabs.length - 1,
    }[event.key];
    if (next === undefined) return;
    event.preventDefault();
    setActive(tabs[next].id);
    buttons.current[next]?.focus();
  };

  return (
    <div className="es-container">
      <div className="-mx-4 overflow-x-auto px-4 pb-2 lg:mx-0 lg:px-0">
        <div role="tablist" aria-label={t(label)} className="flex w-max gap-2">
          {tabs.map((tab, index) => {
            const selected = tab.id === active;
            return (
              <button
                key={tab.id}
                ref={(el) => {
                  buttons.current[index] = el;
                }}
                type="button"
                role="tab"
                id={`collection-tab-${tab.id}`}
                aria-selected={selected}
                aria-controls={`collection-panel-${tab.id}`}
                tabIndex={selected ? 0 : -1}
                onClick={() => setActive(tab.id)}
                onKeyDown={(event) => onKeyDown(event, index)}
                className={cn(
                  "h-10 rounded-full border px-4 text-sm font-medium transition-colors",
                  selected
                    ? "border-ink bg-ink text-background"
                    : "border-border bg-background text-foreground hover:border-foreground/30"
                )}
              >
                {t(tab.label)}
              </button>
            );
          })}
        </div>
      </div>
      {tabs.map((tab) => (
        <div
          key={tab.id}
          role="tabpanel"
          id={`collection-panel-${tab.id}`}
          aria-labelledby={`collection-tab-${tab.id}`}
          hidden={tab.id !== active}
        >
          {tab.panel}
        </div>
      ))}
    </div>
  );
};

export default CollectionTabs;
