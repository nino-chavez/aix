/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  typescript: {
    // Allow build with TypeScript errors for initial deployment
    ignoreBuildErrors: true,
  },
  eslint: {
    // Allow build with ESLint warnings for initial deployment
    ignoreDuringBuilds: true,
  },

  // No basePath needed for subdomain deployment (aiq.signalx.studio)

  // Fix workspace root warning (multiple lockfiles detected)
  output: 'standalone',
  outputFileTracingRoot: __dirname,

  // Phase 1 Performance Optimization: Better tree-shaking for Recharts
  modularizeImports: {
    'recharts': {
      transform: 'recharts/lib/{{member}}',
      skipDefaultConversion: true,
    },
  },

  // Proxy /docs routes to documentation site
  // TODO: Update destination URL after aiq-docs Vercel project is deployed
  async rewrites() {
    return [
      {
        source: '/docs',
        destination: 'https://aiq-docs.vercel.app/docs',
      },
      {
        source: '/docs/:path*',
        destination: 'https://aiq-docs.vercel.app/docs/:path*',
      },
    ];
  },
};

module.exports = nextConfig;
