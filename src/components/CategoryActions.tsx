import { useState } from "react";
import type { Category } from "../types";
import CategoryDialog from "./CategoryDialog";
import CategoryMenu from "./CategoryMenu";
import ConfirmDialog from "./ConfirmDialog";

interface CategoryActionsProps {
  category: Category;
  onChange: (patch: Partial<Category>) => void;
  onRemove: () => void;
  /** Sitting on the category's own colour (default), or on card. */
  tone?: "card" | "colour";
}

/** A category's ⋯ menu and the rename and delete dialogs it opens. */
export default function CategoryActions({ category: cat, onChange, onRemove, tone }: CategoryActionsProps) {
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);

  return (
    <>
      <CategoryMenu
        name={cat.name}
        onEdit={() => setEditOpen(true)}
        onDelete={() => setConfirmOpen(true)}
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
        title={`Delete "${cat.name}"?`}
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
