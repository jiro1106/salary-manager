import { share } from "../lib/format";
import NumberField from "./NumberField";

interface AllotmentFieldProps {
  /** The category's name, for the field's label. */
  name: string;
  percent: number;
  /** Both fields report a percent, whichever unit was typed. */
  onChange: (percent: number) => void;
  /** Fixed in pesos: shown, not editable, until it is unlocked. */
  locked?: boolean;
  tone?: "card" | "sunk" | "colour";
  width?: string;
}

/*
 * Two linked fields for the same allotment. Percent is what is stored, so
 * a peso entry is converted to it and the allotment keeps its share when
 * the salary changes. With no salary there is no percent to derive, so
 * the peso field is off.
 */

export function PesoField({
  name,
  percent,
  salary,
  onChange,
  locked,
  tone,
  width = "w-[6ch]",
}: AllotmentFieldProps & { salary: number }) {
  return (
    <NumberField
      value={Math.round(share(salary, percent) * 100) / 100}
      onChange={(amount) => onChange((amount * 100) / salary)}
      label={salary > 0 ? `${name}: amount of this payday` : `${name}: amount, set a salary first`}
      unit="₱"
      tone={tone}
      width={width}
      disabled={locked || salary <= 0}
    />
  );
}

export function PercentField({ name, percent, onChange, locked, tone, width = "w-[5ch]" }: AllotmentFieldProps) {
  return (
    <NumberField
      value={percent}
      onChange={onChange}
      label={`${name}: share of this payday`}
      unit="%"
      tone={tone}
      width={width}
      disabled={locked}
    />
  );
}
