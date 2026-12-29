// The rules of a new Next.js project, because that is where the parts go.
import hooks from 'eslint-plugin-react-hooks';
import { defineConfig } from 'eslint/config';
import ts from 'typescript-eslint';

export default defineConfig({
  files: ['src/**/*.{ts,tsx}'],
  extends: [ts.configs.recommended, hooks.configs.flat.recommended],
  linterOptions: { reportUnusedDisableDirectives: 'error' },
});
