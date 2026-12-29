import { useKnobs } from '@/lib/knobs';
import { NumberStepper } from '~/components/number-stepper/number-stepper';
export default () => {
  const k = useKnobs();
  return (
    <div className="row">
      <NumberStepper
        label="Guests"
        min={1}
        max={12}
        defaultValue={2}
        unit={(n) => (n === 1 ? 'guest' : 'guests')}
        {...k}
      />
      <NumberStepper label="Weight" min={0} max={20} step={0.1} decimals={1} defaultValue={1.5} unit="kg" />
    </div>
  );
};
