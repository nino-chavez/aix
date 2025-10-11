import {themes as prismThemes} from 'prism-react-renderer';
import type {Config} from '@docusaurus/types';
import type * as Preset from '@docusaurus/preset-classic';

// This runs in Node.js - Don't use client-side code here (browser APIs, JSX...)

// Environment-based configuration for dual deployment modes:
// - Production (via gateway): aiq.signalx.studio/docs/
// - Preview (direct Vercel): aiq-docs.vercel.app/
const isProduction = process.env.VERCEL_ENV === 'production';
const baseUrl = isProduction ? '/docs/' : '/';
const url = isProduction ? 'https://aiq.signalx.studio' : 'https://aiq-docs.vercel.app';

const config: Config = {
  title: 'AIQ',
  tagline: 'Answer Intelligence Quotient - Measure Your AI Visibility',
  favicon: 'img/favicon.ico',

  // Future flags, see https://docusaurus.io/docs/api/docusaurus-config#future
  future: {
    v4: true, // Improve compatibility with the upcoming Docusaurus v4
  },

  // Dynamic URL and baseUrl based on deployment environment
  url,
  baseUrl,

  // GitHub pages deployment config.
  // If you aren't using GitHub pages, you don't need these.
  organizationName: 'signal-x-studio', // Usually your GitHub org/user name.
  projectName: 'aiq', // Usually your repo name.

  onBrokenLinks: 'warn', // Allow broken links during initial documentation phase

  // Even if you don't use internationalization, you can use this field to set
  // useful metadata like html lang. For example, if your site is Chinese, you
  // may want to replace "en" with "zh-Hans".
  i18n: {
    defaultLocale: 'en',
    locales: ['en'],
  },

  presets: [
    [
      'classic',
      {
        docs: {
          routeBasePath: '/', // Docs at root of baseUrl (no extra /docs/ prefix)
          sidebarPath: './sidebars.ts',
          editUrl:
            'https://github.com/signal-x-studio/aiq/tree/main/documentation/',
        },
        blog: false, // Disable blog
        theme: {
          customCss: './src/css/custom.css',
        },
      } satisfies Preset.Options,
    ],
  ],

  themeConfig: {
    // Replace with your project's social card
    image: 'img/docusaurus-social-card.jpg',
    colorMode: {
      defaultMode: 'dark', // Dark mode-first to match main app
      disableSwitch: false, // Keep light/dark toggle
      respectPrefersColorScheme: false, // Override with dark default
    },
    // Modern 2025 documentation standards
    docs: {
      sidebar: {
        hideable: true, // Allow users to collapse sidebar
        autoCollapseCategories: true, // Auto-collapse categories for cleaner navigation
      },
    },
    navbar: {
      title: 'AIQ',
      logo: {
        alt: 'AIQ Logo',
        src: 'img/logo.svg',
      },
      hideOnScroll: true, // Modern UX: hide navbar on scroll down
      items: [
        {
          type: 'docSidebar',
          sidebarId: 'tutorialSidebar',
          position: 'left',
          label: 'Docs',
        },
        {
          href: isProduction ? 'https://aiq.signalx.studio' : 'https://aiq.vercel.app',
          label: 'Launch App',
          position: 'left',
        },
        {
          type: 'search',
          position: 'right',
        },
        {
          href: 'https://github.com/signal-x-studio/aiq',
          label: 'GitHub',
          position: 'right',
        },
      ],
    },
    footer: {
      style: 'dark',
      links: [
        {
          title: 'Documentation',
          items: [
            {
              label: 'Getting Started',
              to: '/intro',
            },
            {
              label: 'User Guide',
              to: '/docs/category/user-guide',
            },
            {
              label: 'Concepts',
              to: '/docs/category/concepts',
            },
          ],
        },
        {
          title: 'Product',
          items: [
            {
              label: 'Launch App',
              href: isProduction ? 'https://aiq.signalx.studio' : 'https://aiq.vercel.app',
            },
            {
              label: 'Pricing',
              href: isProduction ? 'https://aiq.signalx.studio/#pricing' : 'https://aiq.vercel.app/#pricing',
            },
          ],
        },
        {
          title: 'Community',
          items: [
            {
              label: 'GitHub',
              href: 'https://github.com/signal-x-studio/aiq',
            },
            {
              label: 'Issues',
              href: 'https://github.com/signal-x-studio/aiq/issues',
            },
            {
              label: 'Discussions',
              href: 'https://github.com/signal-x-studio/aiq/discussions',
            },
          ],
        },
      ],
      copyright: `Copyright © ${new Date().getFullYear()} AIQ by Signal X Studio. Built with Docusaurus.`,
    },
    prism: {
      theme: prismThemes.github,
      darkTheme: prismThemes.dracula,
      additionalLanguages: ['bash', 'json', 'typescript', 'javascript', 'jsx', 'tsx', 'sql'],
    },
    // Table of Contents settings for better readability
    tableOfContents: {
      minHeadingLevel: 2,
      maxHeadingLevel: 4,
    },
  } satisfies Preset.ThemeConfig,
};

export default config;
