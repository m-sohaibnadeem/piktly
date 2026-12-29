import { cx } from '../../foundation/base';
import { NumberStepper } from '../number-stepper/number-stepper';
import { Switch } from '../switch/switch';
import './agent-rule.css';

export type AgentRuleShape = {
  id: string;
  label: string;
  /** What is true when it may, and when it may not. */
  on: string;
  off: string;
  /** Up to how much, when it may. */
  limit?: { start: number; min: number; max: number; step: number };
};

export type AgentRuleProps = {
  rule: AgentRuleShape;
  permit: { on: boolean; limit: number };
  onChange: (change: { on?: boolean; limit?: number }) => void;
  sign?: '$' | '€' | '£';
  /** The word before the limit. */
  limit?: string;
  className?: string;
};

/** One thing that an agent may do without asking you, and up to how much. */
export function AgentRule({
  rule,
  permit,
  onChange,
  sign = '$',
  limit = 'Up to',
  className,
}: AgentRuleProps) {
  return (
    <div className={cx('pkm-base pkm-arule', className)}>
      <Switch
        label={rule.label}
        text={{ on: rule.on, off: rule.off }}
        size={26}
        checked={permit.on}
        onChange={(on) => onChange({ on })}
      />
      {rule.limit && (
        <div>
          <span aria-hidden="true">{limit}</span>
          <NumberStepper
            small
            hideLabel
            label={`${rule.label}, ${limit.toLowerCase()} ${sign}`}
            sign={sign}
            value={permit.limit}
            onChange={(value) => onChange({ limit: value })}
            min={rule.limit.min}
            max={rule.limit.max}
            step={rule.limit.step}
          />
        </div>
      )}
    </div>
  );
}
