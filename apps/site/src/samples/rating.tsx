import { useKnobs } from '@/lib/knobs';
import { Rating } from '~/components/rating/rating';
export default () => {
  const k = useKnobs();
  return (
    <div className="gap mid">
      <Rating label="How was your stay?" size={40} says={['Bad', 'Poor', 'Fine', 'Good', 'Great']} {...k} />
      <Rating label="Reviews" value={4.3} readOnly count={1204} size={20} />
    </div>
  );
};
