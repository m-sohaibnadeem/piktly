import { wait } from '@/lib/wait';
import { EmailSignUp } from '~/components/email-sign-up/email-sign-up';
export default () => (
  <EmailSignUp
    title="One good letter a month"
    text="New work from the studio."
    note="Only a sample. Nothing is sent."
    onJoin={() => wait(1200)}
  />
);
