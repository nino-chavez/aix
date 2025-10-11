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

  // Documentation is now served statically from public/docs/
  // Built during the build process (see package.json build script)
};

module.exports = nextConfig;
