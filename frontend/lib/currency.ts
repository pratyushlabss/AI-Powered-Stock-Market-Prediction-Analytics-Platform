export type Currency = "USD" | "INR";

let cachedRate: number | null = null;
let fetchedAt: number = 0;

export async function getUsdToInr(): Promise<number> {
  if (cachedRate && Date.now() - fetchedAt < 3_600_000) return cachedRate;
  try {
    const res = await fetch("https://api.exchangerate-api.com/v4/latest/USD");
    const data = await res.json();
    cachedRate = data.rates.INR ?? 84;
    fetchedAt = Date.now();
    return cachedRate as number;
  } catch {
    return 84; // fallback
  }
}

export async function convert(amount: number, from: Currency, to: Currency): Promise<number> {
  if (from === to) return amount;
  const rate = await getUsdToInr();
  return from === "USD" ? amount * rate : amount / rate;
}

export function formatCurrency(amount: number, currency: Currency): string {
  return new Intl.NumberFormat(currency === "INR" ? "en-IN" : "en-US", {
    style: "currency",
    currency,
    maximumFractionDigits: 2,
  }).format(amount);
}
