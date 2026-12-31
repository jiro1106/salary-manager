import type { LucideIcon } from "lucide-react";

interface SegmentedProps<T extends string> {
  /** The radio group's form name, unique on the page. */
  name: string;
  /** With an icon, the chip shows only that; the label stays as its name and hover hint. */
  options: { value: T; label: string; icon?: LucideIcon }[];
  value: T;
  onChange: (value: T) => void;
}

/**
 * A row of chips, one chosen. Native radios, so arrow keys come free: the
 * input is visually hidden and the label is the chip. The caller wraps it
 * in a named fieldset.
 */
export default function Segmented<T extends string>({ name, options, value, onChange }: SegmentedProps<T>) {
  return (
    <div className="inline-flex gap-1 rounded-control bg-sunk p-1">
      {options.map((o) => (
        <label
          key={o.value}
          data-hint={o.icon && o.label}
          className={[
            "cursor-pointer rounded-control px-3.5 py-2 text-meta font-semibold",
            "transition-colors duration-fast ease-paper",
            "has-[:focus-visible]:outline has-[:focus-visible]:outline-[3px] has-[:focus-visible]:outline-offset-[3px] has-[:focus-visible]:outline-blue",
            value === o.value ? "bg-card text-ink shadow-field" : "text-ink-soft hover:text-ink",
          ].join(" ")}
        >
          <input
            type="radio"
            name={name}
            value={o.value}
            checked={value === o.value}
            onChange={() => onChange(o.value)}
            className="sr-only"
          />
          {o.icon ? (
            <>
              <o.icon size={18} strokeWidth={2} aria-hidden="true" />
              <span className="sr-only">{o.label}</span>
            </>
          ) : (
            o.label
          )}
        </label>
      ))}
    </div>
  );
}
