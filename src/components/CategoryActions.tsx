import { useState } from "react";
import { Lock, LockOpen } from "lucide-react";
import type { Category } from "../types";
import { showsBreakdown } from "../lib/allocation";
import { peso, plural, share, uid } from "../lib/format";
import CategoryDialog from "./CategoryDialog";
import CategoryMenu from "./CategoryMenu";
import ConfirmDialog from "./ConfirmDialog";
import IconButton from "./IconButton";

interface CategoryActionsProps {
  category: Category;
  salary: number;
  onChange: (patch: Partial<Category>) => void;
  onRemove: () => void;
  /** The menu is about to show the breakdown. */
  onShowBreakdown: () => void;
  /** Sitting on the category's own colour (default), or on card. */
  tone?: "card" | "colour";
}

/** A category's lock, its ⋯ menu, and the rename and delete dialogs that opens. */
export default function CategoryActions({ category: cat, salary, onChange, onRemove, onShowBreakdown, tone = "colour" }: CategoryActionsProps) {
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const locked = cat.fixed != null;
  const breakdownShown = showsBreakdown(cat);
  const amount = share(salary, cat.percent);

  return (
    <>
      {/* With no salary there is no amount to lock, only one to unlock. */}
      {(locked || salary > 0) && (
        <IconButton
          label={
            locked
              ? `Unlock ${cat.name}, fixed at ${peso(cat.fixed!)}`
              : `Lock ${cat.name} at ${peso(amount)} every payday`
          }
          hint={locked ? "Unlock amount" : "Lock amount"}
          // Unlocking keeps the share it had, so nothing moves until the next edit.
          onClick={() => onChange(locked ? { fixed: undefined, percent: cat.percent } : { fixed: amount })}
          tone={tone}
        >
          {locked ? (
            <Lock size={17} strokeWidth={2.4} aria-hidden="true" />
          ) : (
            <LockOpen size={17} strokeWidth={1.8} aria-hidden="true" />
          )}
        </IconButton>
      )}

      <CategoryMenu
        name={cat.name}
        onEdit={() => setEditOpen(true)}
        onDelete={() => setConfirmOpen(true)}
        breakdownShown={breakdownShown}
        // Hiding keeps the items. Showing starts a first one if there are none.
        onToggleBreakdown={() => {
          if (!breakdownShown) onShowBreakdown();
          onChange({
            subsHidden: breakdownShown,
            ...(!cat.subs?.length && { subs: [{ id: uid(), name: "", percent: 0 }] }),
          });
        }}
        tone={tone}
      />

      {editOpen && (
        <CategoryDialog
          name={cat.name}
          onClose={() => setEditOpen(false)}
          onSave={(name) => onChange({ name })}
        />
      )}

      <ConfirmDialog
        open={confirmOpen}
        title={`Delete "${cat.name}"${cat.subs?.length ? ` and its ${plural(cat.subs.length, "item")}` : ""}?`}
        // The dialog survives undo because the two answer different
        // questions: it names what is about to go (a card, and everything
        // filed under it), and the undo bar catches the reader who said
        // yes to that and meant no.
        description={`Its ${Math.round(Number(cat.percent) || 0)}% goes back to unassigned. You can undo this straight after.`}
        confirmLabel="Delete category"
        danger
        onConfirm={() => {
          setConfirmOpen(false);
          onRemove();
        }}
        onCancel={() => setConfirmOpen(false)}
      />
    </>
  );
}
