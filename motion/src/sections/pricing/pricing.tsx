import { useId, useLayoutEffect, useRef, useState, type KeyboardEvent } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import { Ink } from '../../foundation/ink';
import { Figures } from '../../foundation/numeral';
import { StringSlider } from '../../foundation/string-slider';
import { Fit, Written } from '../../foundation/written';
import { glide, snap } from '../../foundation/springs';
import './pricing.css';

export type Plan = {
  id: string;
  name: string;
  note: string;
  /** Per month. */
  price: number;
  /** Leave out for a flat price. */
  people?: { min: number; max: number };
  features: string[];
};

export type Choice = { plan: string; yearly: boolean; people: number; perMonth: number };

export type PricingProps = {
  plans: Plan[];
  defaultPlan?: string;
  defaultPeople?: number;
  /** Months not paid for on the yearly plan. */
  freeMonths?: number;
  /** Resolve when it worked, throw when it didn't. The message of the error is shown. */
  onChoose: (c: Choice) => Promise<void>;
};

const CLOSED = 68;

export function Pricing({ plans, defaultPlan, defaultPeople = 5, freeMonths = 2, onChoose }: PricingProps) {
  const [open, setOpen] = useState(
    Math.max(
      0,
      plans.findIndex((candidate) => candidate.id === defaultPlan),
    ),
  );

  const [yearly, setYearly] = useState(false);
  const [people, setPeople] = useState(defaultPeople);
  const [live, setLive] = useState(false);
  const [near, setNear] = useState<number | null>(null);
  const [tall, setTall] = useState<number[]>(() => plans.map(() => 0));
  const [state, setState] = useState<'idle' | 'busy' | 'done' | 'error'>('idle');
  const [problem, setProblem] = useState('');
  const bodies = useRef<(HTMLDivElement | null)[]>([]);
  const radios = useRef<(HTMLButtonElement | null)[]>([]);
  const name = useId();

  const count = (otherPlan: Plan) =>
    otherPlan.people ? Math.max(otherPlan.people.min, Math.min(otherPlan.people.max, people)) : 1;

  const perMonth = (otherPlan: Plan) =>
    (otherPlan.price * count(otherPlan) * (yearly ? 12 - freeMonths : 12)) / 12;

  const plan = plans[open];

  useLayoutEffect(() => {
    const read = () =>
      setTall((was) => {
        const now = bodies.current.map((body) => body?.offsetHeight ?? 0);
        return now.some((price, i) => price !== was[i]) ? now : was;
      });

    read();
    const resizeObserver = new ResizeObserver(read);
    bodies.current.forEach((body) => body && resizeObserver.observe(body));
    return () => resizeObserver.disconnect();
  }, []);

  const pick = (i: number) => {
    if (state === 'busy') return;
    setOpen(i);
    setNear(null);
    if (state === 'error') setState('idle');
  };

  const keys = (event: KeyboardEvent, i: number) => {
    const step = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[event.key];
    if (!step) return;
    event.preventDefault();
    const amount = (i + step + plans.length) % plans.length;
    pick(amount);
    radios.current[amount]?.focus();
  };

  const choose = async () => {
    if (state === 'busy' || state === 'done') return;
    setState('busy');

    try {
      await onChoose({ plan: plan.id, yearly, people: count(plan), perMonth: perMonth(plan) });
      setState('done');
      setTimeout(() => setState('idle'), 2600);
    } catch (reason) {
      setProblem(reason instanceof Error && reason.message ? reason.message : 'That didn’t work. Try again');
      setState('error');
    }
  };

  /* The tinted panel is the open plan. It leans towards the plan you are about to pick. */
  const lean = near === null || near === open ? 0 : near < open ? -1 : 1;

  const top = open * CLOSED;
  const h = CLOSED + (tall[open] || 0);

  return (
    <MotionConfig reducedMotion="user">
      <div className="pkm-pricing">
        <div className="pkm-billing">
          <div
            role="radiogroup"
            aria-label="Billing"
            onKeyDown={(event) => {
              if (event.key.startsWith('Arrow')) {
                event.preventDefault();
                setLive(false);
                setYearly(!yearly);
                (event.currentTarget.children[yearly ? 1 : 2] as HTMLElement).focus();
              }
            }}
          >
            <motion.i initial={false} animate={{ x: yearly ? '100%' : '0%' }} transition={glide} />
            {['Monthly', 'Yearly'].map((text, i) => (
              <motion.button
                key={text}
                type="button"
                role="radio"
                aria-checked={yearly === !!i}
                tabIndex={yearly === !!i ? 0 : -1}
                whileTap={{ scale: 0.95 }}
                transition={snap}
                onClick={() => {
                  setLive(false);
                  setYearly(!!i);
                }}
              >
                {text}
              </motion.button>
            ))}
          </div>
          <Written text={yearly ? `${freeMonths} months free` : `Yearly saves ${freeMonths} months`} />
        </div>

        <div className="pkm-plans" role="radiogroup" aria-label="Plan" onPointerLeave={() => setNear(null)}>
          <motion.i
            className="pkm-panel"
            initial={false}
            animate={{ y: top + (lean < 0 ? -6 : 0), height: h + (lean ? 6 : 0) }}
            transition={glide}
          />
          {plans.map((otherPlan, i) => {
            const on = i === open;
            const price = count(otherPlan);
            const total = perMonth(otherPlan);

            return (
              <motion.section
                key={otherPlan.id}
                initial={false}
                animate={{ height: on ? h : CLOSED }}
                transition={glide}
                data-on={on || undefined}
                onPointerEnter={() => setNear(i)}
              >
                <button
                  ref={(button) => {
                    radios.current[i] = button;
                  }}
                  type="button"
                  role="radio"
                  aria-checked={on}
                  aria-labelledby={`${name}n${i}`}
                  aria-describedby={`${name}p${i}`}
                  tabIndex={on ? 0 : -1}
                  onClick={() => pick(i)}
                  onKeyDown={(event) => keys(event, i)}
                >
                  <span>
                    <b id={`${name}n${i}`}>{otherPlan.name}</b>
                    <small>{otherPlan.note}</small>
                  </span>
                </button>
                <span
                  className="pkm-sr"
                  id={`${name}p${i}`}
                >{`$${Math.round(total)} per month${otherPlan.people ? ` for ${price} people` : ''}${yearly ? ', billed yearly' : ''}`}</span>
                <motion.div
                  className="pkm-amount"
                  initial={false}
                  animate={{ scale: on ? 1 : 0.4, y: on ? 14 : 24 }}
                  transition={glide}
                >
                  <Figures value={total} dollar live={live} enter />
                </motion.div>
                <motion.div
                  className="pkm-inside"
                  ref={(element) => {
                    bodies.current[i] = element;
                  }}
                  inert={!on}
                  initial={false}
                  animate={{ opacity: on ? 1 : 0 }}
                  transition={on ? { duration: 0.25, delay: 0.08 } : { duration: 0.1 }}
                >
                  <p>
                    <span>
                      {otherPlan.people ? (
                        <>
                          For <Figures className="pkm-few" value={price} size={13} weight={1.45} live />{' '}
                          people
                        </>
                      ) : (
                        'For one person'
                      )}
                    </span>
                    <Written text={yearly ? 'year' : 'month'}>
                      {yearly ? (
                        <>
                          <Figures
                            className="pkm-sum"
                            value={total * 12}
                            size={13}
                            weight={1.15}
                            dollar
                            live={live}
                          />{' '}
                          once a year
                        </>
                      ) : (
                        'per month'
                      )}
                    </Written>
                  </p>
                  {otherPlan.people && (
                    <StringSlider
                      min={otherPlan.people.min}
                      max={otherPlan.people.max}
                      value={price}
                      label="People"
                      text={`${price} people`}
                      onChange={(value, held) => {
                        setPeople(value);
                        setLive(held);
                      }}
                    />
                  )}
                  <ul>
                    {otherPlan.features.map((feature, index) => (
                      <li key={feature}>
                        <Ink shape={on ? 'check' : null} delay={0.12 + index * 0.06} time={0.34} />
                        <motion.span
                          initial={false}
                          animate={{ x: on ? 0 : -6, opacity: on ? 1 : 0 }}
                          transition={on ? { ...glide, delay: 0.1 + index * 0.05 } : { duration: 0.1 }}
                        >
                          {feature}
                        </motion.span>
                      </li>
                    ))}
                  </ul>
                </motion.div>
              </motion.section>
            );
          })}
        </div>

        <motion.button
          type="button"
          className="pkm-buy"
          data-state={state}
          aria-busy={state === 'busy'}
          initial={false}
          animate={{ width: state === 'busy' ? 52 : '100%' }}
          whileTap={state === 'idle' || state === 'error' ? { scale: 0.975 } : undefined}
          transition={glide}
          onClick={choose}
        >
          <AnimatePresence initial={false}>
            {(state === 'busy' || state === 'done') && (
              <motion.span
                key="mark"
                className="pkm-buy-mark"
                initial={{ opacity: 0, x: 0 }}
                animate={{ opacity: 1, x: state === 'done' ? -44 : 0 }}
                exit={{ opacity: 0, transition: { duration: 0.12 } }}
                transition={glide}
              >
                <Ink shape={state === 'done' ? 'check' : 'loop'} size={20} weight={1.7} />
              </motion.span>
            )}
            {state !== 'busy' && (
              <motion.span
                key={state}
                initial={{ opacity: 0, y: state === 'done' ? 0 : 14, x: state === 'done' ? 24 : 0 }}
                animate={{ opacity: 1, y: 0, x: state === 'done' ? 14 : 0 }}
                exit={{ opacity: 0, y: -14, transition: { duration: 0.12 } }}
                transition={glide}
              >
                {state === 'done' ? (
                  'You’re in'
                ) : state === 'error' ? (
                  problem
                ) : (
                  <Fit text={`Start with ${plan.name}`} />
                )}
              </motion.span>
            )}
          </AnimatePresence>
        </motion.button>
        <span className="pkm-sr" role="status">
          {state === 'busy' ? 'Working' : state === 'done' ? 'You’re in' : state === 'error' ? problem : ''}
        </span>
      </div>
    </MotionConfig>
  );
}
