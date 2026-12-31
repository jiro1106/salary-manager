import { useState } from "react";
import type { CSSProperties } from "react";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { pct } from "../lib/format";
import { inkOf } from "../lib/palette";
import { TEMPLATES, Template } from "../lib/templates";
import Button from "./Button";
import CategoryMark from "./CategoryMark";
import ConfirmDialog from "./ConfirmDialog";
import IconButton from "./IconButton";
import SplitBuilder from "./SplitBuilder";
import SubScreen from "./SubScreen";

interface TemplateGalleryProps {
  onSelect: (template: Template) => void;
  onBack: () => void;
  /** The split already in use, so its card can say so. */
  currentTemplateId: string | null;
  /** Splits the user built, listed ahead of the shipped ones. */
  savedSplits: Template[];
  salary: number;
  onSave: (split: Template) => void;
  onDelete: (split: Template) => void;
}

export default function TemplateGallery({
  onSelect,
  onBack,
  currentTemplateId,
  savedSplits,
  salary,
  onSave,
  onDelete,
}: TemplateGalleryProps) {
  const [pending, setPending] = useState<Template | null>(null);
  const [deleting, setDeleting] = useState<Template | null>(null);
  // "new" opens a blank builder; a saved split opens it on that split to edit.
  const [building, setBuilding] = useState<Template | "new" | null>(null);

  if (building) {
    return (
      <SplitBuilder
        split={building === "new" ? undefined : building}
        salary={salary}
        onSave={(split) => {
          onSave(split);
          setBuilding(null);
        }}
        onBack={() => setBuilding(null)}
      />
    );
  }

  return (
    <SubScreen backLabel="Back to your split" onBack={onBack}>
      {/* The one real section break on the screen, so it holds the widest
          gap here: everything above it is the page header, tight enough to
          read as one block, and below it the cards start.

          Centred, against the left-aligned habit of the rest of the app,
          because this screen is a chooser: a symmetric grid of cards under
          a symmetric header. The measure still caps the prose at 52ch, so
          centring moves the block rather than stretching the lines. */}
      <div className="mx-auto mb-[34px] max-w-measure text-center">
        {/* Centred tracked caps need the trailing letter-space cancelled,
            or the word sits half a space left of true centre. */}
        <p className="indent-caps text-label uppercase tracking-caps text-ink-soft">
          Splits
        </p>
        <h1 className="mt-1.5 font-display text-sec font-extrabold">
          Choose a split
        </h1>
        {/* "Replaces" on purpose: the card's button says "Replace my
            split" and the dialog says the categories "are replaced", so
            the screen names the consequence with one verb throughout. */}
        <p className="mt-2.5 text-meta text-ink-soft">
          Create your own or use a ready-made one. Using a split replaces all
          your categories and their items. Your salary and expenses are not
          affected, and you can always edit the figures afterwards.
        </p>
      </div>

      <div className="grid grid-cols-[repeat(auto-fit,minmax(268px,1fr))] items-stretch gap-gutter">
        <button
          type="button"
          onClick={() => setBuilding("new")}
          className={[
            "grid min-h-[120px] place-content-center justify-items-center gap-1 self-stretch p-6",
            "rounded-slab border-2 border-dashed border-line-strong bg-transparent text-ink-soft",
            "font-display text-meta font-extrabold",
            "transition-[transform,border-color,background-color,color] duration-mid ease-paper",
            "hover:-translate-y-[2px] hover:border-action hover:bg-tile-hover hover:text-action-edge",
          ].join(" ")}
        >
          <Plus size={22} strokeWidth={2.2} aria-hidden="true" />
          Create your own
        </button>

        {[...savedSplits, ...TEMPLATES].map((t) => {
          const isCurrent = t.id === currentTemplateId;
          const isSaved = savedSplits.includes(t);
          const unassigned = 100 - t.categories.reduce((sum, c) => sum + c.percent, 0);

          return (
            <article
              key={t.id}
              className={[
                "flex flex-col rounded-slab border bg-card p-6",
                "transition-[transform,border-color] duration-mid ease-paper",
                // The split you are on is ringed rather than raised;
                // outline draws outside the box, so nothing shifts.
                isCurrent
                  ? "border-blue outline outline-2 -outline-offset-2 outline-blue"
                  : "border-line hover:-translate-y-[2px] hover:border-line-strong",
              ].join(" ")}
            >
              {/* the split itself, at a glance, in the inks it will use */}
              <span
                aria-hidden="true"
                className="flex h-10 overflow-hidden rounded-control"
              >
                {/* Keyed by index here and below: a split may repeat a name. */}
                {t.categories.map((c, i) => (
                  <i
                    key={i}
                    style={
                      { "--c": inkOf(c.color), flexGrow: c.percent } as CSSProperties
                    }
                    className="basis-0 bg-cat"
                  />
                ))}
                {unassigned > 0 && (
                  <i style={{ flexGrow: unassigned }} className="basis-0 bg-sunk-deep" />
                )}
              </span>

              <div className="mt-[18px] flex items-start justify-between gap-3">
                <h2 className="min-w-0 break-words font-display text-title font-bold">
                  {t.name}
                </h2>
                {isSaved && (
                  // gap-5 cancels the buttons' pull-back, so their 44px targets do not overlap.
                  <div className="flex flex-none gap-5">
                    <IconButton label={`Edit ${t.name}`} hint="Edit" onClick={() => setBuilding(t)}>
                      <Pencil size={16} strokeWidth={1.8} aria-hidden="true" />
                    </IconButton>
                    <IconButton label={`Delete ${t.name}`} hint="Delete" danger onClick={() => setDeleting(t)}>
                      <Trash2 size={16} strokeWidth={1.8} aria-hidden="true" />
                    </IconButton>
                  </div>
                )}
              </div>
              <p className="mt-1.5 text-meta text-ink-soft">{t.description}</p>

              {/* What the bar is actually made of. This replaced a bare
                  "50 / 30 / 20", which named a shape without naming a
                  single category — and, being inside an aria-hidden bar,
                  was the only place the split existed as text. */}
              <ul className="mb-5 mt-4 border-t border-line-soft pt-3.5">
                {t.categories.map((c, i) => (
                  <li key={i} className="flex items-center gap-2.5 py-[5px] text-meta">
                    <CategoryMark icon={c.icon} color={c.color} small />
                    <span className="min-w-0 truncate">{c.name}</span>
                    <span className="ml-auto flex-none font-bold">
                      {pct(c.percent)}%
                    </span>
                  </li>
                ))}
              </ul>

              {/* auto pushes the action to the card floor, so every card
                  in a row lines its button up however long the copy runs */}
              {isCurrent ? (
                <Button small inert className="mt-auto self-start">
                  Already your split
                </Button>
              ) : (
                <Button
                  small
                  onClick={() => setPending(t)}
                  className="mt-auto self-start"
                >
                  Replace my split
                </Button>
              )}
            </article>
          );
        })}
      </div>

      <ConfirmDialog
        open={pending !== null}
        title={pending ? `Replace your split with "${pending.name}"?` : ""}
        description="Your current categories and all their items are replaced. Your salary and expenses stay as they are."
        confirmLabel="Replace my split"
        onConfirm={() => {
          if (pending) onSelect(pending);
          setPending(null);
        }}
        onCancel={() => setPending(null)}
      />

      <ConfirmDialog
        open={deleting !== null}
        title={deleting ? `Delete "${deleting.name}"?` : ""}
        description="It is removed from your saved splits. The split in use is not changed."
        confirmLabel="Delete split"
        danger
        onConfirm={() => {
          if (deleting) onDelete(deleting);
          setDeleting(null);
        }}
        onCancel={() => setDeleting(null)}
      />
    </SubScreen>
  );
}
