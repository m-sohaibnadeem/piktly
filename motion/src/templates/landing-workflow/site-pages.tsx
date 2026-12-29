/** The other pages of the website: security, privacy and terms, a page that is not there, and one that broke. */
import { useState } from 'react';
import { ActionButton } from '../../components/action-button/action-button';
import { say, useAlive } from '../../foundation/base';
import { safeLink } from '../../foundation/link';
import { StoppedRun, type StoppedStep } from '../../sections/stopped-run/stopped-run';
import { TwoTexts } from '../../sections/two-texts/two-texts';
import { LEGAL } from './legal';
import { Page } from './shell';
import { LOST } from './words';

/** What it means on the left, and what counts on the right. */
export function LandingWorkflowText({ page }: { page: keyof typeof LEGAL }) {
  return (
    <Page>
      <div className="pkm-lwork-text">
        <TwoTexts {...LEGAL[page]} />
      </div>
    </Page>
  );
}

const Stopped = ({ steps }: { steps: StoppedStep[] }) => (
  <Page>
    <div className="pkm-lwork-text">
      <StoppedRun title={LOST.title} label={LOST.label} steps={steps} />
    </div>
  </Page>
);

/** For an address that does not exist. It is shown as what it is: a run that found nothing, and asks you. */
export function LandingWorkflowLost() {
  const alive = useAlive();
  /* Only the browser knows what was asked for. It is shown as words, and never opened. */
  const path = alive ? `${location.pathname}${location.hash}`.slice(0, 80) : '';

  return (
    <Stopped
      steps={[
        { id: 'open', title: LOST.opened, state: 'done', text: path },
        { id: 'find', title: LOST.find, state: 'fail', text: LOST.found },
        {
          id: 'ask',
          title: LOST.ask,
          state: 'ask',
          children: (
            <div className="pkm-lwork-ways">
              {LOST.ways.map((way) => (
                <a key={way.href} className="pkm-pill" data-small href={safeLink(way.href)}>
                  {way.label}
                </a>
              ))}
            </div>
          ),
        },
      ]}
    />
  );
}

export type LandingWorkflowBrokenProps = {
  /** Tries it once more, such as `reset` of an error page in Next.js. */
  onTry: () => unknown;
  /** The number under which you find it in your own records. */
  code?: string;
};

/** For when something broke on your side. */
export function LandingWorkflowBroken({ onTry, code }: LandingWorkflowBrokenProps) {
  const [tries, setTries] = useState(false);

  return (
    <Stopped
      steps={[
        { id: 'open', title: LOST.opened, state: 'done' },
        { id: 'show', title: LOST.show, state: tries ? 'run' : 'fail', text: LOST.broke },
        {
          id: 'ask',
          title: LOST.again,
          state: 'ask',
          text: code && say(LOST.number, { code }),
          children: (
            <div className="pkm-lwork-ways">
              <ActionButton
                size="small"
                onPress={async () => {
                  setTries(true);
                  try {
                    await onTry();
                  } finally {
                    setTries(false);
                  }
                }}
              >
                {LOST.try}
              </ActionButton>
            </div>
          ),
        },
      ]}
    />
  );
}
