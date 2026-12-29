import { useKnobs } from '@/lib/knobs';
import { wait } from '@/lib/wait';
import { HoldToDelete } from '~/components/hold-to-delete/hold-to-delete';
export default () => {
  const k = useKnobs();
  return (
    <HoldToDelete
      name="Lisbon"
      note="248 photos"
      onDelete={() => wait(700)}
      onUndo={() => wait(500)}
      {...k}
    />
  );
};
