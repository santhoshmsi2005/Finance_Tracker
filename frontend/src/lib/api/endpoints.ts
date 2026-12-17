import { apiRequest, getApiUrl } from "@/lib/api/client";
import type {
  BudgetDto,
  CategoryDto,
  DashboardData,
  GoalContributionDto,
  GoalDto,
  MonthlyReportData,
  PaginationMeta,
  PaymentMethod,
  ThemePreference,
  TransactionDto,
  TransactionType,
  UserProfile,
} from "@/types/api";

export interface TransactionFilterParams {
  page?: number;
  pageSize?: number;
  month?: string;
  startDate?: string;
  endDate?: string;
  type?: TransactionType;
  categoryId?: string;
  paymentMethod?: PaymentMethod;
  search?: string;
  sortBy?: "date" | "amount" | "createdAt";
  sortOrder?: "asc" | "desc";
}

function buildQuery(params: Record<string, string | number | undefined>): string {
  const qs = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== "") {
      qs.set(k, String(v));
    }
  }
  const str = qs.toString();
  return str ? `?${str}` : "";
}

export const authApi = {
  me: () => apiRequest<UserProfile>("/auth/me"),
  login: (body: { email: string; password: string }) =>
    apiRequest<UserProfile>("/auth/login", {
      method: "POST",
      body: JSON.stringify(body),
    }),
  register: (body: { name: string; email: string; password: string }) =>
    apiRequest<UserProfile>("/auth/register", {
      method: "POST",
      body: JSON.stringify(body),
    }),
  logout: () =>
    apiRequest<{ loggedOut: boolean }>("/auth/logout", {
      method: "POST",
    }),
};

export const dashboardApi = {
  get: (month: string) =>
    apiRequest<DashboardData>(`/dashboard${buildQuery({ month })}`),
};

export const transactionsApi = {
  list: (filters: TransactionFilterParams) =>
    apiRequest<TransactionDto[], PaginationMeta>(
      `/transactions${buildQuery({ ...filters })}`
    ),
  create: (body: {
    type: TransactionType;
    title: string;
    amount: string;
    categoryId: string;
    date: string;
    paymentMethod: PaymentMethod;
    description?: string | null;
    notes?: string | null;
  }) =>
    apiRequest<TransactionDto>("/transactions", {
      method: "POST",
      body: JSON.stringify(body),
    }),
  update: (
    id: string,
    body: Partial<{
      type: TransactionType;
      title: string;
      amount: string;
      categoryId: string;
      date: string;
      paymentMethod: PaymentMethod;
      description: string | null;
      notes: string | null;
    }>
  ) =>
    apiRequest<TransactionDto>(`/transactions/${id}`, {
      method: "PATCH",
      body: JSON.stringify(body),
    }),
  remove: (id: string) =>
    apiRequest<{ deleted: boolean; id: string }>(`/transactions/${id}`, {
      method: "DELETE",
    }),
  exportCsvUrl: (filters: TransactionFilterParams) =>
    getApiUrl(`/export/transactions${buildQuery({ ...filters })}`),
};

export const categoriesApi = {
  list: (type?: TransactionType) =>
    apiRequest<CategoryDto[]>(`/categories${buildQuery({ type })}`),
  create: (body: {
    name: string;
    type: TransactionType;
    icon?: string | null;
    color?: string | null;
  }) =>
    apiRequest<CategoryDto>("/categories", {
      method: "POST",
      body: JSON.stringify(body),
    }),
  update: (
    id: string,
    body: Partial<{ name: string; icon: string | null; color: string | null }>
  ) =>
    apiRequest<CategoryDto>(`/categories/${id}`, {
      method: "PATCH",
      body: JSON.stringify(body),
    }),
  remove: (id: string, reassignToCategoryId?: string) =>
    apiRequest<{ deleted: boolean; reassignedTo: string | null }>(
      `/categories/${id}${buildQuery({ reassignToCategoryId })}`,
      { method: "DELETE" }
    ),
};

export const budgetsApi = {
  list: (month: string) =>
    apiRequest<BudgetDto[]>(`/budgets${buildQuery({ month })}`),
  create: (body: { categoryId: string; month: string; amount: string }) =>
    apiRequest<BudgetDto>("/budgets", {
      method: "POST",
      body: JSON.stringify(body),
    }),
  update: (id: string, body: { amount: string }) =>
    apiRequest<BudgetDto>(`/budgets/${id}`, {
      method: "PATCH",
      body: JSON.stringify(body),
    }),
  remove: (id: string) =>
    apiRequest<{ deleted: boolean; id: string }>(`/budgets/${id}`, {
      method: "DELETE",
    }),
};

export const goalsApi = {
  list: () => apiRequest<GoalDto[]>("/goals"),
  create: (body: {
    name: string;
    icon?: string | null;
    color?: string | null;
    targetAmount: string;
    currentAmount: string;
    targetDate?: string | null;
  }) =>
    apiRequest<GoalDto>("/goals", {
      method: "POST",
      body: JSON.stringify(body),
    }),
  update: (
    id: string,
    body: Partial<{
      name: string;
      icon: string | null;
      color: string | null;
      targetAmount: string;
      currentAmount: string;
      targetDate: string | null;
    }>
  ) =>
    apiRequest<GoalDto>(`/goals/${id}`, {
      method: "PATCH",
      body: JSON.stringify(body),
    }),
  remove: (id: string) =>
    apiRequest<{ deleted: boolean; id: string }>(`/goals/${id}`, {
      method: "DELETE",
    }),
  listContributions: (goalId: string) =>
    apiRequest<GoalContributionDto[]>(`/goals/${goalId}/contributions`),
  addContribution: (
    goalId: string,
    body: { amount: string; date: string; note?: string | null }
  ) =>
    apiRequest<{ goal: GoalDto; contribution: GoalContributionDto }>(
      `/goals/${goalId}/contributions`,
      {
        method: "POST",
        body: JSON.stringify(body),
      }
    ),
  removeContribution: (goalId: string, contributionId: string) =>
    apiRequest<{ goal: GoalDto; deleted: boolean }>(
      `/goals/${goalId}/contributions/${contributionId}`,
      { method: "DELETE" }
    ),
};

export const reportsApi = {
  monthly: (month: string) =>
    apiRequest<MonthlyReportData>(`/reports/monthly${buildQuery({ month })}`),
};

export const settingsApi = {
  get: () => apiRequest<UserProfile>("/settings"),
  update: (body: {
    name?: string;
    currency?: string;
    theme?: ThemePreference;
  }) =>
    apiRequest<UserProfile>("/settings", {
      method: "PATCH",
      body: JSON.stringify(body),
    }),
};
