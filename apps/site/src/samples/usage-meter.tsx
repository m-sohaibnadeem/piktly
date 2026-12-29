import { useKnobs } from '@/lib/knobs';
import { UsageMeter } from '~/components/usage-meter/usage-meter';
export default () => {
  const k = useKnobs();
  return (
    <UsageMeter
      plan="Pro plan"
      more={{ label: 'Get more', onClick: () => {} }}
      limits={[
        {
          id: 'month',
          label: 'This month',
          used: 1_240_000,
          limit: 3_000_000,
          unit: 'tokens',
          parts: [
            { label: 'Chats', used: 720_000 },
            { label: 'Code', used: 390_000 },
            { label: 'Pictures', used: 130_000 },
          ],
        },
        { id: 'pictures', label: 'Today', used: 46, limit: 50, unit: 'pictures' },
      ]}
      {...k}
    />
  );
};
