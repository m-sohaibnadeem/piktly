import { Closing, type ClosingProps } from '~/sections/closing/closing';
import { BrandMark } from '@/brand';
export default (p: Pick<ClosingProps, 'links' | 'note'>) => (
  <Closing
    title="Now it is your turn"
    text="Take one part, change every line of it, and make it yours."
    {...p}
    name={
      <span className="brand">
        <BrandMark />
        Piktly
      </span>
    }
  >
    <a className="pkm-pill" data-strong href="/start">
      Start
    </a>
    <a className="pkm-pill" href="/components">
      See the components
    </a>
  </Closing>
);
