import { build } from 'esbuild';
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';

// A single ESM bundle also works inside an opaque sandbox on static hosts
// without requiring cross-origin module headers or a third-party CDN.
export async function GET() {
  const require = createRequire(resolve('package.json'));
  const folder = dirname(require.resolve('three'));
  const license = readFileSync(resolve(folder, '../LICENSE'), 'utf8');
  const { outputFiles } = await build({
    entryPoints: [resolve(folder, 'three.module.js')],
    format: 'esm',
    platform: 'browser',
    bundle: true,
    minify: true,
    write: false,
    banner: { js: '/*! Three.js\n' + license + '\n*/' },
  });
  return new Response(outputFiles[0].text, {
    headers: { 'Content-Type': 'text/javascript; charset=utf-8' },
  });
}
