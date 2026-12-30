import { useState } from "react";
import { RotateCcw } from "lucide-react";
import Button from "./Button";
import ConfirmDialog from "./ConfirmDialog";
import Segmented from "./Segmented";
import SubScreen from "./SubScreen";
import { Theme, setTheme, storedTheme } from "../lib/theme";

const THEMES: { value: Theme; label: string }[] = [
  { value: "system", label: "System" },
  { value: "light", label: "Light" },
  { value: "dark", label: "Dark" },
];

// No groups and no cards while there are only two: each setting is a row
// on the page, split from the next by a hairline. Group them under
// headings again once there are enough to need it.
const ROW = "flex flex-wrap items-center justify-between gap-x-6 gap-y-3 py-5";
const NAME = "text-ui font-medium text-ink";
const NOTE = "mt-1 max-w-prose text-meta text-ink-soft";

interface SettingsScreenProps {
  onBack: () => void;
  onReset: () => void;
}

export default function SettingsScreen({ onBack, onReset }: SettingsScreenProps) {
  const [confirming, setConfirming] = useState(false);
  const [theme, setThemeState] = useState<Theme>(storedTheme);

  return (
    <SubScreen backLabel="Back" onBack={onBack}>
      <h1 className="font-display text-sec font-extrabold">Settings</h1>

      <div className="mt-4 divide-y divide-line">
        <fieldset className={ROW}>
          <legend className="sr-only">Theme</legend>
          <div className="min-w-0">
            <p aria-hidden="true" className={NAME}>Theme</p>
            <p className={NOTE}>
              System follows your device. Category colours stay the same in both.
            </p>
          </div>
          <Segmented
            name="theme"
            options={THEMES}
            value={theme}
            onChange={(next) => {
              setThemeState(next);
              setTheme(next);
            }}
          />
        </fieldset>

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

      {/* The one act in the app with no undo behind it, so it keeps the
          dialog: there is nothing left for an undo bar to restore from. */}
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
