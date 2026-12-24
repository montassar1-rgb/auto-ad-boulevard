// Indicative car-loan and leasing arithmetic: constant monthly payments, interest compounded monthly.

export type FinanceInput = {
  price: number;
  deposit: number;
  months: number;
  annualRate: number;
  /** Leasing only: share of the price left to pay at the end of the contract, in percent. */
  residualPercent?: number;
};

export type FinanceResult = {
  financed: number;
  residual: number;
  monthly: number;
  totalPaid: number;
  cost: number;
};

export function simulateFinance(input: FinanceInput): FinanceResult | null {
  const { price, deposit, months, annualRate } = input;
  const residual = (price * (input.residualPercent ?? 0)) / 100;
  const financed = price - deposit;
  if (
    !(price > 0) ||
    !(deposit >= 0) ||
    !Number.isInteger(months) ||
    months < 1 ||
    !(annualRate >= 0) ||
    !(residual >= 0) ||
    financed <= residual
  )
    return null;
  const rate = annualRate / 100 / 12;
  const monthly =
    rate === 0
      ? (financed - residual) / months
      : ((financed - residual / (1 + rate) ** months) * rate) / (1 - (1 + rate) ** -months);
  const totalPaid = deposit + monthly * months + residual;
  return { financed, residual, monthly, totalPaid, cost: totalPaid - price };
}
