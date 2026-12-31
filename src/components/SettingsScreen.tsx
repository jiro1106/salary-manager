import { useRef, useState } from "react";
import { Download, RotateCcw, Upload } from "lucide-react";
import Button from "./Button";
import ConfirmDialog from "./ConfirmDialog";
import SubScreen from "./SubScreen";
import type { Config } from "../types";
import { parseBackup } from "../lib/backup";
import { Theme, setTheme, storedTheme } from "../lib/theme";

const THEMES: { value: Theme; label: string }[] = [
  { value: "system", label: "System" },
  { value: "light", label: "Light" },
  { value: "dark", label: "Dark" },
  { value: "pink", label: "Pink" },
];

// No groups and no cards while there are only a few: each setting is a row
// on the page, split from the next by a hairline. Group them under
// headings again once there are enough to need it.
const ROW = "flex flex-wrap items-center justify-between gap-x-6 gap-y-3 py-5";
const NAME = "text-ui font-medium text-ink";
const NOTE = "mt-1 max-w-prose text-meta text-ink-soft";

interface SettingsScreenProps {
  onBack: () => void;
  onExport: () => void;
  onRestore: (backup: Config) => void;
  onReset: () => void;
}

export default function SettingsScreen({ onBack, onExport, onRestore, onReset }: SettingsScreenProps) {
  const [confirming, setConfirming] = useState(false);
  const [theme, setThemeState] = useState<Theme>(storedTheme);
  const fileRef = useRef<HTMLInputElement>(null);
  // A checked backup, waiting on the dialog.
  const [backup, setBackup] = useState<{ fileName: string; config: Config } | null>(null);
  const [fileError, setFileError] = useState(false);

  const readBackup = async (file: File) => {
    const config = parseBackup(await file.text().catch(() => ""));
    setFileError(!config);
    setBackup(config && { fileName: file.name, config });
  };

  return (
    <SubScreen backLabel="Back" onBack={onBack}>
      <h1 className="font-display text-sec font-extrabold">Settings</h1>

      <div className="mt-4 divide-y divide-line">
        <fieldset className="py-5">
          <legend className="sr-only">Theme</legend>
          <p aria-hidden="true" className={NAME}>Theme</p>
          <p className={NOTE}>
            System follows your device. Pink softens the category colours to pastel.
          </p>
          {/* Spans the page column, so its edges line up with the text on the
              left and the buttons on the right of the rows below. */}
          <div className="mt-4 grid grid-cols-4 gap-4 narrow:grid-cols-2">
            {THEMES.map((t) => (
              <label
                key={t.value}
                className={[
                  "cursor-pointer rounded-control text-ui transition-colors duration-fast ease-paper",
                  "has-[:focus-visible]:outline has-[:focus-visible]:outline-[3px] has-[:focus-visible]:outline-offset-[6px] has-[:focus-visible]:outline-blue",
                  theme === t.value ? "font-bold text-ink" : "font-medium text-ink-soft hover:text-ink",
                ].join(" ")}
              >
                <span
                  aria-hidden="true"
                  className={[
                    "block h-20 rounded-control shadow-field",
                    theme === t.value ? "ring-2 ring-ink ring-offset-2 ring-offset-page" : "",
                  ].join(" ")}
                  style={{ background: `var(--swatch-${t.value})` }}
                />
                <span className="flex min-h-hit items-center gap-2 pt-1">
                  <input
                    type="radio"
                    name="theme"
                    value={t.value}
                    checked={theme === t.value}
                    onChange={() => {
                      setThemeState(t.value);
                      setTheme(t.value);
                    }}
                    className="h-4 w-4 flex-none cursor-pointer accent-ink focus-visible:outline-none"
                  />
                  {t.label}
                </span>
              </label>
            ))}
          </div>
        </fieldset>

        <div className={ROW}>
          <div className="min-w-0">
            <h2 className={NAME}>Back up your data</h2>
            <p className={NOTE}>
              Saves a file with your salary, categories, expenses, past paydays
              and saved splits. Anyone who opens it can read them, so keep it
              somewhere private.
            </p>
          </div>
          <Button small variant="alt" onClick={onExport}>
            <Download size={15} strokeWidth={2.2} aria-hidden="true" />
            Export
          </Button>
        </div>

        <div className={ROW}>
          <div className="min-w-0">
            <h2 className={NAME}>Restore from a backup</h2>
            <p className={NOTE}>Replaces what is in Nala now with what is in the file.</p>
            {fileError && (
              <p role="alert" className="mt-1 max-w-prose text-meta text-action-edge">
                That file is damaged or is not a Nala backup. Nothing was changed.
              </p>
            )}
          </div>
          <input
            ref={fileRef}
            type="file"
            accept=".json,application/json"
            aria-label="Backup file"
            hidden
            onChange={(e) => {
              const file = e.target.files?.[0];
              // Cleared so choosing the same file again still fires a change.
              e.target.value = "";
              setFileError(false);
              if (file) void readBackup(file);
            }}
          />
          <Button small variant="alt" onClick={() => fileRef.current?.click()}>
            <Upload size={15} strokeWidth={2.2} aria-hidden="true" />
            Choose file
          </Button>
        </div>

        <div className={ROW}>
          <div className="min-w-0">
            <h2 className={NAME}>Reset all data</h2>
            <p className={NOTE}>
              Clears your salary, every category, every expense, past paydays
              and saved splits, and starts over from the default split.
            </p>
          </div>
          <Button small variant="danger" onClick={() => setConfirming(true)}>
            <RotateCcw size={15} strokeWidth={2.2} aria-hidden="true" />
            Reset
          </Button>
        </div>
      </div>

      <ConfirmDialog
        open={backup !== null}
        title="Restore this backup?"
        description={`Your current salary, categories, expenses, past paydays and saved splits are replaced with "${backup?.fileName}". This cannot be undone.`}
        confirmLabel="Restore backup"
        danger
        onConfirm={() => {
          if (backup) onRestore(backup.config);
        }}
        onCancel={() => setBackup(null)}
      />

      {/* No undo behind it, so it keeps the dialog: there is nothing left
          for an undo bar to restore from. */}
      <ConfirmDialog
        open={confirming}
        title="Reset all data?"
        description="Your salary, categories, expenses, past paydays and saved splits are erased. This cannot be undone."
        confirmLabel="Reset everything"
        danger
        onConfirm={() => {
          setConfirming(false);
          onReset();
        }}
        onCancel={() => setConfirming(false)}
      />
    </SubScreen>
  );
}
