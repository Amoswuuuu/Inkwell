import { SITE } from '../config';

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
      { src: '/favicon.ico', sizes: 'any', type: 'image/x-icon' },
      { src: '/logo.svg', sizes: 'any', type: 'image/svg+xml' },
    ],
    lang: SITE.author.language,
  });
}
