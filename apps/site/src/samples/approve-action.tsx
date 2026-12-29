import { useKnobs } from '@/lib/knobs';
import { useState } from 'react';
import { ApproveAction, type ActionStatus } from '~/components/approve-action/approve-action';
import { wait } from '@/lib/wait';

export default () => {
  const k = useKnobs();
  const [status, set] = useState<ActionStatus>('asking');
  const [n, again] = useState(0);
  return (
    <div>
      <ApproveAction
        key={n + JSON.stringify(k)}
        title="Send this email to Mia?"
        doing="Sending"
        done="Sent to Mia"
        undone="Nothing was sent"
        to={{ label: 'Mail', icon: 'mail' }}
        fields={[
          { id: 'subject', label: 'Subject', value: 'Friday', edit: true },
          { id: 'text', label: 'Message', value: 'The room is free from four until nine.', edit: true },
        ]}
        status={status}
        onApprove={async () => {
          set('working');
          await wait(1300);
          set('done');
        }}
        onDeny={() => set('denied')}
        {...k}
      />
      <button
        type="button"
        className="pkm-pill again"
        data-small
        data-quiet
        disabled={status === 'asking' || status === 'working'}
        onClick={() => {
          set('asking');
          again(n + 1);
        }}
      >
        Ask me again
      </button>
    </div>
  );
};
