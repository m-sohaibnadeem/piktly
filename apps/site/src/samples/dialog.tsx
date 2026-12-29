import { useKnobs } from '@/lib/knobs';
import { wait } from '@/lib/wait';
import { Dialog, DialogField } from '~/components/dialog/dialog';
export default () => {
  const k = useKnobs();
  return (
    <div className="row">
      <Dialog
        label="Rename"
        icon="pencil"
        title="Rename project"
        confirm="Rename"
        done="Renamed"
        onConfirm={async () => {
          await wait(900);
        }}
        {...k}
      >
        <DialogField label="Name" name="name" defaultValue="Otter Studio" required />
      </Dialog>
    </div>
  );
};
