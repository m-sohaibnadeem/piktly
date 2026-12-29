import { useKnobs } from '@/lib/knobs';
import { useEffect, useState } from 'react';
import { AgentSteps } from '~/components/agent-steps/agent-steps';
import { useSteps, type Part } from '~/components/agent-steps/map-steps';
import { wait } from '@/lib/wait';
const tool = (id: string, name: string, input: object, state: string, output?: unknown): Part =>
  ({ type: `tool-${name}`, toolCallId: id, input, state, output }) as Part;
/* The parts arrive one after the other, as an agent sends them. */
const RUN: [number, Part][] = [
  [300, tool('a', 'search_code', { query: 'getPrice' }, 'input-available')],
  [
    1300,
    tool('a', 'search_code', { query: 'getPrice' }, 'output-available', [
      'cart.ts',
      'price.ts',
      'checkout.tsx',
    ]),
  ],
  [250, tool('b', 'read_file', { path: 'src/price.ts' }, 'input-available')],
  [1100, tool('b', 'read_file', { path: 'src/price.ts' }, 'output-available', {})],
  [250, tool('c', 'edit_file', { path: 'src/price.ts' }, 'input-available')],
  [1500, tool('c', 'edit_file', { path: 'src/price.ts' }, 'output-available', {})],
  [250, tool('d', 'run_tests', { all: true }, 'input-available')],
  [1700, tool('d', 'run_tests', { all: true }, 'output-available', {})],
];
export default () => {
  const k = useKnobs();
  const [parts, set] = useState<Part[]>([]);
  const [round, again] = useState(0);
  const [running, setRunning] = useState(true);
  const { steps, writing } = useSteps(parts, { running });
  useEffect(() => {
    let on = true;
    (async () => {
      set([]);
      setRunning(true);
      for (const [ms, p] of RUN) {
        await wait(ms);
        if (!on) return;
        set((x) => [...x.filter((y) => y.toolCallId !== p.toolCallId), p]);
      }
      await wait(500);
      if (on) setRunning(false);
    })();
    return () => {
      on = false;
    };
  }, [round]);
  return (
    <div className="tall">
      <AgentSteps
        key={round}
        steps={steps}
        title="Fixing the slow checkout"
        result="Fixed the slow checkout"
        running={running}
        writing={writing}
        {...k}
      />
      <button
        type="button"
        className="pkm-pill again"
        data-small
        data-quiet
        disabled={running}
        onClick={() => again((n) => n + 1)}
      >
        Play it again
      </button>
    </div>
  );
};
