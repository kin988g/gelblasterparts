import { defineConfig } from 'astro/config';
import { writeSiteMetadata } from './scripts/site-metadata.mjs';

const site = 'https://gelblasterparts.com';

const googleTag = `<script async src="https://www.googletagmanager.com/gtm.js?id=GTM-KGB84L8C"></script>
<script>
  window.dataLayer = window.dataLayer || [];
  function gtag(){dataLayer.push(arguments);}
  gtag('js', new Date());
</script>`;

export default defineConfig({
  site,
  integrations: [{
    name: 'site-metadata',
    hooks: {
      // The build includes the Astro homepage and the static Field Guide pages.
      'astro:build:done': async ({ dir, logger }) => {
        const { pages, urls } = await writeSiteMetadata(dir, site, googleTag);
        logger.info('Updated ' + pages + ' HTML pages and generated a sitemap with ' + urls + ' URLs');
      },
    },
  }],
});
