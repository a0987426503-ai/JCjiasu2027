import fs from 'node:fs';
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

const seedArticles = JSON.parse(fs.readFileSync(new URL('./src/data/articles-seed.json', import.meta.url), 'utf8'));
const dataDirUrl = new URL('./src/data/', import.meta.url);
const batchFiles = fs
  .readdirSync(dataDirUrl)
  .filter((name) => /^articles-batch-\d+\.json$/.test(name))
  .sort();
const batchArticles = batchFiles.flatMap((name) =>
  JSON.parse(fs.readFileSync(new URL(`./src/data/${name}`, import.meta.url), 'utf8'))
);
const allPublishedArticles = [...seedArticles, ...batchArticles];
const articleUpdatedAtMap = new Map(
  allPublishedArticles.map((a) => [`https://jichangjiasu2027.homes/wenzhang/${a.slug}/`, a.updatedAt])
);

export default defineConfig({
  site: 'https://jichangjiasu2027.homes',
  trailingSlash: 'always',
  output: 'static',
  build: {
    format: 'directory',
  },
  integrations: [
    sitemap({
      filter: (page) =>
        !page.endsWith('/404/') && !page.endsWith('/404.html') && !page.endsWith('/sousuo/'),
      serialize(item) {
        const realDate = articleUpdatedAtMap.get(item.url);
        if (realDate) {
          item.lastmod = `${realDate}T00:00:00.000Z`;
        }
        return item;
      },
    }),
  ],
});
