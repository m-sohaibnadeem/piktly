/** From what the pages know to what the components show. */
import { AskCard, type AskFact } from '../../components/ask-card/ask-card';
import type { RunStep } from '../../components/run-timeline/run-timeline';
import type { StepMark } from '../../components/step-marks/step-marks';
import { ToolMark } from '../../components/tool-mark/tool-mark';
import type { FlowStep } from '../../components/workflow-canvas/workflow-canvas';
import { money } from './server';
import { answer, type Run } from './store';
import { everyStep, understand, type JobStep } from './understand';
import { MAY } from './words';

/** What a run asks for right now. */
export type OpenAsk = {
  /** Its place in the log. */
  key: string;
  step: JobStep;
  question: string;
  why: string;
  facts: AskFact[];
};

export function askOf(run: Run): OpenAsk | undefined {
  if (run.state !== 'ask') return undefined;
  const facts: AskFact[] = [{ label: 'For', value: run.party }];
  if (run.amount) facts.push({ label: 'Amount', value: money(run.amount) });

  const look = (steps: JobStep[], then?: JobStep, check?: JobStep): OpenAsk | undefined => {
    for (const [index, step] of steps.entries()) {
      const next = steps[index + 1] ?? then;
      if (run.log[step.id]?.state === 'ask')
        return {
          key: step.id,
          step,
          question: next ? `${next.title}?` : `${step.title}: is it all right?`,
          why: check
            ? `You wanted to be asked: “${check.title}” is a yes.`
            : 'You wanted to be asked before this step.',
          facts,
        };
      if (run.log[`${step.id}:ask`]?.state === 'ask') {
        const rule = MAY.find((one) => one.id === step.tool);
        return {
          key: `${step.id}:ask`,
          step,
          question: `${step.title}?`,
          why: `Your rule for “${rule?.label}” says: ask first.`,
          facts,
        };
      }
      for (const path of step.paths ?? []) {
        const found = look(path.steps, next, step);
        if (found) return found;
      }
    }
    return undefined;
  };
  return look(understand(run.text));
}

type Look = {
  run?: Run;
  /** What is open in a step that was chosen. */
  more?: (step: JobStep) => React.ReactNode;
};

/** The steps for the canvas, with the run on them if there is one. */
export function toFlow(steps: JobStep[], { run, more }: Look = {}): FlowStep[] {
  const ask = run && askOf(run);
  const ended = run && run.state !== 'run' && run.state !== 'ask';

  const make = (list: JobStep[]): FlowStep[] =>
    list.map((step) => {
      const log = run?.log[step.id];
      const asks = ask && (ask.key === step.id || ask.key === `${step.id}:ask`);
      return {
        id: step.id,
        title: step.title,
        note: step.note,
        mark: <ToolMark name={step.tool} />,
        state: asks ? 'ask' : (log?.state ?? (ended ? 'skip' : 'idle')),
        children: asks ? (
          <AskCard question={ask.question} facts={ask.facts} onAnswer={(yes) => answer(run.id, yes)} />
        ) : log?.state === 'fail' ? (
          <p className="pkm-lwork-wrong">{log.said}</p>
        ) : (
          more?.(step)
        ),
        paths: step.paths?.map((path, index) => ({
          label: path.label,
          steps: make(path.steps),
          taken: log?.state === 'done' && (log.way ?? 0) === index,
        })),
      };
    });
  return make(steps);
}

/** Which words belong to which step. */
export const toParts = (steps: JobStep[]) => everyStep(steps).map(({ id, from, to }) => ({ id, from, to }));

export const toMarks = (text: string): StepMark[] =>
  everyStep(understand(text)).map((step) => ({
    id: step.id,
    mark: <ToolMark name={step.tool} size={17} />,
    ask: step.kind === 'ask',
  }));

/** The steps for the timeline, in the order in which they happened. */
export function toTimeline(run: Run): RunStep[] {
  const ask = askOf(run);
  const ended = run.state !== 'run' && run.state !== 'ask';
  const card = ask && (
    <AskCard
      question={ask.question}
      facts={ask.facts}
      why={ask.why}
      onAnswer={(yes) => answer(run.id, yes)}
    />
  );

  return everyStep(understand(run.text)).flatMap((step) => {
    const log = run.log[step.id];
    const asked = run.log[`${step.id}:ask`];
    const one: RunStep = {
      id: step.id,
      title: step.title,
      mark: <ToolMark name={step.tool} size={18} />,
      state: log?.state ?? (ended ? 'skip' : 'idle'),
      start: log?.start,
      end: log?.end,
      cost: log?.cost,
      said: log?.said,
      wait: step.kind === 'ask',
      more: ask?.key === step.id ? card : undefined,
    };
    if (!asked) return [one];
    return [
      {
        id: `${step.id}:ask`,
        title: 'Asks first',
        mark: <ToolMark name="person" size={18} />,
        state: asked.state,
        start: asked.start,
        end: asked.end,
        said: asked.said,
        wait: true,
        more: ask?.key === `${step.id}:ask` ? card : undefined,
      },
      one,
    ];
  });
}

export const costOf = (run: Run) => Object.values(run.log).reduce((sum, one) => sum + (one.cost ?? 0), 0);

/** How long it worked, without the time that it waited for somebody. */
export const workOf = (run: Run) =>
  everyStep(understand(run.text)).reduce((sum, step) => {
    const log = run.log[step.id];
    return step.kind === 'ask' || !log?.end ? sum : sum + log.end - log.start;
  }, 0);

/** Where it is, or how it ended, in a few words. */
export function saidOf(run: Run) {
  const steps = everyStep(understand(run.text));
  if (run.state === 'ask') return askOf(run)?.question;
  const last = steps.filter((step) => run.log[step.id]).at(-1);
  if (run.state === 'run') return last ? last.title : undefined;
  return last && run.log[last.id].said;
}
