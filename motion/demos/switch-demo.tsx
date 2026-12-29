import { useState } from 'react';
import { Switch } from '../src/components/switch/switch';

const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
export function SwitchDemo() {
  const [quiet, setQuiet] = useState(false);
  const [night, setNight] = useState(false);
  return (
    <main className="steps sws">
      <Switch aria-label="Quiet hours" size={96} checked={quiet} onChange={setQuiet} />
      <div>
        <Switch
          label="Quiet hours"
          text={{ on: 'Nothing rings from 22:00 to 7:00', off: 'Everything rings, at any time' }}
          checked={quiet}
          onChange={setQuiet}
        />
        <Switch
          label="Night colours"
          text="Warmer and darker after sunset"
          icons={{ on: 'moon', off: 'sun' }}
          checked={night}
          onChange={setNight}
        />
        <Switch
          label="Weekly summary"
          text={{ on: 'You get an email every Monday', off: 'You get no email' }}
          onChange={() => wait(1500)}
        />
        <Switch
          label="Share my location"
          text="Only with people in your team"
          onChange={async () => {
            await wait(1300);
            throw new Error('You are offline. Nothing was changed.');
          }}
        />
        <Switch label="Two-step sign-in" text="Your team keeps this on" defaultChecked disabled />
      </div>
      <small className="fine">
        Nothing is really changed. Press one, or pull its knob over slowly. The weekly summary takes a moment
        to save, and sharing your location fails.
      </small>
    </main>
  );
}
