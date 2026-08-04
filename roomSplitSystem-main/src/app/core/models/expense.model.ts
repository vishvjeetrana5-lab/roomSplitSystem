export type ExpenseCategory = 'Groceries' | 'Electricity' | 'Rent' | 'Water' | 'Kitchen' | 'Internet' | 'Other';
export type SplitMethod = 'equal' | 'custom' | 'percentage';
export type SplitStatus = 'paid' | 'unpaid';

export interface Expense {
  id: number;
  amount: number;
  description: string;
  category: ExpenseCategory;
  paidBy: number;
  paidByName?: string;
  date: string;
  splitMethod: SplitMethod;
  splits?: ExpenseSplit[];
  totalMembers?: number;
}

export interface ExpenseSplit {
  id: number;
  expenseId: number;
  userId: number;
  userName?: string;
  userInitials?: string;
  userColor?: string;
  shareAmount: number;
  status: SplitStatus;
}

export interface AddExpenseRequest {
  amount: number;
  description: string;
  category: ExpenseCategory;
  paidBy: number;
  date: string;
  splitMethod: SplitMethod;
  customSplits?: { userId: number; amount: number }[];
}

export interface DashboardStats {
  totalSpent: number;
  totalOwed: number;
  totalToReceive: number;
  netBalance: number;
  monthlyExpenses: number;
  settledCount: number;
  pendingCount: number;
  memberCount: number;
}

export interface Balance {
  userId: number;
  userName: string;
  userInitials: string;
  userColor: string;
  amount: number;
  direction: 'owe' | 'receive';
  status: 'pending' | 'settled';
}

export interface CategoryBreakdown {
  category: ExpenseCategory;
  amount: number;
  percentage: number;
  color: string;
}

export const CATEGORY_META: Record<ExpenseCategory, { icon: string; color: string; colorVar: string }> = {
  'Groceries':   { icon: 'ti-shopping-cart', color: '#6ee7b7', colorVar: 'var(--accent2)' },
  'Electricity': { icon: 'ti-bolt',          color: '#fbbf24', colorVar: 'var(--warn)' },
  'Rent':        { icon: 'ti-home',          color: '#a78bfa', colorVar: 'var(--purple)' },
  'Water':       { icon: 'ti-droplet',       color: '#4f8ef7', colorVar: 'var(--accent)' },
  'Kitchen':     { icon: 'ti-tools-kitchen-2', color: '#fb923c', colorVar: '#fb923c' },
  'Internet':    { icon: 'ti-wifi',          color: '#67e8f9', colorVar: '#67e8f9' },
  'Other':       { icon: 'ti-package',       color: '#7a8299', colorVar: 'var(--muted)' }
};

// ─── BACKEND RESPONSE SHAPES ────────────────────────────────────────────────
// GET/POST /api/expenses -> { status, message, expense?, expenses? }

export interface ApiExpenseSplit {
  id: number;
  expenseId: number;
  userId: number;
  userName?: string;
  shareAmount: number;
  status: 'PAID' | 'UNPAID';
}

export interface ApiExpense {
  id: number;
  amount: number;
  description: string;
  category: string;
  paidBy: number;
  paidByName?: string;
  date: string;
  splitMethod: string;
  totalMembers?: number;
  splits?: ApiExpenseSplit[];
  createdAt?: string;
}

export interface ApiExpenseResponse {
  status: number;
  message: string;
  expense?: ApiExpense;
  expenses?: ApiExpense[];
}
export interface ApiCategoryBreakdown {
  category: string;
  amount: number;
  percentage: number;
}

export interface DashboardApiResponse {
  status: number;
  message: string;
  stats: DashboardStats;
  recentExpenses: ApiExpense[];
  categoryBreakdown: ApiCategoryBreakdown[];
}

export interface ReportApiResponse {
  status: number;
  message: string;
  totalAmount: number;
  totalExpenses: number;
  expenses: ApiExpense[];
  categoryBreakdown: ApiCategoryBreakdown[];
}
export interface SettlementMatrixEntry {
  userId: number;
  name: string;
  initials: string;
  color: string;
  paid: number;
  share: number;
  net: number;
  isYou: boolean;
}

export interface BalancesApiResponse {
  status: number;
  message: string;
  owe: Balance[];
  receive: Balance[];
  matrix: SettlementMatrixEntry[];
}