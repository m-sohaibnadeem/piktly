import { useState } from 'react';
import { PaperPlane } from '~/components/paper-plane/paper-plane';
export default () => {
  const [state, set] = useState<'here' | 'away' | 'sent'>('here');
  const go = async (back: boolean) => {
    set('away');
    await new Promise((r) => setTimeout(r, 3000));
    set(back ? 'here' : 'sent');
  };
  return (
    <div style={{ width: 'min(420px, 100%)' }}>
      <PaperPlane
        state={state}
        after={
          <div style={{ display: 'grid', justifyItems: 'center', gap: 20 }}>
            <i
              data-land=""
              style={{
                width: 11,
                height: 11,
                borderRadius: '50%',
                background: 'var(--pk-glow, light-dark(#ee5a36, #ffb27a))',
              }}
            />
            <button type="button" className="pkm-pill" onClick={() => set('here')}>
              Another sheet
            </button>
          </div>
        }
      >
        <div style={{ padding: 32, display: 'grid', gap: 16, minHeight: 330, alignContent: 'start' }}>
          <strong style={{ fontSize: 20, lineHeight: '26px' }}>Anything can be on it.</strong>
          <span style={{ fontSize: 16, lineHeight: '28px' }}>
            These words are folded with the paper. It flies for as long as something really takes, and comes
            back when that went wrong.
          </span>
          <span style={{ display: 'flex', flexWrap: 'wrap', gap: 10, marginTop: 8 }}>
            <button type="button" className="pkm-pill" data-strong onClick={() => go(false)}>
              Let it go
            </button>
            <button type="button" className="pkm-pill" onClick={() => go(true)}>
              Let it come back
            </button>
          </span>
        </div>
      </PaperPlane>
    </div>
  );
};
