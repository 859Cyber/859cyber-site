import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import { guidesPage } from './src/data/guides.js';

export default defineConfig({
  site: 'https://859cyber.com',
  integrations: [
    // Hidden pages stay out of the sitemap until they go live.
    sitemap({ filter: (page) => guidesPage.live || !page.includes('/field-guides') }),
  ],
  build: {
    // Keep every stylesheet external so the Content Security Policy can stay at style-src 'self'.
    inlineStylesheets: 'never',
  },
});
