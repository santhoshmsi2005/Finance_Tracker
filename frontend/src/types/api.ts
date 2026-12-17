export type TransactionType = "INCOME" | "EXPENSE";
export type PaymentMethod = "CASH" | "UPI" | "CARD" | "BANK_TRANSFER" | "OTHER";
export type ThemePreference = "LIGHT" | "DARK" | "SYSTEM";

export interface PaginationMeta {
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
}

export interface ApiSuccessEnvelope<T, M = Record<string, unknown>> {
  success: true;
  data: T;
  meta?: M;
}

export interface ApiErrorEnvelope {
  success: false;
  error: {
    code: string;
    message: string;
    details?: {
      fields?: Record<string, string[]>;
      [key: string]: unknown;
    };
  };
}

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  currency: string;
  theme: ThemePreference;
}

export interface CategoryDto {
  id: string;
  name: string;
  type: TransactionType;
  icon: string | null;
  color: string | null;
  isDefault: boolean;
  transactionCount: number;
  budgetCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface TransactionDto {
  id: string;
  type: TransactionType;
  title: string;
  amount: string;
  date: string;
  paymentMethod: PaymentMethod;
  description: string | null;
  notes: string | null;
  category: {
    id: string;
    name: string;
    type: TransactionType;
    icon: string | null;
    color: string | null;
  };
  createdAt: string;
  updatedAt: string;
}

export interface BudgetDto {
  id: string;
  category: {
    id: string;
    name: string;
    icon: string | null;
    color: string | null;
  };
  month: string;
  limit: string;
  spent: string;
  remaining: string;
  percentage: number;
}

export interface GoalDto {
  id: string;
  name: string;
  icon: string | null;
  color: string | null;
  targetAmount: string;
  currentAmount: string;
  remainingAmount: string;
  percentage: number;
  targetDate: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface GoalContributionDto {
  id: string;
  goalId: string;
  amount: string;
  date: string;
  note: string | null;
  createdAt: string;
}

export interface CategoryBreakdownItem {
  categoryId: string;
  name: string;
  icon: string | null;
  color: string | null;
  amount: string;
  count: number;
  percentage: number;
}

export interface MonthlySeriesItem {
  month: string;
  label: string;
  income: string;
  expenses: string;
  netSavings: string;
}

export interface DashboardData {
  month: string;
  summary: {
    totalIncome: string;
    totalExpenses: string;
    netSavings: string;
    savingsRate: number;
    currency: string;
  };
  comparison: {
    previousMonth: string;
    hasPreviousMonthData: boolean;
    previousMonthIncome: string | null;
    previousMonthExpenses: string | null;
  };
  incomeExpenseSeries: MonthlySeriesItem[];
  expenseBreakdown: CategoryBreakdownItem[];
  incomeBreakdown: CategoryBreakdownItem[];
  savingsTrend: MonthlySeriesItem[];
  recentTransactions: TransactionDto[];
  budgetOverview: BudgetDto[];
  savingsGoals: GoalDto[];
}

export interface MonthlyReportData {
  month: string;
  currency: string;
  summary: {
    totalIncome: string;
    totalExpenses: string;
    netSavings: string;
    savingsRate: number;
    transactionCount: number;
  };
  categoryTotals: {
    expenses: CategoryBreakdownItem[];
    income: CategoryBreakdownItem[];
  };
  paymentMethodBreakdown: Array<{
    paymentMethod: PaymentMethod;
    count: number;
    income: string;
    expenses: string;
    total: string;
  }>;
  dailySeries: Array<{
    date: string;
    label: string;
    income: string;
    expenses: string;
    netSavings: string;
  }>;
  incomeExpenseSeries: MonthlySeriesItem[];
}
