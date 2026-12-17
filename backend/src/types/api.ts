export interface PaginationMeta {
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
}

export interface ApiSuccessResponse<T, M = Record<string, unknown>> {
  success: true;
  data: T;
  meta?: M;
}

export interface ApiErrorBody {
  code: string;
  message: string;
  details?: Record<string, unknown>;
}

export interface ApiErrorResponse {
  success: false;
  error: ApiErrorBody;
}

export type TransactionType = "INCOME" | "EXPENSE";
export type PaymentMethod = "CASH" | "UPI" | "CARD" | "BANK_TRANSFER" | "OTHER";
export type ThemePreference = "LIGHT" | "DARK" | "SYSTEM";

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  currency: string;
  theme: ThemePreference;
}

export interface CategorySummary {
  id: string;
  name: string;
  type: TransactionType;
  icon: string | null;
  color: string | null;
  isDefault: boolean;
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
