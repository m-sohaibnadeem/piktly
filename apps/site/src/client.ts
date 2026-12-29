// The one script of every page.
import '@fontsource-variable/hanken-grotesk/wght.css';
import './site.css';
import { followFeel } from './lib/feel';
import { begin, follow } from './lib/go';
import { followTheme } from './lib/theme';

followTheme();
followFeel();
follow();
begin();
