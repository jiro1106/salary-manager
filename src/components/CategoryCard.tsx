import { useState } from "react";
import type { CSSProperties } from "react";
import { Category } from "../types";
import { showsBreakdown } from "../lib/allocation";
import { peso, share } from "../lib/format";
import { iconOf } from "../lib/icons";
import { inkOf } from "../lib/palette";
import { PesoField, PercentField } from "./AllotmentFields";
import CategoryActions from "./CategoryActions";
import CategoryBreakdown from "./CategoryBreakdown";

interface CategoryCardProps {
  category: Category;
  salary: number;
  spent: number;
  onChange: (patch: Partial<Category>) => void;
  onRemove: () => void;
  onRemoveSub: (subId: string) => void;
}

export default function CategoryCard({
  category: cat,
  salary,
  spent,
  onChange,
  onRemove,
  onRemoveSub,
}: CategoryCardProps) {
  const [shownFromMenu, setShownFromMenu] = useState(false);
  const Icon = iconOf(cat.icon);
  const catAmount = share(salary, cat.percent);
  const hasBreakdown = showsBreakdown(cat);

  // What is left of this category's budget after its expenses.
  const left = catAmount - spent;
  const isOverspent = left < 0;
  // Under budget the bar is the budget and ink fills what is spent. Over
  // it, the bar is everything spent: ink up to the budget, red past it, so
  // ₱500 of ₱100 reads as four times over and not just "full".
  const inkShare = isOverspent ? catAmount / spent : catAmount > 0 ? spent / catAmount : 0;

  return (
    <article
      className={[
        "relative flex flex-col rounded-slab border border-line bg-card",
        "transition-[transform,border-color] duration-mid ease-paper",
        "hover:-translate-y-[2px] hover:border-line-strong",
        // An open menu has to paint over the cards after this one.
        "has-[[aria-haspopup=menu][aria-expanded=true]]:z-10",
      ].join(" ")}
      // The data owns the colour; components never name an ink.
      style={{ "--c": inkOf(cat.color) } as CSSProperties}
    >
      {/* The category's own ink, filling the head of the card. It carries its own
          radius rather than being clipped by the card, because
          overflow-hidden would cut the focus ring off the menu button. */}
      <div className={`flex-1 bg-cat px-card-x pb-[18px] pt-5 text-on-color pink:bg-card pink:pt-0 ${hasBreakdown ? "rounded-t-slab" : "rounded-slab"}`}>
        {/* In Pink the colour is a gingham strip behind this row only, and the
            icon and name sit on white so the checks never run under them. */}
        <div className="flex items-center gap-[11px] pink:-mx-card-x pink:rounded-t-slab pink:bg-cat pink:bg-gingham pink:px-card-x pink:py-[18px]">
          <span
            aria-hidden="true"
            className="grid h-[34px] w-[34px] flex-none place-items-center rounded-control bg-white/25 pink:bg-card"
          >
            <Icon size={18} strokeWidth={2} className="text-on-color" />
          </span>
          {/* The category name is this card's heading, so the grid gives
              a screen reader a real outline (the wordmark is the h1).
              Preflight strips the heading's own styles, so it adds
              structure only. */}
          <h2 className="min-w-0 flex-1 truncate font-display text-title font-bold">
            <span className="pink:inline-block pink:max-w-full pink:truncate pink:rounded-control pink:bg-card pink:px-2.5 pink:py-1.5 pink:align-top">
              {cat.name}
            </span>
          </h2>
          <CategoryActions
            category={cat}
            salary={salary}
            onChange={onChange}
            onRemove={onRemove}
            onShowBreakdown={() => setShownFromMenu(true)}
          />
        </div>

        {/* One labelled figure, then the meter, then the two inputs to it.
            Over budget is said in words with the overspend as a positive
            amount; a minus sign in the same ink as a healthy balance was
            the only signal before. */}
        {/* Status in green or red on a chip of its own: either ink set
            straight on a face fails (red on the pink face is 2.9:1, green
            on lime 2.9:1). White on the fill clears 4.5:1 for both. */}
        <p
          className={[
            "mt-4 inline-block rounded-full px-2.5 py-0.5 text-label font-bold uppercase tracking-caps",
            isOverspent ? "bg-spent text-on-action" : "bg-lime-deep text-on-action pink:bg-sunk pink:text-ink",
          ].join(" ")}
        >
          {isOverspent ? "Over budget" : "Left"}
        </p>
        <p className="mt-1.5 font-display text-amt font-extrabold">{peso(Math.abs(left))}</p>
        {/* Ink on the same frost as the percent chip: the one fill that
            reads on every face. The overspend is red on that frost, 4.41:1
            on the worst face. */}
        <div aria-hidden="true" className="relative mt-3 h-3 overflow-hidden rounded-full bg-white/55 pink:bg-sunk">
          {isOverspent && (
            <div
              className="absolute inset-0 origin-right bg-spent transition-transform duration-mid ease-paper"
              style={{ transform: `scaleX(${1 - inkShare})` }}
            />
          )}
          <div
            className="absolute inset-0 origin-left bg-on-color pink:bg-[var(--action-text)] transition-transform duration-mid ease-paper"
            style={{ transform: `scaleX(${inkShare})` }}
          />
        </div>
        <div className="mt-1.5 flex flex-wrap items-center justify-between gap-x-3 font-display text-meta">
          <span>{spent > 0 ? `${peso(spent)} spent` : "Nothing spent"}</span>
          <span className="ml-auto flex items-center gap-2">
            of
            <PesoField
              name={cat.name}
              percent={cat.percent}
              locked={cat.fixed != null}
              salary={salary}
              onChange={(percent) => onChange({ percent })}
              tone="colour"
            />
            <span aria-hidden="true">=</span>
            <PercentField
              name={cat.name}
              percent={cat.percent}
              locked={cat.fixed != null}
              onChange={(percent) => onChange({ percent })}
              tone="colour"
            />
          </span>
        </div>
      </div>
      {hasBreakdown && (
        <CategoryBreakdown
          category={cat}
          salary={salary}
          onChange={onChange}
          onRemoveSub={onRemoveSub}
          shownFromMenu={shownFromMenu}
        />
      )}
    </article>
  );
}
