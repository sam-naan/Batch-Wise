import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Batch Wise',
    short_name: 'Batch Wise',
    description: 'Ask the batches above you.',
    start_url: '/',
    display: 'standalone',
    background_color: '#f5f6fa',
    theme_color: '#2b3a8c',
    icons: [{ src: '/icon.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any' }],
  };
}
