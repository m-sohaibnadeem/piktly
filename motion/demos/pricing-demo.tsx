import { useState } from 'react';
import { Pricing, type Plan } from '../src/sections/pricing/pricing';

const PLANS: Plan[] = [
  {
    id: 'solo',
    name: 'Solo',
    note: 'Just you and your ideas',
    price: 12,
    features: ['Unlimited projects', '20 GB of files', 'Share by link', 'Email help'],
  },
  {
    id: 'team',
    name: 'Team',
    note: 'Work on it together',
    price: 18,
    people: { min: 2, max: 30 },
    features: ['Everything in Solo', 'Shared library', 'Comments and reviews', '200 GB of files'],
  },
  {
    id: 'studio',
    name: 'Studio',
    note: 'For client work',
    price: 30,
    people: { min: 2, max: 30 },
    features: ['Everything in Team', 'Client spaces', 'Your own domain', 'Help within an hour'],
  },
];

export function PricingDemo() {
  const [fail, setFail] = useState(false);
  return (
    <main className="pricing">
      <div className="say">
        <h2>Start small. Grow when it’s going well.</h2>
        <p>
          Every plan comes with all the tools. You only pay for the people you work with, and you can change
          your mind any month.
        </p>
        <small>
          Sample plans and prices. Nothing is charged.{' '}
          <label>
            <input id="fail" type="checkbox" checked={fail} onChange={(e) => setFail(e.target.checked)} />{' '}
            Make the next payment fail
          </label>
        </small>
      </div>
      <Pricing
        plans={PLANS}
        defaultPlan="team"
        onChoose={async () => {
          await new Promise((r) => setTimeout(r, 2200));
          if (fail) {
            setFail(false);
            throw new Error('Card declined. Try again');
          }
        }}
      />
    </main>
  );
}
