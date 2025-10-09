/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  typescript: {
    // Fail build on TypeScript errors
    ignoreBuildErrors: false,
  },
  eslint: {
    // Fail build on ESLint errors
    ignoreDuringBuilds: false,
  },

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
};

module.exports = nextConfig;
