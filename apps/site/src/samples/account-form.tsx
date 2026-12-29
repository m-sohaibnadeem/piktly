import { useState } from 'react';
import { wait } from '@/lib/wait';
import { AccountForm, type AccountPage } from '~/components/account-form/account-form';

/** Any password with 8 characters works here, and any code except 000000. Nothing is sent. */
export default function Sample() {
  const [page, setPage] = useState<AccountPage>('in');
  const [round, setRound] = useState(0);
  const refuse = async (wrong: boolean, message: string) => {
    await wait(700);
    if (wrong) throw new Error(message);
  };

  return (
    <div
      style={{ width: '100%', maxWidth: 380, marginInline: 'auto', textAlign: 'start' }}
      onClickCapture={(event) => {
        const to = (event.target as Element).closest('a')?.getAttribute('href');
        if (!to?.startsWith('#')) return;
        event.preventDefault();
        if (to === '#again') setRound(round + 1);
        setPage(to === '#up' || to === '#forgot' ? (to.slice(1) as AccountPage) : 'in');
      }}
    >
      <AccountForm
        key={round}
        heading={2}
        page={page}
        links={{ in: '#in', up: '#up', forgot: '#forgot' }}
        onSignIn={({ password }) =>
          refuse(password.length < 8, 'That password doesn’t fit. Try 8 characters.')
        }
        onSignUp={() => wait(700)}
        onForgot={() => wait(700)}
        onCode={(code) => refuse(code === '000000', 'That code isn’t right.')}
        onPassword={() => wait(700)}
        after={
          <a className="pkm-pill" data-strong href="#again">
            Start again
          </a>
        }
      />
    </div>
  );
}
