import { describe, expect, it } from "vitest";
import {
  calculateBudgetPercentage,
  calculateGoalPercentage,
  calculateSavingsRate,
  isValidNonNegativeMoneyString,
  isValidPositiveMoneyString,
  sumDecimals,
  toMoneyString,
} from "@/lib/utils/money";
import {
  formatCalendarDate,
  getMonthBounds,
  getRecentMonths,
  isValidCalendarDate,
  isValidMonth,
  parseCalendarDate,
} from "@/lib/utils/date";
import { escapeCsvCell, serializeCsv } from "@/lib/utils/csv";

describe("Financial money utilities", () => {
  it("validates positive and non-negative decimal strings strictly", () => {
    expect(isValidPositiveMoneyString("1250.50")).toBe(true);
    expect(isValidPositiveMoneyString("0.01")).toBe(true);
    expect(isValidPositiveMoneyString("0.00")).toBe(false);
    expect(isValidPositiveMoneyString("-10.00")).toBe(false);
    expect(isValidPositiveMoneyString("10.123")).toBe(false);
    expect(isValidPositiveMoneyString("012.00")).toBe(false);
    expect(isValidNonNegativeMoneyString("0.00")).toBe(true);
    expect(isValidNonNegativeMoneyString("0")).toBe(true);
  });

  it("adds decimal money values without floating-point drift", () => {
    const sum = sumDecimals(["0.10", "0.20", "1250.55"]);
    expect(toMoneyString(sum)).toBe("1250.85");
  });

  it("computes savings rate including zero-income and overspend cases", () => {
    expect(calculateSavingsRate("0.00", "500.00")).toBe(0);
    expect(calculateSavingsRate("85000.00", "42000.00")).toBe(50.59);
    expect(calculateSavingsRate("10000.00", "12500.00")).toBe(-25);
  });

  it("computes uncapped budget percentage and goal percentage", () => {
    expect(calculateBudgetPercentage("3500.00", "10000.00")).toBe(35);
    expect(calculateBudgetPercentage("12500.00", "10000.00")).toBe(125);
    expect(calculateBudgetPercentage("500.00", "0.00")).toBe(0);
    expect(calculateGoalPercentage("15000.00", "100000.00")).toBe(15);
  });
});

describe("Calendar date and month boundary utilities", () => {
  it("validates leap-year and invalid calendar dates", () => {
    expect(isValidCalendarDate("2024-02-29")).toBe(true);
    expect(isValidCalendarDate("2026-02-29")).toBe(false);
    expect(isValidCalendarDate("2026-13-01")).toBe(false);
    expect(isValidCalendarDate("2026-12-31")).toBe(true);
  });

  it("computes exact UTC month boundaries without timezone drift", () => {
    expect(isValidMonth("2026-12")).toBe(true);
    expect(isValidMonth("2026-13")).toBe(false);

    const bounds = getMonthBounds("2026-01");
    expect(formatCalendarDate(bounds.start)).toBe("2026-01-01");
    expect(formatCalendarDate(bounds.endExclusive)).toBe("2026-02-01");
    expect(bounds.previousMonth).toBe("2025-12");
    expect(formatCalendarDate(bounds.previousStart)).toBe("2025-12-01");
    expect(bounds.daysInMonth).toBe(31);

    const parsed = parseCalendarDate("2026-12-11");
    expect(formatCalendarDate(parsed)).toBe("2026-12-11");
  });

  it("builds recent months sequence across year boundaries", () => {
    const months = getRecentMonths("2026-02", 4);
    expect(months).toEqual(["2025-11", "2025-12", "2026-01", "2026-02"]);
  });
});

describe("CSV escaping and formula injection protection", () => {
  it("neutralizes formula prefixes and quotes special characters", () => {
    expect(escapeCsvCell("=CMD('calc')")).toBe("'=CMD('calc')");
    expect(escapeCsvCell("+1234")).toBe("'+1234");
    expect(escapeCsvCell("-100")).toBe("'-100");
    expect(escapeCsvCell("@SUM(A1:A2)")).toBe("'@SUM(A1:A2)");
    expect(escapeCsvCell('Food, "Organic"')).toBe('"Food, ""Organic"""');
  });

  it("serializes CSV rows cleanly", () => {
    const csv = serializeCsv(["Title", "Amount"], [["=1+1", "500.00"]]);
    expect(csv).toBe("Title,Amount\r\n'=1+1,500.00");
  });
});
