// Shared PathKit (Skia path ops, WASM) instance.
import { createRequire } from 'node:module';
import fs from 'node:fs';
const require = createRequire(import.meta.url);
const dir = require.resolve('pathkit-wasm/bin/pathkit.js').replace(/pathkit\.js$/, '');
const PathKitInit = require(dir + 'pathkit.js');
export const PK = await PathKitInit({ wasmBinary: fs.readFileSync(dir + 'pathkit.wasm') });
