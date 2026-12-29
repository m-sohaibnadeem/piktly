import path from 'node:path';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

const demos = path.resolve(import.meta.dirname, 'demos');

export default defineConfig({
  root: path.resolve(import.meta.dirname, 'playground'),
  plugins: [react()],
  // The playground shows every page of a template at one address, so their links begin with a #.
  resolve: {
    alias: [
      { find: /^\.\.?(?:\/.*)?\/addresses$/, replacement: `${demos}/askerby-addresses.ts` },
      { find: /^\.\.?(?:\/.*)?\/places$/, replacement: `${demos}/plainrun-places.ts` },
    ],
  },
});
