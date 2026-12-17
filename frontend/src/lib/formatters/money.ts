const ZERO = BigInt(0);
const HUNDRED = BigInt(100);

/**
 * Exact integer-cents (paise) string arithmetic to avoid JS floating-point drift.
 */
export function parseMoneyToMinorUnits(value: string): bigint {
  const trimmed = value.trim();
  if (!trimmed) return ZERO;
  const negative = trimmed.startsWith("-");
  const unsigned = negative ? trimmed.slice(1) : trimmed;
  const [intPartRaw, fracPartRaw = ""] = unsigned.split(".");
  const intPart = BigInt(intPartRaw || "0");
  const fracPadded = (fracPartRaw + "00").slice(0, 2);
  const fracPart = BigInt(fracPadded);
  const total = intPart * HUNDRED + fracPart;
  return negative ? -total : total;
}

export function minorUnitsToMoneyString(minor: bigint): string {
  const negative = minor < ZERO;
  const abs = negative ? -minor : minor;
  const intPart = abs / HUNDRED;
  const fracPart = String(abs % HUNDRED).padStart(2, "0");
  return `${negative ? "-" : ""}${intPart.toString()}.${fracPart}`;
}

export function addMoneyStrings(values: string[]): string {
  const sum = values.reduce((acc, v) => acc + parseMoneyToMinorUnits(v), ZERO);
  return minorUnitsToMoneyString(sum);
}

export function subtractMoneyStrings(a: string, b: string): string {
  return minorUnitsToMoneyString(
    parseMoneyToMinorUnits(a) - parseMoneyToMinorUnits(b)
  );
}

export function isNegativeMoney(value: string): boolean {
  return parseMoneyToMinorUnits(value) < ZERO;
}

export function formatMoney(
  value: string,
  currency = "INR",
  options?: { showPlusSign?: boolean }
): string {
  const minor = parseMoneyToMinorUnits(value);
  const negative = minor < ZERO;
  const abs = negative ? -minor : minor;
  const intNum = Number(abs / HUNDRED);
  const fracNum = Number(abs % HUNDRED) / 100;
  const locale = currency === "INR" ? "en-IN" : "en-US";

  const formatter = new Intl.NumberFormat(locale, {
    style: "currency",
    currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

  const formattedAbs = formatter.format(intNum + fracNum);
  if (negative) return `-${formattedAbs}`;
  if (options?.showPlusSign && minor > ZERO) return `+${formattedAbs}`;
  return formattedAbs;
}

export function formatCompactMoney(value: string, currency = "INR"): string {
  const minor = parseMoneyToMinorUnits(value);
  const negative = minor < ZERO;
  const abs = negative ? -minor : minor;
  const whole = Number(abs / HUNDRED);
  const symbol =
    currency === "INR"
      ? "₹"
      : currency === "USD"
        ? "$"
        : currency === "EUR"
          ? "€"
          : currency === "GBP"
            ? "£"
            : `${currency} `;

  let compact: string;
  if (currency === "INR") {
    if (whole >= 10_000_000) compact = `${(whole / 10_000_000).toFixed(1)}Cr`;
    else if (whole >= 100_000) compact = `${(whole / 100_000).toFixed(1)}L`;
    else if (whole >= 1_000) compact = `${(whole / 1_000).toFixed(1)}k`;
    else compact = whole.toString();
  } else {
    if (whole >= 1_000_000) compact = `${(whole / 1_000_000).toFixed(1)}M`;
    else if (whole >= 1_000) compact = `${(whole / 1_000).toFixed(1)}k`;
    else compact = whole.toString();
  }

  return `${negative ? "-" : ""}${symbol}${compact}`;
}
