import { allocationGap } from "../lib/allocation";
import { pct, peso } from "../lib/format";

interface AllocationNoticeProps {
  salary: number;
  totalPercent: number;
}

const BOX = "mt-stack max-w-prose rounded-control px-3.5 py-[9px] font-display text-meta font-semibold";

/**
 * Says when the split takes more or less than the whole payday. Always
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
        <p className={`${BOX} bg-action-tint text-action-edge`}>
          {percent === "0" ? "Over by " : `Over by ${percent}%`}
          {amount && (
            <>
              {percent !== "0" && " · "}
              <b className="font-bold">{amount}</b> more than this payday
            </>
          )}
        </p>
      )}
      {gap && gap.percent > 0 && (
        <p className={`${BOX} bg-sunk text-ink`}>
          <b className="font-bold">{amount ?? `${percent}%`}</b> not assigned to a category
          {amount && percent !== "0" && ` · ${percent}% left`}
        </p>
      )}
    </div>
  );
}
