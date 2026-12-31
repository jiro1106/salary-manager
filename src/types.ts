import type { Template } from "./lib/templates";

/** One item of a category's breakdown. */
export interface SubCategory {
  id: string;
  name: string;
  /** Share of the category, not of the payday. */
  percent: number;
}

export interface Category {
  id: string;
  name: string;
  icon:
    | "PiggyBank"
    | "Wallet"
    | "ShoppingBag"
    | "GraduationCap"
    | "Landmark"
    | "CreditCard"
    | "TrendingUp";
  color: string;
  /** Share of the payday. For a locked category it follows `fixed`: see `applyFixed`. */
  percent: number;
  /** Set when the category is locked: its amount in pesos, whatever the payday. */
  fixed?: number;
  /** The category broken down into items, if the user chose to. */
  subs?: SubCategory[];
  /** The breakdown is hidden. Its items are kept for when it is shown again. */
  subsHidden?: boolean;
}

export interface Expense {
  id: string;
  title: string;
  amount: number;
  categoryId: string;
  categoryName: string;
  created_at: string;
}

export interface ExpenseDraft {
  title: string;
  amount: string;
  categoryId: string;
}

export interface ExpenseErrors {
  title?: string;
  amount?: string;
  categoryId?: string;
}

/** A closed payday, kept read-only with the categories as they were when it closed. */
export interface Payday {
  salary: number;
  categories: Category[];
  expenses: Expense[];
  startedAt: string;
  endedAt: string;
}

/** How the Split tab lists its categories. */
export type SplitLayout = "cards" | "table";

export interface Config {
  salary: number;
  categories: Category[];
  expenses?: Expense[];
  startedAt?: string | null;
  pastPaydays?: Payday[];
  splitLayout?: SplitLayout;
  /** Splits the user built, listed in the gallery beside the shipped ones. */
  savedSplits?: Template[];
}
