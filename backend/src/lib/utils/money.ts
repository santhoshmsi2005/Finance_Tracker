import { Prisma } from "@prisma/client";

export type DecimalInput = Prisma.Decimal | string | number;

const MONEY_PATTERN = /^(?:0|[1-9]\d{0,11})(?:\.\d{1,2})?$/;

export function isValidPositiveMoneyString(value: string): boolean {
  const trimmed = value.trim();
  if (!MONEY_PATTERN.test(trimmed)) return false;
  return new Prisma.Decimal(trimmed).gt(0);
}

export function isValidNonNegativeMoneyString(value: string): boolean {
  const trimmed = value.trim();
  if (!MONEY_PATTERN.test(trimmed)) return false;
  return new Prisma.Decimal(trimmed).gte(0);
}

export function toDecimal(value: DecimalInput): Prisma.Decimal {
  if (value instanceof Prisma.Decimal) return value;
  return new Prisma.Decimal(String(value).trim());
}

export function toMoneyString(value: DecimalInput): string {
  return toDecimal(value).toFixed(2);
}

export function sumDecimals(values: DecimalInput[]): Prisma.Decimal {
  return values.reduce<Prisma.Decimal>(
    (acc, val) => acc.plus(toDecimal(val)),
    new Prisma.Decimal(0)
  );
}

/**
 * Computes savings rate = (income - expenses) / income * 100.
 * Returns 0 when income is zero to avoid division by zero.
 */
export function calculateSavingsRate(
  income: DecimalInput,
  expenses: DecimalInput
): number {
  const inc = toDecimal(income);
  const exp = toDecimal(expenses);
  if (inc.lte(0)) return 0;
  const net = inc.minus(exp);
  return Number(net.div(inc).mul(100).toFixed(2));
}

/**
 * Computes budget utilization percentage = spent / limit * 100.
 * Does not cap above 100% so overspending is accurately reported.
 */
export function calculateBudgetPercentage(
  spent: DecimalInput,
  limit: DecimalInput
): number {
  const spentDec = toDecimal(spent);
  const limitDec = toDecimal(limit);
  if (limitDec.lte(0)) return 0;
  return Number(spentDec.div(limitDec).mul(100).toFixed(2));
}

/**
 * Computes goal completion percentage = current / target * 100.
 */
export function calculateGoalPercentage(
  current: DecimalInput,
  target: DecimalInput
): number {
  const curDec = toDecimal(current);
  const tgtDec = toDecimal(target);
  if (tgtDec.lte(0)) return 0;
  return Number(curDec.div(tgtDec).mul(100).toFixed(2));
}
