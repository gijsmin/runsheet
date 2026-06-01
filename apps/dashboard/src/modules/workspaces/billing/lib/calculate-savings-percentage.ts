/**
 * Returns the rounded percentage saved by paying yearly rather than monthly.
 * Both prices are integer cents of the same currency. Returns 0 for the Free
 * plan or any case where yearly is not cheaper.
 */
export const calculateSavingsPercentage = (
  monthlyPriceCents: number,
  yearlyMonthlyPriceCents: number,
): number => {
  if (monthlyPriceCents <= 0) return 0;
  if (yearlyMonthlyPriceCents >= monthlyPriceCents) return 0;
  const ratio =
    (monthlyPriceCents - yearlyMonthlyPriceCents) / monthlyPriceCents;
  return Math.round(ratio * 100);
};
