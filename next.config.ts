import type { NextConfig } from 'next';

const csp = [
  "default-src 'self'", "script-src 'self' 'unsafe-inline'" + (process.env.NODE_ENV === 'development' ? " 'unsafe-eval'" : ''),
  "style-src 'self' 'unsafe-inline'", "img-src 'self' data: https://tile.openstreetmap.org", "font-src 'self'",
  // The browser asks the map servers itself when they turn our server away.
  "connect-src 'self' https://overpass-api.de https://overpass.private.coffee https://overpass.kumi.systems",
  "frame-ancestors 'none'", "base-uri 'self'", "form-action 'self'",
].join('; ');

const config: NextConfig = {
  poweredByHeader: false,
  serverExternalPackages: ['undici'],
  // The exclusion index is read from disk at run time, so it has to be shipped with the functions.
  outputFileTracingIncludes: { '/api/*': ['./data/leie.json.gz'] },
  async redirects() {
    return ['find', 'audit', 'calls'].map((p) => ({ source: `/${p}`, destination: `/us/${p}`, permanent: true }));
  },
  async headers() {
    return [{
      source: '/(.*)',
      headers: [
        { key: 'Content-Security-Policy', value: csp },
        { key: 'X-Content-Type-Options', value: 'nosniff' },
        { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
        { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(self)' },
      ],
    }];
  },
};
export default config;
