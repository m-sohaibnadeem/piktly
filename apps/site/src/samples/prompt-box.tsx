import { wait } from '@/lib/wait';
import { PromptBox } from '~/components/prompt-box/prompt-box';
const MODELS = [
  { id: 'fast', name: 'Fast', note: 'For quick questions' },
  { id: 'deep', name: 'Deep', note: 'For hard ones' },
];
export default () => (
  <PromptBox
    placeholder="Ask anything"
    models={MODELS}
    onSend={async () => {
      await wait(900);
    }}
  />
);
