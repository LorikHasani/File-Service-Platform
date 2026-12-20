import React, { useState } from 'react';
import { Check, ChevronDown } from 'lucide-react';
import { clsx } from 'clsx';

// Building blocks for picking services as a price list: used by the Prices
// page and step 3 of the New Job form, so both look and work the same.

export const euro = (n: number) => `€${Number.isInteger(n) ? n : Number(n).toFixed(2)}`;

// Which boxes the client minimised, remembered on this device by category.
const COLLAPSED_KEY = 'service-panels-collapsed';
function readCollapsed(): string[] {
  try {
    return JSON.parse(localStorage.getItem(COLLAPSED_KEY) || '[]');
  } catch {
    return [];
  }
}

export const ServicePanel: React.FC<{
  title: React.ReactNode;
  right?: React.ReactNode;
  /** Makes the box minimisable; also the key it's remembered under. */
  collapseKey?: string;
  /** Shown in the title bar while minimised, e.g. "2 selected". */
  collapsedNote?: string;
  children: React.ReactNode;
}> = ({ title, right, collapseKey, collapsedNote, children }) => {
  const [collapsed, setCollapsed] = useState(() => !!collapseKey && readCollapsed().includes(collapseKey));

  const toggle = () => {
    if (!collapseKey) return;
    const next = !collapsed;
    setCollapsed(next);
    try {
      const list = readCollapsed().filter((k) => k !== collapseKey);
      localStorage.setItem(COLLAPSED_KEY, JSON.stringify(next ? [...list, collapseKey] : list));
    } catch {
      // localStorage unavailable: it just isn't remembered.
    }
  };

  const header = (
    <>
      {collapseKey ? (
        <span className="font-semibold text-zinc-900 dark:text-white">{title}</span>
      ) : (
        <h2 className="font-semibold text-zinc-900 dark:text-white">{title}</h2>
      )}
      <span className="flex items-center gap-3">
        {collapsed && collapsedNote ? (
          <span className="text-sm font-medium text-red-600 dark:text-red-400">{collapsedNote}</span>
        ) : (
          right
        )}
        {collapseKey && (
          <ChevronDown
            size={18}
            className={clsx('text-zinc-400 transition-transform', collapsed && '-rotate-90')}
            aria-hidden="true"
          />
        )}
      </span>
    </>
  );

  return (
    <section className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 overflow-hidden">
      {collapseKey ? (
        <button
          type="button"
          onClick={toggle}
          aria-expanded={!collapsed}
          className={clsx(
            'w-full flex items-center justify-between gap-3 px-5 py-4 text-left hover:bg-zinc-50 dark:hover:bg-zinc-800/40 transition-colors',
            !collapsed && 'border-b border-zinc-100 dark:border-zinc-800'
          )}
        >
          {header}
        </button>
      ) : (
        <div className="flex items-center justify-between gap-3 px-5 py-4 border-b border-zinc-100 dark:border-zinc-800">{header}</div>
      )}
      {!collapsed && <div className="divide-y divide-zinc-100 dark:divide-zinc-800">{children}</div>}
    </section>
  );
};

/** "2 selected" for a minimised box, or undefined when nothing is picked. */
export const selectedNote = (count: number) => (count > 0 ? `${count} selected` : undefined);

export const ServiceRow: React.FC<{
  kind: 'radio' | 'checkbox';
  selected: boolean;
  onClick: () => void;
  name: string;
  description?: string | null;
  price: string;
}> = ({ kind, selected, onClick, name, description, price }) => (
  <button
    type="button"
    role={kind}
    aria-checked={selected}
    onClick={onClick}
    className={clsx(
      'w-full flex items-center gap-4 px-5 py-3.5 text-left transition-colors',
      selected ? 'bg-red-50 dark:bg-red-900/15' : 'hover:bg-zinc-50 dark:hover:bg-zinc-800/50'
    )}
  >
    {kind === 'radio' ? (
      <span
        className={clsx(
          'w-[18px] h-[18px] rounded-full shrink-0 border-2',
          selected ? 'border-[6px] border-red-600' : 'border-zinc-300 dark:border-zinc-600'
        )}
      />
    ) : (
      <span
        className={clsx(
          'w-[18px] h-[18px] rounded-[5px] shrink-0 border-2 flex items-center justify-center',
          selected ? 'bg-red-600 border-red-600 text-white' : 'border-zinc-300 dark:border-zinc-600'
        )}
      >
        {selected && <Check size={12} strokeWidth={3} />}
      </span>
    )}
    <span className="flex-1 min-w-0">
      <span className="block font-semibold text-zinc-900 dark:text-white">{name}</span>
      {description && <span className="block text-sm text-zinc-500 dark:text-zinc-400 mt-0.5">{description}</span>}
    </span>
    <span className="font-bold text-zinc-900 dark:text-white whitespace-nowrap">{price}</span>
  </button>
);

export const TrustList: React.FC = () => (
  <ul className="space-y-2 text-sm text-zinc-600 dark:text-zinc-300">
    {['Back in under 15 minutes', 'Free revisions', 'Refund to balance if not possible'].map((t) => (
      <li key={t} className="flex items-center gap-2">
        <Check size={15} className="text-red-600 shrink-0" /> {t}
      </li>
    ))}
  </ul>
);
