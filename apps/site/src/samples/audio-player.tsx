import { useEffect, useState } from 'react';
import { AudioPlayer } from '~/components/audio-player/audio-player';
import { WOOD, woodSound } from '~demos/wood-sound';
export default () => {
  const [t, set] = useState<ReturnType<typeof woodSound>>();
  useEffect(() => {
    const id = setTimeout(() => set(woodSound()), 60);
    return () => clearTimeout(id);
  }, []);
  return (
    <div style={{ minHeight: 190 }}>
      {t && <AudioPlayer {...t} title="Two owls, one of them late" by="Hush, episode 12" chapters={WOOD} />}
    </div>
  );
};
