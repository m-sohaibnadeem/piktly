import fs from 'node:fs';
import path from 'node:path';
import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import ts from 'typescript';
import { icons } from '@piktly/core/all';
import { STAGE_DEMOS } from './src/stage-demos';

/** The icon data in five parts, so a page loads only the styles it shows. */
function iconData(): Plugin {
  const PRE = 'virtual:icons/';
  const all = Object.values(icons);
  return {
    name: 'icon-data',
    resolveId: (id) => (id.startsWith(PRE) ? '\0' + id : undefined),
    load(id) {
      if (!id.startsWith('\0' + PRE)) return;
      const key = id.slice(PRE.length + 1) as 'base' | 's' | 'q' | 'b' | 'h';
      const data =
        key === 'base'
          ? { n: all.map((i) => i.n), a: all.map((i) => i.a), l: all.map((i) => i.l) }
          : all.map((i) => i[key]);
      return `export default () => JSON.parse(${JSON.stringify(JSON.stringify(data))});`;
    },
  };
}

/** The demos stand together in a few files, but a page shows one. */
function stages(): Plugin {
  const demos = path.resolve(import.meta.dirname, '../../motion/demos');
  return {
    name: 'stages',
    enforce: 'pre',
    resolveId: (id) => (id === 'virtual:stages' ? '\0' + id : undefined),
    load(id) {
      if (id === '\0virtual:stages')
        return `export const STAGE = {${Object.entries(STAGE_DEMOS)
          .map(
            ([part, [file, name]]) =>
              `${JSON.stringify(part)}: () => import(${JSON.stringify(`${demos}/${file}.tsx?only=${name}`)}).then((m) => m.${name})`,
          )
          .join(',\n')}};`;
      const [file, only] = id.split('?only=');
      if (!only) return;
      return prune(fs.readFileSync(file, 'utf8'), only.split(','));
    },
  };
}
function prune(text: string, only: string[]) {
  const file = ts.createSourceFile('demo.tsx', text, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  const owner = new Map<string, ts.Statement>();
  const words = (n: ts.Node, out = new Set<string>()) => {
    if (ts.isIdentifier(n)) out.add(n.text);
    n.forEachChild((c) => {
      words(c, out);
    });
    return out;
  };
  const body = file.statements.filter((s) => !ts.isImportDeclaration(s));
  for (const s of body) {
    if (
      (ts.isFunctionDeclaration(s) || ts.isInterfaceDeclaration(s) || ts.isTypeAliasDeclaration(s)) &&
      s.name
    )
      owner.set(s.name.text, s);
    else if (ts.isVariableStatement(s))
      for (const d of s.declarationList.declarations) {
        if (!ts.isIdentifier(d.name))
          throw new Error(`A demo file cannot unpack ${d.name.getText()} at the top.`);
        owner.set(d.name.text, s);
      }
    else throw new Error('A demo file holds only imports, functions and values.');
  }
  const keep = new Set<ts.Statement>();
  const used = new Set<string>();
  const take = (name: string) => {
    used.add(name);
    const s = owner.get(name);
    if (s && !keep.has(s)) {
      keep.add(s);
      words(s).forEach(take);
    }
  };
  for (const n of only) {
    if (!owner.has(n)) throw new Error(`There is no demo called ${n}.`);
    take(n);
  }
  const head = file.statements.filter(ts.isImportDeclaration).flatMap((s) => {
    const c = s.importClause;
    const from = (s.moduleSpecifier as ts.StringLiteral).text;
    if (!c) return [s.getText()];
    if (c.isTypeOnly) return [];
    const named =
      c.namedBindings && ts.isNamedImports(c.namedBindings)
        ? c.namedBindings.elements.filter((e) => !e.isTypeOnly && used.has(e.name.text))
        : [];
    if (c.name || (c.namedBindings && ts.isNamespaceImport(c.namedBindings))) return [s.getText()];
    if (!named.length) return [];
    return [
      `import { ${named.map((e) => e.getText()).join(', ')} } from '${from}${from.endsWith('-demos') ? `.tsx?only=${named.map((e) => (e.propertyName ?? e.name).text)}` : ''}';`,
    ];
  });
  return [...head, ...body.filter((s) => keep.has(s)).map((s) => s.getText())].join('\n');
}

/** While developing, every page is drawn when it is asked for. The build does the same in prerender.mjs. */
function pages(): Plugin {
  return {
    name: 'pages',
    apply: 'serve',
    configureServer(server) {
      if (server.config.server.middlewareMode) return;
      return () => {
        server.middlewares.use(async (req, res) => {
          try {
            const { draw } = await server.ssrLoadModule('/src/pages/render.tsx');
            const page = await draw(new URL(req.originalUrl ?? '/', 'http://x').pathname, {
              origin: '',
              js: '/src/client.ts',
              css: () => [],
              preload: () => [],
            });
            res.statusCode = page.found ? 200 : 404;
            res.setHeader('Content-Type', 'text/html');
            res.end(await server.transformIndexHtml(req.originalUrl ?? '/', page.text));
          } catch (e) {
            server.ssrFixStacktrace(e as Error);
            res.statusCode = 500;
            res.end(String((e as Error).stack));
          }
        });
      };
    },
  };
}

// `pnpm build` writes the scripts and styles, and then prerender.mjs writes every page as plain HTML.
export default defineConfig({
  appType: 'custom',
  plugins: [iconData(), stages(), react(), pages()],
  // Two templates have pages of their own. On their stages they are all in one, so their addresses begin with a #.
  resolve: {
    alias: [
      { find: '@', replacement: path.resolve(import.meta.dirname, 'src') },
      { find: '~demos', replacement: path.resolve(import.meta.dirname, '../../motion/demos') },
      { find: '~', replacement: path.resolve(import.meta.dirname, '../../motion/src') },
      {
        find: /^\.\.?(?:\/.*)?\/addresses$/,
        replacement: path.resolve(import.meta.dirname, '../../motion/demos/askerby-addresses.ts'),
      },
      {
        find: /^\.\.?(?:\/.*)?\/places$/,
        replacement: path.resolve(import.meta.dirname, '../../motion/demos/plainrun-places.ts'),
      },
    ],
    dedupe: ['react', 'react-dom', 'motion'],
  },
  build: {
    manifest: true,
    rollupOptions: { input: ['src/client.ts', 'src/stage.tsx'] },
    outDir: 'dist',
    emptyOutDir: true,
    chunkSizeWarningLimit: 1500,
  },
});
