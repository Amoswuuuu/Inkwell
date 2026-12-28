import { createReadStream, readdirSync } from 'node:fs';
import { copyFile, mkdir } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';

// Match the stylesheet and fonts to the renderer, including nested npm installs.
const dist = dirname(createRequire(import.meta.resolve('rehype-katex')).resolve('katex'));
const fonts = readdirSync(join(dist, 'fonts')).filter(name => /\.(?:woff2?|ttf)$/.test(name));
const assets = new Map([
  ['/ui/deps/katex/katex.min.css', join(dist, 'katex.min.css')],
  ['/ui/deps/katex/LICENSE', join(dist, '..', 'LICENSE')],
  ...fonts.map(name => ['/ui/deps/katex/fonts/' + name, join(dist, 'fonts', name)]),
]);

export function serveMathAssets({ server }) {
  server.middlewares.use((request, response, next) => {
    const file = assets.get(request.url?.split('?')[0]);
    if (!file) return next();
    const type = file.endsWith('.css') ? 'text/css' : file.endsWith('LICENSE')
      ? 'text/plain' : 'font/' + file.split('.').at(-1);
    response.setHeader('Content-Type', type);
    createReadStream(file).on('error', next).pipe(response);
  });
}

export async function copyMathAssets(dir) {
  await mkdir(new URL('ui/deps/katex/fonts/', dir), { recursive: true });
  for (const [url, file] of assets) {
    await copyFile(file, new URL(url.slice(1), dir));
  }
}
