import { useKnobs } from '@/lib/knobs';
import { wait } from '@/lib/wait';
import { EditInPlace } from '~/components/edit-in-place/edit-in-place';
export default () => {
  const k = useKnobs();
  return (
    <div>
      <EditInPlace as="h3" label="the name" defaultValue="Summer catalogue" onSave={() => wait(900)} {...k} />
      <EditInPlace
        lines
        label="the note"
        defaultValue="Sixteen pages, printed in two colours. The cover is still open."
      />
    </div>
  );
};
