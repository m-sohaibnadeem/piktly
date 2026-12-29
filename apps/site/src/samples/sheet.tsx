import { Checkbox } from '~/components/checklist/checklist';
import { Sheet } from '~/components/sheet/sheet';
export default () => (
  <div className="row">
    <Sheet
      label="Filters"
      icon="folder"
      title="What are you looking for?"
      snaps={[0.6, 0.92]}
      foot={(close) => (
        <button type="button" className="pkm-pill" data-strong style={{ width: '100%' }} onClick={close}>
          Show 24 rooms
        </button>
      )}
    >
      <div style={{ display: 'grid', gap: 4 }}>
        {[
          'With a garden',
          'With a piano',
          'Dogs are welcome',
          'By the water',
          'Near a station',
          'With a fireplace',
          'With breakfast',
          'Quiet street',
        ].map((x, i) => (
          <Checkbox key={x} label={x} defaultChecked={i === 1} />
        ))}
      </div>
    </Sheet>
  </div>
);
