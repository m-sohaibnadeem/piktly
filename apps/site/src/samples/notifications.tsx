import { Notifications, notify } from '~/components/notifications/notifications';
export default () => (
  <div className="bell">
    <Notifications />
    <div className="row">
      <button
        type="button"
        className="pkm-pill"
        onClick={() => notify({ title: 'Mia answered you', text: 'Looks good to me. Ship it on Friday.' })}
      >
        A message
      </button>
      <button
        type="button"
        className="pkm-pill"
        onClick={() => notify.done('3 files deleted', { action: { label: 'Undo', onClick: () => {} } })}
      >
        Delete files
      </button>
    </div>
  </div>
);
