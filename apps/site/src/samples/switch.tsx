import { useKnobs } from '@/lib/knobs';
import { wait } from '@/lib/wait';
import { Switch } from '~/components/switch/switch';
export default () => {
  const k = useKnobs();
  return (
    <div className="slim gap">
      <Switch
        label="Weekly summary"
        defaultChecked
        text={{ on: 'You get an email every Monday', off: 'You get no email' }}
        {...k}
      />
      <Switch label="Dark at night" icons={{ on: 'moon', off: 'sun' }} {...k} />
      <Switch
        label="Share with the team"
        onChange={async () => {
          await wait(1100);
        }}
        {...k}
      />
    </div>
  );
};
