import { useState, useEffect, useId, useMemo, useRef } from "react";
import { CircleCheck, LayoutGrid, Plus, Table2, Trash2, Undo2 } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import type { Category, Config, Expense, ExpenseDraft, Payday, SplitLayout } from "./types";
import { applyFixed } from "./lib/allocation";
import { downloadBackup } from "./lib/backup";
import { peso, share, uid } from "./lib/format";
import { storage } from "./lib/storage";
import { expenseSummary, makeExpense, spentByCategory } from "./lib/expenses";
import { nextColor } from "./lib/palette";
import {
  TEMPLATES,
  Template,
  defaultCategories,
  instantiateTemplate,
  matchTemplate,
  splitOf,
} from "./lib/templates";
import AllocationNotice from "./components/AllocationNotice";
import Button from "./components/Button";
import Calculator from "./components/Calculator";
import Masthead from "./components/Masthead";
import PaydayHeader from "./components/PaydayHeader";
import TemplateGallery from "./components/TemplateGallery";
import Segmented from "./components/Segmented";
import SettingsScreen from "./components/SettingsScreen";
import CategoryList from "./components/CategoryList";
import CategoryTable from "./components/CategoryTable";
import ExpenseDialog from "./components/ExpenseDialog";
import ExpenseHistory from "./components/ExpenseHistory";
import NewPaydayDialog from "./components/NewPaydayDialog";
import PastPaydays from "./components/PastPaydays";
import SpendSummary from "./components/SpendSummary";
import ViewTabs, { Tab, panelId, tabId } from "./components/ViewTabs";

const CONFIG_KEY = "salary-manager:config";

type View = Tab | "templates" | "settings";

const LAYOUTS: { value: SplitLayout; label: string; icon: LucideIcon }[] = [
  { value: "cards", label: "Cards", icon: LayoutGrid },
  { value: "table", label: "Table", icon: Table2 },
];

export default function App() {
  const [view, setView] = useState<View>("salary");
  const addExpenseHelpId = useId();
  const [salary, setSalary] = useState<number>(0);
  const [storedCategories, setCategories] = useState<Category[]>(defaultCategories());
  // Derived, so locked amounts hold through every route that changes the
  // salary or the split: a new payday, the pencil, a load, an undo.
  const categories = useMemo(() => applyFixed(storedCategories, salary), [storedCategories, salary]);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  // When the current payday began. Null until a first salary is saved.
  const [startedAt, setStartedAt] = useState<string | null>(null);
  const [pastPaydays, setPastPaydays] = useState<Payday[]>([]);
  const [splitLayout, setSplitLayout] = useState<SplitLayout>("cards");
  const [savedSplits, setSavedSplits] = useState<Template[]>([]);
  const [newPaydayOpen, setNewPaydayOpen] = useState(false);
  // "new" opens a blank dialog; an expense opens it on that expense to edit.
  const [expenseDialog, setExpenseDialog] = useState<Expense | "new" | null>(null);
  const [calculatorOpen, setCalculatorOpen] = useState(false);
  // Held here, not in ExpenseHistory, so it survives a tab switch. Not
  // stored: a reload starts back on all.
  const [expenseFilter, setExpenseFilter] = useState<string | null>(null);
  // Flipped by the first write that comes back false. Every edit on this
  // page still applies to the screen when storage is blocked, so without
  // this the app looks saved and isn't — the reader finds out by closing
  // the tab. Latching rather than clearing: a browser that refused one
  // write is not a browser to reassure anyone about.
  const [storageBlocked, setStorageBlocked] = useState(false);
  // The last destructive edit to the split, and what it produced. Deleting
  // a category, deleting one of its items and applying a template are the
  // three acts here that throw work away. A dialog alone asks the reader
  // to be certain in advance instead of letting them find out.
  //
  // `next` is kept so the offer can expire on its own: it is the exact
  // array the act produced, and the bar shows only while `storedCategories` is
  // still that array. Any later edit builds a new one and the offer is
  // gone, which is the honest expiry — undoing after an edit would restore
  // a split from before that edit and quietly destroy it, so the undo
  // would be the second destructive act rather than the cure for the first.
  const [undo, setUndo] = useState<{
    prev: Category[];
    next: Category[];
    label: string;
  } | null>(null);
  const skipSave = useRef(true);
  // A short confirmation after each act, so the reader knows it landed.
  // `id` changes on every notice so a repeat of the same text restarts
  // the timer and the entrance instead of silently extending the old one.
  // `loss` marks an act that threw something away (red); everything else
  // added or restored something (green).
  const [toast, setToast] = useState<{ id: number; text: string; loss: boolean } | null>(null);
  const notify = (text: string, loss = false) => setToast({ id: Date.now(), text, loss });

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 2500);
    return () => clearTimeout(t);
  }, [toast]);

  // Shared by startup and restoring a backup, so both read older data alike.
  const loadConfig = (cfg: Config) => {
    if (cfg.salary != null) setSalary(cfg.salary);
    if (cfg.categories) setCategories(cfg.categories);
    const loaded = cfg.expenses ?? [];
    setExpenses(loaded);
    setPastPaydays(cfg.pastPaydays ?? []);
    setSplitLayout(cfg.splitLayout ?? "cards");
    setSavedSplits(cfg.savedSplits ?? []);
    // Data saved before paydays had a start date: its earliest expense, or now.
    const earliest = loaded.map((e) => e.created_at).sort()[0];
    setStartedAt(cfg.startedAt ?? earliest ?? (cfg.salary ? new Date().toISOString() : null));
  };

  useEffect(() => {
    const cfg = storage.get<Config>(CONFIG_KEY);
    if (cfg) loadConfig(cfg);
    setTimeout(() => {
      skipSave.current = false;
    }, 0);
  }, []);

  const config: Config = { salary, categories, expenses, startedAt, pastPaydays, splitLayout, savedSplits };

  useEffect(() => {
    // The guard sits inside save() rather than at the top of the effect: an
    // early return here would skip the listener registration entirely on the
    // mount pass, so nothing would be attached until the first edit.
    const save = () => {
      if (skipSave.current) return;
      if (!storage.set<Config>(CONFIG_KEY, config)) {
        setStorageBlocked(true);
      }
    };
    const t = setTimeout(save, 400);
    // Close the 400ms window: an edit made just before the tab is hidden or
    // closed has to land. visibilitychange is the signal that fires reliably
    // on iOS Safari and on a tab switch; pagehide covers unload and bfcache,
    // including reload. They overlap, which is harmless — save() is idempotent.
    const flush = () => {
      clearTimeout(t);
      save();
    };
    const onVisibility = () => {
      if (document.visibilityState === "hidden") flush();
    };
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("pagehide", flush);
    return () => {
      clearTimeout(t);
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("pagehide", flush);
    };
  }, [salary, categories, expenses, startedAt, pastPaydays, splitLayout, savedSplits]);

  const SplitView = splitLayout === "table" ? CategoryTable : CategoryList;
  const { spent, remaining } = expenseSummary(salary, expenses);
  // A filter on a category that has since been deleted falls back to all.
  const filterCategory = categories.find((c) => c.id === expenseFilter);
  const filterShare = filterCategory ? share(salary, filterCategory.percent) : 0;
  const filterBudget = {
    salary: filterShare,
    ...expenseSummary(filterShare, expenses.filter((e) => e.categoryId === filterCategory?.id)),
  };

  const totalPercent = categories.reduce(
    (s, c) => s + Number(c.percent || 0),
    0,
  );

  // Derived rather than stored, so the masthead chip and the gallery's
  // "already your split" state stay honest the moment a figure changes.
  const currentTemplate = matchTemplate(categories, [...savedSplits, ...TEMPLATES]);

  const updateCategory = (id: string, patch: Partial<Category>) =>
    setCategories((cs) =>
      cs.map((c) => (c.id === id ? { ...c, ...patch } : c)),
    );

  // Every act that throws part of the split away goes through here, so
  // there is one place that knows how to put it back.
  const replaceCategories = (next: Category[], label: string) => {
    setCategories(next);
    setUndo({ prev: categories, next, label });
    notify(label, true);
  };

  const removeCategory = (id: string) => {
    const gone = categories.find((c) => c.id === id);
    replaceCategories(
      categories.filter((c) => c.id !== id),
      `Deleted "${gone?.name ?? "category"}"`,
    );
  };

  const removeSub = (catId: string, subId: string) => {
    const gone = categories.find((c) => c.id === catId)?.subs?.find((s) => s.id === subId);
    replaceCategories(
      categories.map((c) => (c.id === catId ? { ...c, subs: c.subs?.filter((s) => s.id !== subId) } : c)),
      `Deleted "${gone?.name.trim() || "item"}"`,
    );
  };

  const addCategory = () => {
    const color = nextColor(categories.map((c) => c.color));
    setCategories((cs) => [
      ...cs,
      {
        id: uid(),
        name: "New category",
        icon: "Wallet",
        color,
        percent: 0,
      },
    ]);
    notify("Category added");
  };

  // The most destructive act in the app: it replaces the split wholesale,
  // and it is the only one that never asked first. It still doesn't — the
  // gallery is a room you walk into on purpose — but the split you had is
  // now one press away on the other side.
  const applyTemplate = (template: Template) => {
    replaceCategories(
      instantiateTemplate(template),
      `Replaced your split with ${template.name}`,
    );
    setView("split");
  };

  // Saving and deleting only touch the gallery's list. The split in use
  // is a copy, so it stays as it is until a split is applied again.
  const saveSplit = (split: Template) => {
    const exists = savedSplits.some((s) => s.id === split.id);
    setSavedSplits(
      exists ? savedSplits.map((s) => (s.id === split.id ? split : s)) : [...savedSplits, split],
    );
    notify(`${exists ? "Updated" : "Saved"} "${split.name}"`);
  };

  const deleteSplit = (split: Template) => {
    setSavedSplits(savedSplits.filter((s) => s.id !== split.id));
    notify(`Deleted "${split.name}"`, true);
  };

  const addExpense = (draft: ExpenseDraft) => {
    const { expense, errors } = makeExpense(draft, categories, crypto.randomUUID(), new Date().toISOString());
    if (expense) {
      setExpenses((current) => [...current, expense]);
      notify(`Added "${expense.title}"`);
    }
    return errors;
  };

  const updateExpense = (old: Expense, draft: ExpenseDraft) => {
    const { expense, errors } = makeExpense(draft, categories, old.id, old.created_at);
    if (expense) {
      setExpenses((current) => current.map((e) => (e.id === old.id ? expense : e)));
      notify(`Updated "${expense.title}"`);
    }
    return errors;
  };

  const deleteExpense = (id: string) => {
    const gone = expenses.find((expense) => expense.id === id);
    if (!gone) return;
    setExpenses(expenses.filter((expense) => expense !== gone));
    notify(`Deleted "${gone.title}"`, true);
  };

  // The pencil edits this payday. A new payday goes through its own button.
  const saveSalary = (next: number) => {
    setSalary(next);
    if (!startedAt && next) setStartedAt(new Date().toISOString());
  };

  const startNewPayday = (next: number) => {
    const now = new Date().toISOString();
    setPastPaydays((past) => [
      { salary, categories, expenses, startedAt: startedAt ?? now, endedAt: now },
      ...past,
    ]);
    setExpenses([]);
    setSalary(next);
    setStartedAt(now);
    notify("Started new payday");
  };

  // From state rather than storage, so it still works when storage is blocked.
  const exportBackup = () => {
    downloadBackup(config);
    notify("Backup exported");
  };

  // No undo for this or the reset below, so the settings screen asks first.
  const restoreBackup = (backup: Config) => {
    loadConfig(backup);
    setUndo(null);
    setView("salary");
    notify("Backup restored");
  };

  const resetAll = () => {
    setSalary(0);
    setCategories(defaultCategories());
    setExpenses([]);
    setPastPaydays([]);
    setSplitLayout("cards");
    setSavedSplits([]);
    setStartedAt(null);
    setUndo(null);
    setView("salary");
    notify("All data reset", true);
  };

  // Always mounted, empty between notices: a live region has to be
  // registered before content lands in it or the first message goes unread.
  const toastRegion = (
    <div
      role="status"
      className="pointer-events-none fixed inset-x-0 bottom-6 z-50 flex justify-center px-page-x"
    >
      {toast && (
        <p
          key={toast.id}
          className={`flex items-center gap-2 rounded-control px-4 py-3 text-meta font-semibold text-on-action animate-[nala-reveal_200ms_var(--ease)_both] ${toast.loss ? "bg-spent" : "bg-lime-deep"}`}
        >
          {toast.loss ? (
            <Trash2 size={16} strokeWidth={2.2} aria-hidden="true" />
          ) : (
            <CircleCheck size={16} strokeWidth={2.2} aria-hidden="true" />
          )}
          {toast.text}
        </p>
      )}
    </div>
  );

  if (view === "settings") {
    return (
      <>
      <SettingsScreen
        onBack={() => setView(salary ? "expenses" : "salary")}
        onExport={exportBackup}
        onRestore={restoreBackup}
        onReset={resetAll}
      />
      {toastRegion}
      </>
    );
  }

  if (view === "templates") {
    return (
      <>
      <TemplateGallery
        onSelect={applyTemplate}
        onBack={() => setView("split")}
        currentTemplateId={currentTemplate?.id ?? null}
        savedSplits={savedSplits}
        salary={salary}
        onSave={saveSplit}
        onDelete={deleteSplit}
      />
      {toastRegion}
      </>
    );
  }

  return (
    <div className="mx-auto w-full max-w-content px-page-x pb-page-b">
      {/* The wordmark stands on the tabletop rather than resting on a
          deck: the tab bar sits under her and is too shallow to take the
          28px overlap. The template chip is only on
          the Split tab, because it is the split it names. */}
      <Masthead
        titles
        template={
          view === "split"
            ? {
                // Nothing allocated yet reads as an invitation, not as a
                // split called "Custom" with no figures behind it.
                name:
                  currentTemplate?.name ??
                  (categories.length > 0 ? "Custom" : "Choose a template"),
                split: splitOf(categories),
              }
            : undefined
        }
        onOpenGallery={() => setView("templates")}
        onOpenSettings={() => setView("settings")}
        onToggleCalculator={() => setCalculatorOpen((open) => !open)}
      />

      <ViewTabs active={view} onChange={setView} />

      <main>
        {/* The one thing on this page that is genuinely broken rather than
            merely over-allocated, so it takes `alert` and sits above the
            deck instead of inside it: it is not about this payday, it is
            about every payday. It names what stopped working and what that
            costs, and offers no dismissal — there is nothing the reader can
            do here, and a warning about silent data loss that can be
            silenced is the same bug again. */}
        {storageBlocked && (
          <p
            role="alert"
            className="mt-3 rounded-slab border border-line bg-action-tint px-4 py-3 text-meta font-semibold text-action-edge"
          >
            This browser is blocking local storage, so your split and expenses
            are not being saved. They will be gone when you
            close the tab.
          </p>
        )}

        {/* The Salary tab edits this figure; every other tab still names
            it, so what the split and the expenses are measured against is
            never out of sight. Expenses carries it in its own figures row. */}
        {view === "split" && (
          <div className="mt-stack flex flex-wrap items-center justify-between gap-3">
            <p className="flex items-baseline gap-3">
              <span className="text-label font-bold uppercase tracking-caps text-ink-soft">Salary</span>
              <span className="font-display text-title font-bold text-ink tabular-nums">{peso(salary)}</span>
            </p>
            <fieldset>
              <legend className="sr-only">Layout</legend>
              <Segmented name="split-layout" options={LAYOUTS} value={splitLayout} onChange={setSplitLayout} />
            </fieldset>
          </div>
        )}

        {/* One panel, relabelled per tab: only the selected tab's content
            is ever mounted, so there is never a hidden panel to point at. */}
        <div role="tabpanel" id={panelId(view)} aria-labelledby={tabId(view)}>
          {view === "salary" && (
            <div className="mt-stack">
              <PaydayHeader
                salary={salary}
                onSalarySave={saveSalary}
                // Nothing to archive without expenses; the pencil covers that case.
                onStartNewPayday={expenses.length > 0 ? () => setNewPaydayOpen(true) : undefined}
                totalPercent={totalPercent}
                categories={categories}
              />
            </div>
          )}

          {view === "split" && (
            <>
              <AllocationNotice salary={salary} totalPercent={totalPercent} />

              {/* Mounted empty, like the allocation notice above it and for
                  the same reason: a live region has to be registered before
                  anything lands in it or the first message goes unread. Empty it
                  draws no box and takes no margin.

                  It sits above the cards because that is where the loss is
                  visible — a deleted card leaves a gap in the grid below.
                  Switching tabs does not expire it either, since it expires on
                  identity and a tab switch builds no new array. Nothing
                  times it out: an offer that expires while the reader is still
                  working out what happened is not an offer. */}
              <div role="status">
                {undo !== null && undo.next === storedCategories && (
                  <div className="mt-stack flex flex-wrap items-center justify-between gap-3 rounded-slab border border-line bg-card px-card-x py-3.5">
                    <p className="font-display text-meta font-semibold text-ink-soft">
                      {undo.label}
                    </p>
                    <Button
                      small
                      variant="alt"
                      onClick={() => {
                        setCategories(undo.prev);
                        setUndo(null);
                        notify("Split restored");
                      }}
                    >
                      <Undo2 size={15} strokeWidth={2.2} aria-hidden="true" />
                      Undo
                    </Button>
                  </div>
                )}
              </div>

              <SplitView
                categories={categories}
                salary={salary}
                spent={spentByCategory(expenses)}
                onChangeCategory={updateCategory}
                onRemoveCategory={removeCategory}
                onRemoveSub={removeSub}
                onAddCategory={addCategory}
              />
            </>
          )}

          {view === "expenses" && (
            <>
              <section className="mt-stack flex flex-wrap items-end justify-between gap-6 border-b border-line pb-stack">
                {/* One budget at a time: the whole salary under All, or the
                    filtered category's own share. */}
                {filterCategory ? (
                  <SpendSummary
                    name={filterCategory.name}
                    salary={filterBudget.salary}
                    spent={filterBudget.spent}
                    remaining={filterBudget.remaining}
                    className="min-w-0 flex-1"
                  />
                ) : (
                  <SpendSummary salary={salary} spent={spent} remaining={remaining} className="min-w-0 flex-1" />
                )}
                <div className="inline-flex flex-col items-start gap-2 narrow:w-full">
                  <Button
                    small
                    onClick={() => setExpenseDialog("new")}
                    inert={categories.length === 0}
                    disabled={categories.length === 0}
                    aria-describedby={categories.length === 0 ? addExpenseHelpId : undefined}
                    className="narrow:w-full"
                  >
                    <Plus size={15} aria-hidden="true" strokeWidth={2.2} />
                    Add expense
                  </Button>
                  {categories.length === 0 && (
                    <p id={addExpenseHelpId} className="text-meta text-ink-soft">
                      Add a category before recording expenses.
                    </p>
                  )}
                </div>
              </section>

              {/* Keyed on the filter so a new filter starts back at the first page of days. */}
              <ExpenseHistory
                key={filterCategory?.id ?? "all"}
                expenses={expenses}
                categories={categories}
                filter={expenseFilter}
                onFilterChange={setExpenseFilter}
                onEdit={setExpenseDialog}
                onDelete={deleteExpense}
              />

              <PastPaydays
                paydays={pastPaydays}
                onDelete={(gone) => {
                  setPastPaydays((past) => past.filter((p) => p !== gone));
                  notify("Deleted payday", true);
                }}
              />
            </>
          )}
        </div>
      </main>
      {expenseDialog && (
        <ExpenseDialog
          categories={categories}
          expense={expenseDialog === "new" ? undefined : expenseDialog}
          onClose={() => setExpenseDialog(null)}
          onSubmit={(draft) => (expenseDialog === "new" ? addExpense(draft) : updateExpense(expenseDialog, draft))}
        />
      )}
      {newPaydayOpen && (
        <NewPaydayDialog
          salary={salary}
          onConfirm={(next) => {
            startNewPayday(next);
            setNewPaydayOpen(false);
          }}
          onCancel={() => setNewPaydayOpen(false)}
        />
      )}
      {calculatorOpen && <Calculator onClose={() => setCalculatorOpen(false)} />}
      {toastRegion}
    </div>
  );
}
