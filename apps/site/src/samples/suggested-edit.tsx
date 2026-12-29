import { wait } from '@/lib/wait';
import { SuggestedEdit } from '~/components/suggested-edit/suggested-edit';
export default () => (
  <SuggestedEdit
    defaultValue="We are very happy to just see you here today, and we hope that you will have a really nice time."
    suggest={async ({ ask, text }) => {
      await wait(1100);
      return /long|more/i.test(String(ask))
        ? 'We are happy to see you here today, and we hope that you will have a nice time. Coffee is in the kitchen, and the garden door is open.'
        : text
            .replace(' very', '')
            .replace(' just', '')
            .replace(' really', '')
            .replace('that you will have', 'you have');
    }}
  />
);
