import { useId, useState, type ReactNode } from 'react';
import { motion } from 'motion/react';
import { AmountPicker } from '../../components/amount-picker/amount-picker';
import { cx, say, useCalm } from '../../foundation/base';
import { Ink } from '../../foundation/ink';
import { Figures } from '../../foundation/numeral';
import { glide } from '../../foundation/springs';
import { Switch } from '../../components/switch/switch';
import { costOf, fitOf, type FitPlan } from './cost';
import './plan-fit.css';

export type { FitPlan } from './cost';

const WORDS = {
  amount: 'How many conversations do you have in a month?',
  yearly: 'Pay by the year',
  month: 'a month',
  best: 'Costs you least',
  base: '{n} conversations included',
  extra: '{base} and {n} more at {each}',
  short: 'Covers {n} of your {all}',
};

export type PlanFitProps = {
  /** From the smallest to the largest. */
  plans: FitPlan[];
  /** What people can choose from. */
  amounts: number[];
  defaultAmount?: number;
  /** Months that are free when somebody pays for the year. */
  freeMonths?: number;
  sign?: '$' | '€' | '£';
  /** The button under each plan. */
  action: (plan: FitPlan, choice: { amount: number; yearly: boolean; best: boolean }) => ReactNode;
  /** Something that looks over the top of a plan. A picture, so nothing is read out. */
  above?: (plan: FitPlan, best: boolean) => ReactNode;
  locale?: string;
  words?: Partial<typeof WORDS>;
  className?: string;
};

/** Say how much you need, and every plan says what it would cost you. The one that costs least is marked. */
export function PlanFit({
  plans,
  amounts,
  defaultAmount = amounts[0],
  freeMonths = 2,
  sign = '$',
  action,
  above,
  locale = 'en-US',
  words,
  className,
}: PlanFitProps) {
  const text = { ...WORDS, ...words };
  const id = useId();
  const calm = useCalm();
  const [amount, setAmount] = useState(defaultAmount);
  const [yearly, setYearly] = useState(false);
  const best = fitOf(plans, amount, yearly ? freeMonths : 0);
  const move = calm ? { duration: 0 } : glide;

  const count = (value: number) => value.toLocaleString(locale);
  const each = (value: number) =>
    sign + value.toLocaleString(locale, { minimumFractionDigits: 2, maximumFractionDigits: 3 });

  return (
    <div className={cx('pkm-base pkm-fits', className)} data-above={!!above || undefined}>
      <div className="pkm-fits-top">
        <AmountPicker
          label={text.amount}
          amounts={amounts}
          value={amount}
          onChange={setAmount}
          locale={locale}
        />
        <Switch
          label={text.yearly}
          text={`${freeMonths} months free`}
          size={26}
          checked={yearly}
          onChange={(on) => setYearly(on)}
        />
      </div>
      <ul role="list">
        {plans.map((plan) => {
          const cost = costOf(plan, amount, yearly ? freeMonths : 0);
          const fits = plan.id === best;
          const line = !cost.enough
            ? say(text.short, { n: count(plan.included), all: count(amount) })
            : cost.more
              ? say(text.extra, {
                  base: sign + count(cost.base),
                  n: count(cost.more),
                  each: each(plan.extra!),
                })
              : say(text.base, { n: count(plan.included) });

          return (
            <li key={plan.id} data-fits={fits || undefined}>
              {above && (
                <div className="pkm-fits-above" aria-hidden="true">
                  {above(plan, fits)}
                </div>
              )}
              {fits && (
                <motion.i layoutId={id + 'fit'} initial={false} transition={move} aria-hidden="true" />
              )}
              <h3>
                {plan.name}
                <span data-on={fits || undefined} aria-hidden={!fits}>
                  {text.best}
                </span>
              </h3>
              <p>{plan.text}</p>
              <p className="pkm-fits-price">
                <span className="pkm-sr">
                  {sign}
                  {count(cost.total)} {text.month}
                </span>
                <Figures value={cost.total} sign={sign} size={52} weight={3.8} />
                <span aria-hidden="true">{text.month}</span>
              </p>
              <p data-short={!cost.enough || undefined}>{line}</p>
              <div className="pkm-fits-do">{action(plan, { amount, yearly, best: fits })}</div>
              <ul role="list">
                {plan.features.map((one) => (
                  <li key={one}>
                    <Ink shape="check" size={16} weight={1.7} still />
                    {one}
                  </li>
                ))}
              </ul>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
