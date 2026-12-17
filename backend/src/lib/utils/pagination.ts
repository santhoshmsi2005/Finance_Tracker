export const DEFAULT_PAGE = 1;
export const DEFAULT_PAGE_SIZE = 20;
export const MAX_PAGE_SIZE = 100;

export function normalizePagination(
  pageInput?: number,
  pageSizeInput?: number
): { page: number; pageSize: number; skip: number; take: number } {
  const page =
    typeof pageInput === "number" && Number.isFinite(pageInput) && pageInput >= 1
      ? Math.floor(pageInput)
      : DEFAULT_PAGE;

  const rawSize =
    typeof pageSizeInput === "number" && Number.isFinite(pageSizeInput) && pageSizeInput >= 1
      ? Math.floor(pageSizeInput)
      : DEFAULT_PAGE_SIZE;

  const pageSize = Math.min(rawSize, MAX_PAGE_SIZE);

  return {
    page,
    pageSize,
    skip: (page - 1) * pageSize,
    take: pageSize,
  };
}

export function buildPaginationMeta(page: number, pageSize: number, total: number) {
  return {
    page,
    pageSize,
    total,
    totalPages: total === 0 ? 0 : Math.ceil(total / pageSize),
  };
}
