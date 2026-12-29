import type { ComponentType } from 'react';
/** Everything on the site that does something, each in a file of its own, so that a page only brings what is on it. */
export const ISLANDS = import.meta.glob<{ default: ComponentType<any> }>([
  './islands/*.tsx',
  './samples/*.tsx',
]); // eslint-disable-line @typescript-eslint/no-explicit-any
