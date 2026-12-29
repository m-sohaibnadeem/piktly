// One part, alone on a page. The site shows these pages in frames.
import { useEffect, type ComponentType } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource-variable/hanken-grotesk/wght.css';
import '~demos/demo.css';
import './stage.css';
import { STAGE } from 'virtual:stages';
import { followFeel } from './lib/feel';
import { followTheme } from './lib/theme';

followTheme();
followFeel();
const root = document.getElementById('root')!;
function Stage({ Part }: { Part: ComponentType }) {
  useEffect(() => {
    if (parent === window) return;
    const main = root.firstElementChild!;
    const tell = () =>
      parent.postMessage({ stage: Math.ceil(main.getBoundingClientRect().height) }, location.origin);
    const o = new ResizeObserver(tell);
    o.observe(main);
    tell();
    return () => o.disconnect();
  }, []);
  return <Part />;
}
void STAGE[root.dataset.part!]().then((Part) => createRoot(root).render(<Stage Part={Part} />));
