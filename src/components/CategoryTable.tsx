import { Fragment, useState } from "react";
import { Plus } from "lucide-react";
import { showsBreakdown } from "../lib/allocation";
import { peso, pct, share } from "../lib/format";
import { PesoField, PercentField } from "./AllotmentFields";
import Button from "./Button";
import CategoryActions from "./CategoryActions";
import CategoryBreakdown from "./CategoryBreakdown";
import CategoryList, { CategoryListProps } from "./CategoryList";
import CategoryMark from "./CategoryMark";

const HEAD = "pb-2 pr-0 pt-0 align-bottom text-label font-bold uppercase tracking-caps text-ink-soft";
const CELL = "py-3 pr-0 align-middle";
// Every column after the name: right-aligned, with its gap on the left.
const NUM = "pl-3 text-right narrow:pl-1.5";
// A nine-digit payday can outgrow its column; it wraps rather than running
// into the next one.
const FIGURE = "text-meta font-semibold tabular-nums [overflow-wrap:anywhere]";

/** What is left of a category's budget. Over it, words carry the sign. */
function Balance({ left, suffix = "", className }: { left: number; suffix?: string; className: string }) {
  const over = left < 0;
  return (
    <span className={`${FIGURE} ${over ? "text-over" : "text-ink-soft"} ${className}`}>
      {over ? `Over budget ${peso(-left)}` : `${peso(left)}${suffix}`}
    </span>
  );
}

/** The split as rows, for comparing categories. Same props as the cards. */
export default function CategoryTable(props: CategoryListProps) {
  const { categories, salary, spent, onChangeCategory, onRemoveCategory, onRemoveSub, onAddCategory } = props;
  // The category whose breakdown was last shown from its menu.
  const [shownFromMenuId, setShownFromMenuId] = useState<string>();

  // No rows, no table: the cards' own empty state already says it.
  if (categories.length === 0) return <CategoryList {...props} />;

  const totalPercent = categories.reduce((sum, c) => sum + (Number(c.percent) || 0), 0);
  const totalSpent = categories.reduce((sum, c) => sum + (spent[c.id] ?? 0), 0);

  return (
    <div className="mt-stack">
      {/* Fixed layout, so a long name truncates instead of widening the page.
          The narrow widths leave the name about 90px of a 360px screen. No
          scroll wrapper: it would clip the ⋯ menu. */}
      <table aria-label="Categories" className="w-full table-fixed">
        <thead>
          <tr className="border-b border-line-strong">
            <th scope="col" className={`${HEAD} pl-0 text-left`}>Category</th>
            <th scope="col" className={`${HEAD} ${NUM} w-[104px] narrow:w-[88px]`}>Share</th>
            <th scope="col" className={`${HEAD} ${NUM} w-[136px] narrow:w-[102px]`}>Amount</th>
            <th scope="col" className={`${HEAD} ${NUM} w-[112px] narrow:hidden`}>Spent</th>
            <th scope="col" className={`${HEAD} ${NUM} w-[116px] narrow:hidden`}>Left</th>
            <th scope="col" className={`${HEAD} w-[80px] narrow:w-[32px]`}>
              <span className="sr-only">Actions</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {categories.map((cat) => {
            const hasBreakdown = showsBreakdown(cat);
            const catSpent = spent[cat.id] ?? 0;
            const left = share(salary, cat.percent) - catSpent;
            const setPercent = (percent: number) => onChangeCategory(cat.id, { percent });

            return (
              <Fragment key={cat.id}>
                <tr className={hasBreakdown ? "" : "border-b border-line"}>
                  <th scope="row" className={`${CELL} pl-0 text-left`}>
                    <span className="flex items-center gap-2.5 narrow:gap-1.5">
                      <CategoryMark icon={cat.icon} color={cat.color} small />
                      <span title={cat.name} className="min-w-0 truncate text-ui font-bold narrow:text-meta">
                        {cat.name}
                      </span>
                    </span>
                    <Balance left={left} suffix=" left" className="mt-1 hidden narrow:block" />
                  </th>
                  <td className={`${CELL} ${NUM}`}>
                    <PercentField
                      name={cat.name}
                      percent={cat.percent}
                      locked={cat.fixed != null}
                      onChange={setPercent}
                      tone="sunk"
                      width="w-[5ch] narrow:w-[4ch]"
                    />
                  </td>
                  <td className={`${CELL} ${NUM}`}>
                    <PesoField
                      name={cat.name}
                      percent={cat.percent}
                      locked={cat.fixed != null}
                      salary={salary}
                      onChange={setPercent}
                      tone="sunk"
                      width="w-[9ch] narrow:w-[6ch]"
                    />
                  </td>
                  <td className={`${CELL} ${NUM} ${FIGURE} narrow:hidden`}>{peso(catSpent)}</td>
                  <td className={`${CELL} ${NUM} narrow:hidden`}>
                    <Balance left={left} className="block" />
                  </td>
                  <td className={`${CELL} pl-0`}>
                    {/* Stacked on a phone: side by side would take the name's room. */}
                    <div className="flex items-center justify-end gap-3 narrow:flex-col narrow:items-end narrow:gap-5">
                      <CategoryActions
                        category={cat}
                        salary={salary}
                        onChange={(patch) => onChangeCategory(cat.id, patch)}
                        onRemove={() => onRemoveCategory(cat.id)}
                        onShowBreakdown={() => setShownFromMenuId(cat.id)}
                        tone="card"
                      />
                    </div>
                  </td>
                </tr>
                {hasBreakdown && (
                  <tr className="border-b border-line">
                    {/* Four columns is every one a phone shows; spanning the
                        hidden two there would add empty columns. */}
                    <td colSpan={4} className="p-0">
                      <CategoryBreakdown
                        category={cat}
                        salary={salary}
                        onChange={(patch) => onChangeCategory(cat.id, patch)}
                        onRemoveSub={(subId) => onRemoveSub(cat.id, subId)}
                        shownFromMenu={shownFromMenuId === cat.id}
                        inTable
                      />
                    </td>
                    <td colSpan={2} className="narrow:hidden" />
                  </tr>
                )}
              </Fragment>
            );
          })}
        </tbody>
        <tfoot>
          <tr>
            <th scope="row" className={`${CELL} pl-0 text-left text-ui font-bold narrow:text-meta`}>
              Total
              <span className={`${FIGURE} mt-1 hidden text-ink-soft narrow:block`}>{peso(totalSpent)} spent</span>
            </th>
            <td className={`${CELL} ${NUM} ${FIGURE}`}>{pct(totalPercent)}%</td>
            <td className={`${CELL} ${NUM} ${FIGURE}`}>{peso(share(salary, totalPercent))}</td>
            <td className={`${CELL} ${NUM} ${FIGURE} narrow:hidden`}>{peso(totalSpent)}</td>
            <td className="narrow:hidden" />
            <td />
          </tr>
        </tfoot>
      </table>

      <Button small variant="alt" onClick={onAddCategory} className="mt-4">
        <Plus size={15} strokeWidth={2.2} aria-hidden="true" />
        Add category
      </Button>
    </div>
  );
}
