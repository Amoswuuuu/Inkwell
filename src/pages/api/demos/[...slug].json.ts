import { getCollection } from 'astro:content';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { localDemos, polarization, readDemoFile } from '../../../../scripts/demos.mjs';
import { isPublic } from '../../../utils/posts';

type DemoMap = Record<string, string>;

export async function getStaticPaths() {
  // Only a published article can authorize exporting its linked HTML.
  // Serve inert JSON so opening an attachment directly cannot run it on the site origin.
  const sample = readFileSync(resolve('src/demos/polarization/index.html'), 'utf8');
  const paths: { params: { slug: string }, props: { demos: DemoMap } }[] = [
    { params: { slug: 'polarization' }, props: { demos: { [polarization]: sample } } },
  ];
  for (const post of await getCollection('posts', isPublic)) {
    const sources = localDemos(post.body ?? '');
    if (!sources.size) continue;
    if (!post.filePath) throw new Error('An inkwell-demo block requires a file-backed post.');
    const demos: DemoMap = {};
    for (const src of sources) {
      const { bytes } = readDemoFile(resolve(post.filePath), src);
      demos[src] = bytes.toString('utf8');
    }
    paths.push({ params: { slug: 'posts/' + (post.data.abbrlink || post.id) }, props: { demos } });
  }
  return paths;
}

export function GET({ props }: { props: { demos: DemoMap } }) {
  return Response.json(props.demos, { headers: { 'X-Content-Type-Options': 'nosniff' } });
}
