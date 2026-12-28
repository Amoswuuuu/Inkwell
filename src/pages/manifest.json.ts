import { SITE } from '../config';
import { version } from '../../package.json';

export function GET() {
  return Response.json({
    name: SITE.title,
    short_name: SITE.title,
    description: SITE.description,
    start_url: '/',
    display: 'standalone',
    background_color: '#f5f7fa',
    theme_color: '#336fe4',
    icons: [
      { src: `/logo.png?v=${version}`, sizes: '512x512', type: 'image/png', purpose: 'any' },
      { src: `/logo.svg?v=${version}`, sizes: 'any', type: 'image/svg+xml', purpose: 'any' },
    ],
    lang: SITE.author.language,
  });
}
