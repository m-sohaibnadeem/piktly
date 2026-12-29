import { useRef, useState, type ReactNode } from 'react';
import { cx } from '../../foundation/base';
import { JobText, type JobTextHandle, type TextPart } from '../job-text/job-text';
import { WorkflowCanvas, type FlowPlace, type FlowStep } from '../workflow-canvas/workflow-canvas';
import './workflow-writer.css';

export type WorkflowWriterProps = {
  text: string;
  onText?: (text: string) => void;
  /** What was made of the text. The ids stay the same while the same step is meant. */
  steps: FlowStep[];
  /** Which words each step was made of. */
  parts: TextPart[];
  over?: boolean;
  /** Pressed. A question in a step is always open. */
  chosen?: string | null;
  onChoose?: (id: string) => void;
  onAdd?: (place: FlowPlace) => void;
  canAdd?: (place: FlowPlace) => boolean;
  label: string;
  placeholder?: string;
  /** Under the words, on the same sheet. */
  foot?: ReactNode;
  /** Over the text, such as the headline of a page. */
  above?: ReactNode;
  /** Under the text. Where there is only one column, it comes after the workflow. */
  beside?: ReactNode;
  className?: string;
};

/**
 * Write what should happen, and the words become the steps of a workflow. Point at a step, and you see the
 * words that it was made of.
 */
export function WorkflowWriter({
  text,
  onText,
  steps,
  parts,
  over,
  chosen,
  onChoose,
  onAdd,
  canAdd,
  label,
  placeholder,
  foot,
  above,
  beside,
  className,
}: WorkflowWriterProps) {
  const words = useRef<JobTextHandle>(null);
  const [pointed, setPointed] = useState<string | null>(null);
  const [typed, setTyped] = useState<string | null>(null);

  return (
    <div className={cx('pkm-base pkm-writer', className)} data-above={above ? '' : undefined}>
      <div>
        {above}
        <JobText
          ref={words}
          label={label}
          placeholder={placeholder}
          value={text}
          onChange={onText}
          parts={parts}
          active={pointed ?? chosen ?? typed}
          onActive={setTyped}
        >
          {foot}
        </JobText>
        {beside && <div data-beside>{beside}</div>}
      </div>
      <WorkflowCanvas
        label={label}
        steps={steps}
        over={over}
        chosen={chosen ?? typed}
        onChoose={onChoose}
        onPoint={setPointed}
        onAdd={onAdd}
        canAdd={canAdd}
        born={(id) => words.current?.placeOf(id)}
      />
    </div>
  );
}
