import { useRef, useState } from "react";
import { ChevronDown, Plus, Trash2 } from "lucide-react";
import type { Category, SubCategory } from "../types";
import { allocationGap } from "../lib/allocation";
import { pct, peso, plural, share, uid } from "../lib/format";
import IconButton from "./IconButton";
import NumberField from "./NumberField";

interface CategoryBreakdownProps {
  category: Category;
  salary: number;
  onChange: (patch: Partial<Category>) => void;
  /** Separate from `onChange` because it goes through the undo bar. */
  onRemoveSub: (subId: string) => void;
  /** Side padding, which differs between a card and a table row. */
  inset?: string;
}

/**
 * The dropdown that splits one category into items, each a share of that
 * category. Rendered only while `showsBreakdown`; the ⋯ menu shows and hides it.
 */
export default function CategoryBreakdown({
  category: cat,
  salary,
  onChange,
  onRemoveSub,
  inset = "",
}: CategoryBreakdownProps) {
  const subs = cat.subs ?? [];
  // A lone blank item is a breakdown just started from the menu.
  const isNew = subs.length === 1 && !subs[0].name && !subs[0].percent;
  const [open, setOpen] = useState(isNew);
  // The item just added, so its name field takes focus.
  const [addedId, setAddedId] = useState(isNew ? subs[0].id : undefined);
  const toggleRef = useRef<HTMLButtonElement>(null);

  const catAmount = share(salary, cat.percent);
  const gap = allocationGap(catAmount, subs.reduce((sum, s) => sum + (Number(s.percent) || 0), 0));
  const gapText = gap && (catAmount > 0 ? peso(Math.abs(gap.amount)) : `${pct(Math.abs(gap.percent))}%`);
  const isOver = gap !== null && gap.percent < 0;

  const add = () => {
    const id = uid();
    onChange({ subs: [...subs, { id, name: "", percent: 0 }] });
    setAddedId(id);
  };

  const update = (id: string, patch: Partial<SubCategory>) =>
    onChange({ subs: subs.map((s) => (s.id === id ? { ...s, ...patch } : s)) });

  return (
    <div data-breakdown-open={open || undefined}>
      <button
        ref={toggleRef}
        type="button"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
        className={[
          "flex min-h-hit w-full items-center gap-3 rounded-control py-2 text-left font-display text-meta",
          "transition-colors duration-fast ease-paper",
          isOver ? "text-over" : "text-ink-soft hover:text-ink",
          inset,
        ].join(" ")}
      >
        <span>
          <span className="sr-only">{cat.name}: </span>
          {plural(subs.length, "item")} ·{" "}
          {!gap ? "all assigned" : isOver ? `over by ${gapText}` : `${gapText} left to assign`}
        </span>
        <ChevronDown
          size={16}
          strokeWidth={2}
          aria-hidden="true"
          className={`ml-auto shrink-0 transition-transform duration-mid ease-paper ${open ? "rotate-180" : ""}`}
        />
      </button>

      {open && (
        <div className={`animate-[nala-reveal_200ms_var(--ease)_both] border-t border-line pb-3 pt-1 ${inset}`}>
          {subs.map((sub, i) => {
            const label = sub.name.trim() || `Item ${i + 1}`;
            return (
              <div
                key={sub.id}
                role="group"
                aria-label={label}
                // The name keeps at least 12ch; on a tighter card the fields wrap below it.
                className="flex flex-wrap items-center gap-x-2.5 gap-y-1 py-2 [&+&]:border-t [&+&]:border-line-soft"
              >
                <input
                  type="text"
                  autoComplete="off"
                  autoFocus={sub.id === addedId}
                  aria-label={`${label}: name`}
                  placeholder="Item name"
                  value={sub.name}
                  onChange={(event) => update(sub.id, { name: event.target.value })}
                  className="-mx-2 min-w-[12ch] flex-1 text-ellipsis rounded-control bg-transparent px-2 py-1 text-ui text-ink placeholder:text-ink-soft hover:bg-wash-ink"
                />
                <div className="flex items-center gap-2.5">
                  <NumberField
                    value={sub.percent}
                    onChange={(percent) => update(sub.id, { percent })}
                    label={`${label}: share of ${cat.name}`}
                    unit="%"
                    tone="sunk"
                    width="w-[5ch]"
                  />
                  <NumberField
                    value={share(catAmount, sub.percent)}
                    onChange={(amount) => update(sub.id, { percent: (amount * 100) / catAmount })}
                    label={`${label}: amount of ${cat.name}`}
                    unit="₱"
                    tone="sunk"
                    width="w-[7ch]"
                    disabled={catAmount <= 0}
                  />
                  <IconButton
                    label={`Delete ${label}`}
                    danger
                    onClick={() => {
                      onRemoveSub(sub.id);
                      // The pressed button is about to unmount, which would drop focus to the page.
                      toggleRef.current?.focus();
                    }}
                  >
                    <Trash2 size={15} strokeWidth={1.8} aria-hidden="true" />
                  </IconButton>
                </div>
              </div>
            );
          })}
          <button
            type="button"
            onClick={add}
            className="inline-flex min-h-hit items-center gap-1.5 rounded-control font-display text-meta font-extrabold text-action-edge hover:underline hover:underline-offset-[3px]"
          >
            <Plus size={15} strokeWidth={2.4} aria-hidden="true" />
            Add an item
          </button>
        </div>
      )}
    </div>
  );
}
