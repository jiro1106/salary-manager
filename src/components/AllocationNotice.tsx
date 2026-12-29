import { TriangleAlert } from "lucide-react";
import { allocationGap } from "../lib/allocation";
import { pct, peso } from "../lib/format";

interface AllocationNoticeProps {
  salary: number;
  totalPercent: number;
}

const BOX = "mt-stack flex items-center gap-3 rounded-control px-4 py-3 font-display text-ui font-semibold";
const ICON = <TriangleAlert size={22} strokeWidth={2.2} aria-hidden="true" className="flex-none" />;

/**
 * Warns when the split takes more or less than the whole payday: red for
 * over, yellow for money left without a category. Both are solid fills so
 * they read as alerts in either theme. Always
 * mounted, empty when the split fits: a live region has to be registered
 * before content lands in it or the first message goes unread.
 */
export default function AllocationNotice({ salary, totalPercent }: AllocationNoticeProps) {
  const gap = allocationGap(salary, totalPercent);
  const percent = pct(Math.abs(gap?.percent ?? 0));
  const amount = salary > 0 && gap ? peso(Math.abs(gap.amount)) : null;

  return (
    <div role="status">
      {gap && gap.percent < 0 && (
        <div className={`${BOX} bg-spent text-on-action`}>
          {ICON}
          <p>
            {percent === "0" ? "Over by " : `Over by ${percent}%`}
            {amount && (
              <>
                {percent !== "0" && " · "}
                <b className="font-bold">{amount}</b> more than this payday
              </>
            )}
          </p>
        </div>
      )}
      {gap && gap.percent > 0 && (
        <div className={`${BOX} bg-zest text-on-color`}>
          {ICON}
          <p>
            <b className="font-bold">{amount ?? `${percent}%`}</b> not assigned to a category
            {amount && percent !== "0" && ` · ${percent}% left`}
          </p>
        </div>
      )}
    </div>
  );
}
