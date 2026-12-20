import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

export default defineConfig({
  site: 'https://859cyber.com',
  integrations: [sitemap()],
  build: {
    // Keep every stylesheet external so the Content Security Policy can stay at style-src 'self'.
    inlineStylesheets: 'never',
  },
});
