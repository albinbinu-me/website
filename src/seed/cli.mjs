import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { build } from 'esbuild';

const cacheDir = path.resolve(process.cwd(), '.next');
fs.mkdirSync(cacheDir, { recursive: true });
const outFile = path.join(cacheDir, 'seed.mjs');

await build({
  entryPoints: [path.resolve(process.cwd(), 'src/seed/run.ts')],
  outfile: outFile,
  bundle: true,
  platform: 'node',
  format: 'esm',
  packages: 'external',
  tsconfig: path.resolve(process.cwd(), 'tsconfig.json'),
});

try {
  await import(pathToFileURL(outFile).href);
} finally {
  fs.rmSync(outFile, { force: true });
}
