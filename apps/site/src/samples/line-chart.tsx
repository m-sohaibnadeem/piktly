import { useKnobs } from '@/lib/knobs';
import { LineChart } from '~/components/line-chart/line-chart';
const wave = (n: number, a: number, b: number, c: number) =>
  Math.round(a + b * Math.sin(n * 0.9) + b * 0.6 * Math.cos(n * 2.3) + c * n);
const point = (label: string, i: number, k: number) => ({
  label,
  value: wave(i, 900 * k, 180 * k, 60 * k),
  before: wave(i + 3, 800 * k, 120 * k, 40 * k),
});
const RANGES = [
  {
    id: 'week',
    label: 'Week',
    points: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((l, i) => point(l, i, 1)),
  },
  {
    id: 'year',
    label: 'Year',
    points: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'].map((l, i) =>
      point(l, i / 1.4, 22),
    ),
  },
];
export default () => {
  const k = useKnobs();
  return (
    <LineChart
      label="Sales"
      ranges={RANGES}
      sign="$"
      format={(n) => '$' + n.toLocaleString('en-US')}
      {...k}
    />
  );
};
