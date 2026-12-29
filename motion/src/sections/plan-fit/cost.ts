export type FitPlan = {
  id: string;
  name: string;
  text: string;
  /** For a month. */
  price: number;
  /** How many are in it. */
  included: number;
  /** What each one more costs. Without it, there are no more. */
  extra?: number;
  features: string[];
};

/** What a plan costs for a month with this many. Only its price is less for a year: what comes on top stays the same. */
export function costOf(plan: FitPlan, amount: number, freeMonths = 0) {
  const base = Math.round((plan.price * (12 - freeMonths)) / 12);
  const over = Math.max(0, amount - plan.included);
  const enough = !over || plan.extra !== undefined;
  const more = enough ? over : 0;
  return { base, more, enough, total: Math.round(base + more * (plan.extra ?? 0)) };
}

/** The one that is enough and costs least. */
export function fitOf(plans: FitPlan[], amount: number, freeMonths = 0) {
  const good = plans.filter((plan) => costOf(plan, amount, freeMonths).enough);
  return good.reduce<FitPlan | undefined>(
    (best, plan) =>
      best && costOf(best, amount, freeMonths).total <= costOf(plan, amount, freeMonths).total ? best : plan,
    undefined,
  )?.id;
}
