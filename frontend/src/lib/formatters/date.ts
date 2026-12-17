export function getCurrentMonth(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  return `${y}-${m}`;
}

export function getTodayDate(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function shiftMonth(month: string, delta: number): string {
  const [yStr, mStr] = month.split("-");
  const date = new Date(Date.UTC(Number(yStr), Number(mStr) - 1 + delta, 1));
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, "0");
  return `${y}-${m}`;
}

export function formatMonthLabel(month: string): string {
  const [yStr, mStr] = month.split("-");
  const date = new Date(Date.UTC(Number(yStr), Number(mStr) - 1, 1));
  return date.toLocaleString("en-US", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
}

export function formatDisplayDate(dateStr: string): string {
  const [yStr, mStr, dStr] = dateStr.split("-");
  if (!yStr || !mStr || !dStr) return dateStr;
  const date = new Date(
    Date.UTC(Number(yStr), Number(mStr) - 1, Number(dStr))
  );
  return date.toLocaleString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
}
