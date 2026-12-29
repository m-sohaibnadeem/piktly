import { useRef } from 'react';
import { OpenSea } from '~/backgrounds/open-sea/open-sea';
import { Opening } from '~/components/opening/opening';
export default () => {
  const stop = useRef<HTMLElement>(null);
  const words = useRef<HTMLHeadingElement>(null);
  return (
    <div className="scene">
      <OpenSea from={stop} around={[words]} level={0.6} stay>
        <Opening heading={2} title={'It ends\nin a point'} stop={stop} words={words} />
      </OpenSea>
    </div>
  );
};
