import type { MetadataRoute } from 'next';

/**
 * Web App Manifest.
 *
 * Enables "Add to Home Screen" on iOS Safari and Android Chrome. When the
 * user installs the site via Add to Home Screen, the app opens in
 * `standalone` display mode with no browser chrome (URL bar, back/forward,
 * tab strip removed).
 *
 * Caveat: visiting the site in a regular browser tab always shows the
 * browser's own URL bar. Mobile browsers cannot be instructed to hide
 * their chrome in a normal tab — the user MUST install the PWA first.
 *
 * Icon TODO: the current /brand/logo-gold.png asset is a 2172×724 (3:1)
 * wordmark. PWA icons SHOULD be square (192×192, 512×512). Until the
 * owner supplies a proper square icon, the wordmark is referenced as a
 * placeholder and will render letterboxed on the home screen.
 */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'IndonesianMade',
    short_name: 'IndonesianMade',
    description:
      'Buyer-first Indonesian sourcing organisation. Discover verified Indonesian manufacturers and suppliers.',
    start_url: '/',
    scope: '/',
    display: 'standalone',
    orientation: 'portrait-primary',
    background_color: '#000000',
    theme_color: '#0B1220',
    icons: [
      {
        src: '/brand/logo-gold.png',
        sizes: '2172x724',
        type: 'image/png',
        // Placeholder — wordmark is not square. Replace with a proper
        // 192x192 and 512x512 square icon when a design asset is
        // available.
        purpose: 'any',
      },
    ],
  };
}
