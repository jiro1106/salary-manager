import { useId, useRef, useState } from "react";
import type { FormEvent, ReactNode } from "react";
import { Plus, Trash2 } from "lucide-react";
import { uid } from "../lib/format";
import { nextColor } from "../lib/palette";
import type { Template, TemplateCategoryDef } from "../lib/templates";
import AllocationNotice from "./AllocationNotice";
import { PercentField, PesoField } from "./AllotmentFields";
import Button from "./Button";
import { Field, fieldClass } from "./ExpenseDialog";
import IconButton from "./IconButton";
import SubScreen from "./SubScreen";

interface SplitBuilderProps {
  /** The saved split to edit, or nothing to start a new one. */
  split?: Template;
  salary: number;
  onSave: (split: Template) => void;
  onBack: () => void;
}

/** A category being edited. The id only keys the row and is dropped on save. */
type Row = TemplateCategoryDef & { id: string };

const newRow = (used: string[]): Row => ({
  id: uid(),
  name: "",
  icon: "Wallet",
  color: nextColor(used),
  percent: 0,
});

/** Lines a control up with the Field beside it. The control names itself, so this label is for the eye only. */
function Column({ label, className = "", children }: { label: string; className?: string; children: ReactNode }) {
  return (
    <div className={className}>
      <span aria-hidden="true" className="text-meta font-bold text-ink">{label}</span>
      <div className="mt-1 flex h-control items-center">{children}</div>
    </div>
  );
}

/** Builds a split for the gallery. It never touches the split in use. */
export default function SplitBuilder({ split, salary, onSave, onBack }: SplitBuilderProps) {
  const [name, setName] = useState(split?.name ?? "");
  const [rows, setRows] = useState<Row[]>(
    () => split?.categories.map((c) => ({ ...c, id: uid() })) ?? [newRow([])],
  );
  // Keyed by field: "name", "categories", or a row's id.
  const [errors, setErrors] = useState<Record<string, string | undefined>>({});
  const addRef = useRef<HTMLButtonElement>(null);
  const formId = useId();
  const fieldId = (key: string) => `${formId}-${key}`;

  const clearError = (key: string) => setErrors((current) => ({ ...current, [key]: undefined }));
  const updateRow = (id: string, patch: Partial<Row>) =>
    setRows((current) => current.map((row) => (row.id === id ? { ...row, ...patch } : row)));

  const addRow = () => {
    setRows([...rows, newRow(rows.map((row) => row.color))]);
    clearError("categories");
  };

  const removeRow = (id: string) => {
    setRows(rows.filter((row) => row.id !== id));
    // The pressed button is about to unmount, which would drop focus to the page.
    addRef.current?.focus();
  };

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const found: Record<string, string> = {};
    if (!name.trim()) found.name = "Give the split a name.";
    if (rows.length === 0) found.categories = "Add at least one category.";
    for (const row of rows) {
      if (!row.name.trim()) found[row.id] = "Give the category a name.";
    }
    setErrors(found);

    const first = ["name", "categories", ...rows.map((row) => row.id)].find((key) => found[key]);
    if (first) {
      document.getElementById(`${fieldId(first)}-field`)?.focus();
      return;
    }
    onSave({
      id: split?.id ?? uid(),
      name: name.trim(),
      description: split?.description ?? "Your own split.",
      categories: rows.map(({ id: _id, ...category }) => ({ ...category, name: category.name.trim() })),
    });
  };

  const nameInput = (key: string, value: string, onChange: (value: string) => void) => (
    <input
      id={`${fieldId(key)}-field`}
      type="text"
      autoComplete="off"
      // The control that opened this screen is gone, so focus starts on the first field.
      autoFocus={key === "name"}
      aria-invalid={errors[key] ? true : undefined}
      aria-describedby={errors[key] ? `${fieldId(key)}-error` : undefined}
      // On the page rather than in a dialog, so it takes the same ground as the figures beside it.
      className={`${fieldClass} !bg-card`}
      value={value}
      onChange={(event) => {
        onChange(event.target.value);
        clearError(key);
      }}
    />
  );

  return (
    <SubScreen backLabel="Back to splits" onBack={onBack}>
      <h1 className="font-display text-sec font-extrabold">
        {split ? "Edit split" : "Create your own split"}
      </h1>
      <p className="mt-2 max-w-prose text-meta text-ink-soft">
        Saving adds it to your splits. The split you are using now is not changed.
        {salary <= 0 && <span className="mt-1 block">Set a salary first to enter amounts in pesos.</span>}
      </p>

      <form className="mt-stack" onSubmit={submit} noValidate>
        <Field id={fieldId("name")} label="Split name" error={errors.name}>
          {nameInput("name", name, setName)}
        </Field>

        <div className="mt-stack divide-y divide-line border-y border-line">
          {rows.map((row, i) => {
            const position = `Category ${i + 1}`;
            const label = row.name.trim() || position;
            return (
              // The group tells rows apart when two categories share a name.
              <div key={row.id} role="group" aria-label={position} className="flex flex-wrap gap-3 py-4">
                <div className="min-w-0 flex-1 narrow:basis-full">
                  <Field id={fieldId(row.id)} label={position} error={errors[row.id]}>
                    {nameInput(row.id, row.name, (value) => updateRow(row.id, { name: value }))}
                  </Field>
                </div>
                <Column label="Amount">
                  <PesoField
                    name={label}
                    percent={row.percent}
                    salary={salary}
                    onChange={(percent) => updateRow(row.id, { percent })}
                    width="w-[8ch]"
                  />
                </Column>
                <Column label="Share">
                  <PercentField
                    name={label}
                    percent={row.percent}
                    onChange={(percent) => updateRow(row.id, { percent })}
                  />
                </Column>
                <Column label={"\u00a0"} className="ml-auto pr-2.5">
                  <IconButton label={`Remove ${label}`} hint="Remove" danger onClick={() => removeRow(row.id)}>
                    <Trash2 size={16} strokeWidth={1.8} aria-hidden="true" />
                  </IconButton>
                </Column>
              </div>
            );
          })}
          <div className="py-4">
            <Button
              ref={addRef}
              id={`${fieldId("categories")}-field`}
              variant="alt"
              small
              onClick={addRow}
              aria-describedby={errors.categories ? `${fieldId("categories")}-error` : undefined}
            >
              <Plus size={15} strokeWidth={2.2} aria-hidden="true" />
              Add category
            </Button>
            {errors.categories && (
              <p id={`${fieldId("categories")}-error`} className="mt-3 text-meta text-action-edge">
                {errors.categories}
              </p>
            )}
          </div>
        </div>

        <AllocationNotice salary={salary} totalPercent={rows.reduce((sum, row) => sum + row.percent, 0)} />

        <div className="mt-stack flex flex-wrap justify-end gap-3">
          <Button variant="alt" small onClick={onBack}>Cancel</Button>
          <Button type="submit" small>Save split</Button>
        </div>
      </form>
    </SubScreen>
  );
}
