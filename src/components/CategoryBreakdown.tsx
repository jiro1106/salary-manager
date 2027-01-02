import { useId, useRef, useState } from "react";
import type { CSSProperties } from "react";
import { ChevronRight, Plus, Trash2 } from "lucide-react";
import type { Category, SubCategory } from "../types";
import { allocationGap } from "../lib/allocation";
import { pct, peso, plural, share, uid } from "../lib/format";
import { inkOf } from "../lib/palette";
import Button from "./Button";
import CategoryMark from "./CategoryMark";
import IconButton from "./IconButton";
import Modal from "./Modal";
import NumberField from "./NumberField";

interface CategoryBreakdownProps {
  category: Category;
  salary: number;
  onChange: (patch: Partial<Category>) => void;
  /** Separate from `onChange` because it goes through the undo bar. */
  onRemoveSub: (subId: string) => void;
  /** Shown from the ⋯ menu during this visit, rather than already on show. */
  shownFromMenu: boolean;
  /** Under a table row, which has no side padding of its own. */
  inTable?: boolean;
}

// The dialog's columns: name, share, amount, delete. On a phone the name takes
// a line of its own and the fields sit under it.
const ROW = "grid grid-cols-[minmax(0,1fr)_92px_116px_24px] gap-x-4 narrow:grid-cols-[minmax(0,4fr)_minmax(0,5fr)_24px] narrow:gap-x-2.5";

/**
 * One line saying how a category is split into items, each a share of that
 * category. It opens a dialog to edit them. Rendered only while
 * `showsBreakdown`; the ⋯ menu shows and hides it.
 */
export default function CategoryBreakdown({
  category: cat,
  salary,
  onChange,
  onRemoveSub,
  shownFromMenu,
  inTable = false,
}: CategoryBreakdownProps) {
  const subs = cat.subs ?? [];
  // Showing a breakdown with nothing in it yet goes straight to the dialog.
  // A blank item is saved like any other, so on its own it does not mean the
  // user just asked for one.
  const isBlank = subs.length === 1 && !subs[0].name && !subs[0].percent;
  const [open, setOpen] = useState(shownFromMenu && isBlank);
  // The item just added, so its name field takes focus.
  const [addedId, setAddedId] = useState<string>();
  // Takes focus on open. A field would bring up the phone keyboard over the dialog.
  const titleRef = useRef<HTMLHeadingElement>(null);
  const doneRef = useRef<HTMLButtonElement>(null);
  const titleId = useId();
  const statusId = useId();

  const catAmount = share(salary, cat.percent);
  const assigned = subs.reduce((sum, s) => sum + (Number(s.percent) || 0), 0);
  const gap = allocationGap(catAmount, assigned);
  const gapText = gap && (catAmount > 0 ? peso(Math.abs(gap.amount)) : `${pct(Math.abs(gap.percent))}%`);
  const isOver = gap !== null && gap.percent < 0;
  const status = !gap ? "all assigned" : isOver ? `over by ${gapText}` : `${gapText} left to assign`;

  const add = () => {
    const id = uid();
    onChange({ subs: [...subs, { id, name: "", percent: 0 }] });
    setAddedId(id);
  };

  const update = (id: string, patch: Partial<SubCategory>) =>
    onChange({ subs: subs.map((s) => (s.id === id ? { ...s, ...patch } : s)) });

  const close = () => {
    setOpen(false);
    setAddedId(undefined);
  };

  return (
    <div className={`pb-1 ${inTable ? "" : "px-card-x"}`}>
      <button
        type="button"
        aria-haspopup="dialog"
        onClick={() => setOpen(true)}
        className={[
          "flex min-h-hit w-full items-center gap-2.5 rounded-control py-2 text-left font-display text-meta",
          "transition-colors duration-fast ease-paper",
          isOver ? "text-over" : "text-ink-soft hover:text-ink",
        ].join(" ")}
      >
        {/* As wide as a table row's category mark, so the text starts under the name. */}
        <span aria-hidden="true" className="grid w-[22px] flex-none place-items-center">
          <ChevronRight size={16} strokeWidth={2} />
        </span>
        <span>
          <span className="sr-only">{cat.name}: </span>
          {plural(subs.length, "item")} · {status}
        </span>
      </button>

      {open && (
        <Modal role="dialog" labelledBy={titleId} describedBy={statusId} initialFocus={titleRef} onClose={close} medium>
          <div className="flex items-center gap-3">
            <CategoryMark icon={cat.icon} color={cat.color} />
            <h2 ref={titleRef} tabIndex={-1} id={titleId} className="min-w-0 focus-visible:outline-none font-display text-title font-bold text-ink [overflow-wrap:anywhere]">
              {cat.name} breakdown
            </h2>
          </div>
          <p className="mt-3 text-meta text-ink-soft">
            {catAmount > 0
              ? "Type a share or an amount for each item. The other fills in for you."
              : `Type each item's share of ${cat.name}. Amounts need a salary first.`}
          </p>

          <div className="mt-7 narrow:mt-5">
            <div id={statusId} className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 text-meta tabular-nums">
              <span className="text-ink-soft">
                {catAmount > 0 ? `${peso(share(catAmount, assigned))} of ${peso(catAmount)}` : `${pct(assigned)}% of 100%`}
              </span>
              <span className={`font-bold ${isOver ? "text-over" : "text-ink"}`}>{status}</span>
            </div>
            <div aria-hidden="true" className="mt-2.5 h-3 overflow-hidden rounded-full bg-sunk">
              <div
                className={`h-full origin-left transition-transform duration-mid ease-paper ${isOver ? "bg-spent" : "bg-cat"}`}
                style={{ "--c": inkOf(cat.color), transform: `scaleX(${Math.min(assigned / 100, 1)})` } as CSSProperties}
              />
            </div>
          </div>

          {/* Hidden from screen readers: every field already carries its full label. */}
          <div aria-hidden="true" className={`${ROW} mt-8 text-meta font-semibold text-ink-soft narrow:hidden`}>
            <span>Item</span>
            <span>Share</span>
            <span>Amount</span>
          </div>

          <div className="mt-1 narrow:mt-5">
            {subs.map((sub, i) => {
              const label = sub.name.trim() || `Item ${i + 1}`;
              return (
                <div
                  key={sub.id}
                  role="group"
                  aria-label={label}
                  className={`group/item ${ROW} items-center gap-y-2 py-2.5`}
                >
                  <input
                    type="text"
                    autoComplete="off"
                    autoFocus={sub.id === addedId}
                    aria-label={`${label}: name`}
                    placeholder="Item name"
                    value={sub.name}
                    onChange={(event) => update(sub.id, { name: event.target.value })}
                    className={[
                      // Same height and boundary as the number fields beside it.
                      "w-full min-w-0 narrow:col-span-full text-ellipsis rounded-control bg-sunk px-3.5 py-2 text-meta narrow:text-ui text-ink shadow-field",
                      "placeholder:text-ink-soft group-focus-within/item:font-bold",
                    ].join(" ")}
                  />
                  <NumberField
                    value={sub.percent}
                    onChange={(percent) => update(sub.id, { percent })}
                    label={`${label}: share of ${cat.name}`}
                    unit="%"
                    tone="sunk"
                    width="w-[5ch]"
                    fillOnPhone
                  />
                  <NumberField
                    value={share(catAmount, sub.percent)}
                    onChange={(amount) => update(sub.id, { percent: (amount * 100) / catAmount })}
                    label={`${label}: amount of ${cat.name}`}
                    unit="₱"
                    tone="sunk"
                    width="w-[8ch]"
                    fillOnPhone
                    disabled={catAmount <= 0}
                  />
                  <IconButton
                    label={`Delete ${label}`}
                    hint="Delete"
                    danger
                    className="justify-self-end"
                    onClick={() => {
                      onRemoveSub(sub.id);
                      // The pressed button is about to unmount, which would drop focus out of the dialog.
                      doneRef.current?.focus();
                    }}
                  >
                    <Trash2 size={15} strokeWidth={1.8} aria-hidden="true" />
                  </IconButton>
                </div>
              );
            })}
          </div>

          <button
            type="button"
            onClick={add}
            className="mt-2 inline-flex min-h-hit items-center gap-1.5 rounded-control font-display text-meta font-extrabold text-action-edge hover:underline hover:underline-offset-[3px]"
          >
            <Plus size={15} strokeWidth={2.4} aria-hidden="true" />
            Add an item
          </button>

          {/* Stays in view while the items scroll. The negative margins undo the
              panel's own padding, so nothing shows beside or under it. */}
          <div className="sticky -bottom-9 -mx-9 -mb-9 mt-7 flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-t border-line bg-card px-9 pb-9 pt-6 narrow:-bottom-6 narrow:-mx-5 narrow:-mb-6 narrow:mt-4 narrow:px-5 narrow:py-4">
            <p className="text-meta text-ink-soft">Changes save as you type.</p>
            <Button ref={doneRef} small onClick={close} className="narrow:min-h-hit">Done</Button>
          </div>
        </Modal>
      )}
    </div>
  );
}
