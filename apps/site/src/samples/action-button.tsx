import { useKnobs } from '@/lib/knobs';
import { wait } from '@/lib/wait';
import { ActionButton } from '~/components/action-button/action-button';
export default () => {
  const k = useKnobs();
  return (
    <div className="row">
      <ActionButton onPress={() => wait(1500)} busy="Saving" done="Saved" {...k}>
        Save
      </ActionButton>
      <ActionButton
        tone="soft"
        icon="mail"
        onPress={async () => {
          await wait(1300);
          throw new Error('You are offline');
        }}
        busy="Sending"
        done="Sent"
        {...k}
      >
        Send
      </ActionButton>
    </div>
  );
};
