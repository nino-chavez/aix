const withBundleAnalyzer = require('@next/bundle-analyzer')({
  enabled: process.env.ANALYZE === 'true',
});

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

  // Build Performance Optimizations
  compiler: {
    // Remove console.log in production (smaller bundles, faster builds)
    removeConsole: process.env.NODE_ENV === 'production' ? {
      exclude: ['error', 'warn'], // Keep errors and warnings for debugging
    } : false,
  },
  
  experimental: {
    // Optimize package imports for faster builds and better tree-shaking
    optimizePackageImports: [
      'recharts',
      'lucide-react',
      '@radix-ui/react-icons',
      '@radix-ui/react-dialog',
      '@radix-ui/react-dropdown-menu',
      '@radix-ui/react-popover',
      '@radix-ui/react-select',
      '@radix-ui/react-tabs',
      '@radix-ui/react-toast',
      '@radix-ui/react-tooltip',
      'date-fns',
      'clsx',
      'tailwind-merge',
    ],
    
    // Enable faster CSS optimization
    optimizeCss: true,
  },

  // Optimize images
  images: {
    formats: ['image/avif', 'image/webp'],
    deviceSizes: [640, 750, 828, 1080, 1200, 1920],
    imageSizes: [16, 32, 48, 64, 96, 128, 256, 384],
  },

  // Documentation is now served statically from public/docs/
  // Built during the build process (see package.json build script)
};

module.exports = withBundleAnalyzer(nextConfig);
