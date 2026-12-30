import type { Template } from "./lib/templates";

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
