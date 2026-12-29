import { useKnobs } from '@/lib/knobs';
import { StringSlider } from '~/components/string-slider/string-slider';
export default () => {
  const k = useKnobs();
  return (
    <div className="slim gap">
      <StringSlider label="Volume" defaultValue={40} unit="%" {...k} />
      <StringSlider label="Warmth" min={15} max={28} defaultValue={21} unit="°" />
    </div>
  );
};
