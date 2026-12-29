import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig, type Plugin } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

// "owner/repo" is set by GitHub Actions. Locally the app is served from /.
const [owner, repository] = process.env.GITHUB_REPOSITORY?.split('/') ?? [];
// A repository called owner.github.io is served from the root of its address.
const base = repository && repository.toLowerCase() !== `${owner}.github.io`.toLowerCase() ? `/${repository}/` : '/';
const description = 'Name the country from its outline. A daily puzzle and more, free, and it works offline.';

/** Adds to the built page what depends on its address, and a policy that lets it load nothing from elsewhere. */
function pageMetadata(): Plugin {
  const address = owner ? `https://${owner.toLowerCase()}.github.io${base}` : undefined;
  const policy = [
    "default-src 'none'",
    "script-src 'self'",
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' blob: data:",
    "font-src 'self'",
    "connect-src 'self'",
    "manifest-src 'self'",
    "worker-src 'self'",
    "base-uri 'none'",
    "form-action 'none'",
  ].join('; ');
  const meta = (attrs: Record<string, string>) => ({ tag: 'meta', attrs, injectTo: 'head' as const });
  return {
    name: 'page-metadata',
    apply: 'build',
    transformIndexHtml: () => [
      { ...meta({ 'http-equiv': 'Content-Security-Policy', content: policy }), injectTo: 'head-prepend' },
      meta({ property: 'og:type', content: 'website' }),
      meta({ property: 'og:title', content: 'Shape Guesser' }),
      meta({ property: 'og:description', content: description }),
      meta({ property: 'og:locale', content: 'en_GB' }),
      // Preview images need a full address, which is only known when GitHub builds the site.
      ...(address
        ? [
            meta({ property: 'og:url', content: address }),
            meta({ property: 'og:image', content: `${address}social.png` }),
            meta({ property: 'og:image:width', content: '1200' }),
            meta({ property: 'og:image:height', content: '630' }),
            meta({ property: 'og:image:alt', content: 'Shape Guesser: name the country from its outline' }),
            meta({ name: 'twitter:card', content: 'summary_large_image' }),
          ]
        : []),
    ],
  };
}

export default defineConfig({
  base,
  // The shapes are one large file on purpose: every game needs them. See `npm run size`.
  build: { chunkSizeWarningLimit: 900 },
  plugins: [
    react(),
    tailwindcss(),
    pageMetadata(),
    VitePWA({
      // The new version waits until the player asks for it: see src/state/update.ts.
      registerType: 'prompt',
      injectRegister: false,
      includeAssets: ['favicon.svg', 'apple-touch-icon.png'],
      manifest: {
        id: base,
        name: 'Shape Guesser',
        short_name: 'Shape Guesser',
        description,
        lang: 'en-GB',
        start_url: base,
        scope: base,
        display: 'standalone',
        background_color: '#f5ecd9',
        theme_color: '#f5ecd9',
        categories: ['games', 'education'],
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,woff2}'],
        cleanupOutdatedCaches: true,
      },
    }),
  ],
});
