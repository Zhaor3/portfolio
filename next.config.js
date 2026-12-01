/** @type {import('next').NextConfig} */

// GitHub Pages serves this site from /portfolio, so the deploy workflow sets
// NEXT_PUBLIC_BASE_PATH=/portfolio at build time. Locally it is empty.
// The same variable feeds src/lib/paths.ts, which prefixes raw asset URLs.
const basePath = process.env.NEXT_PUBLIC_BASE_PATH || '';

const nextConfig = {
  output: 'export',
  basePath,
  trailingSlash: true,
  images: { unoptimized: true },
};

module.exports = nextConfig;
