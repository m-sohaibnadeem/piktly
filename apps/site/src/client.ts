// The one script of every page.
import { inject } from '@vercel/analytics';
import '@fontsource-variable/hanken-grotesk/wght.css';
import './site.css';
import { followFeel } from './lib/feel';
import { begin, follow } from './lib/go';
import { followTheme } from './lib/theme';

followTheme();
followFeel();
follow();
begin();
/* Counts visits, without cookies. It follows pushState, so pages opened in place count too. */
if (import.meta.env.PROD) inject();
