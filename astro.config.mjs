import { readdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { defineConfig } from 'astro/config';

const googleTag = `<script async src="https://www.googletagmanager.com/gtm.js?id=GTM-KGB84L8C"></script>
<script>
  window.dataLayer = window.dataLayer || [];
  function gtag(){dataLayer.push(arguments);}
  gtag('js', new Date());
</script>`;

export default defineConfig({
  integrations: [{
    name: 'google-tag',
    hooks: {
      // The build includes the Astro homepage and the static Field Guide pages.
      'astro:build:done': async ({ dir, logger }) => {
        const files = await readdir(dir, { recursive: true, withFileTypes: true });
        const pages = files.filter((file) => file.isFile() && file.name.endsWith('.html'));

        for (const page of pages) {
          const path = join(page.parentPath, page.name);
          const html = await readFile(path, 'utf8');
          if (html.includes(googleTag)) continue;

          const updated = html.replace(/<head(?:\s[^>]*)?>/i, (head) => head + '\n' + googleTag + '\n');
          if (updated === html) {
            throw new Error('Cannot add the Google tag to a page without a head: ' + path);
          }
          await writeFile(path, updated, 'utf8');
        }

        logger.info('Google tag included in ' + pages.length + ' HTML pages');
      },
    },
  }],
});
