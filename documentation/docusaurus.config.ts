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
  title: 'AIX',
  tagline: 'Answer Intelligence Experience - Measure Your AI Visibility',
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
  projectName: 'aix', // Usually your repo name.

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
            'https://github.com/signal-x-studio/aix/tree/main/documentation/',
        },
        blog: false, // Disable blog
        theme: {
          customCss: './src/css/custom.css',
        },
      } satisfies Preset.Options,
    ],
  ],

  themeConfig: {
    image: 'img/docusaurus-social-card.jpg',
    colorMode: {
      defaultMode: 'light',
      disableSwitch: true, // Disable dark mode toggle
      respectPrefersColorScheme: false,
    },
    // Modern 2025 documentation standards
    docs: {
      sidebar: {
        hideable: true, // Allow users to collapse sidebar
        autoCollapseCategories: false, // Keep categories expanded for consistent UX
      },
    },
    navbar: {
      title: 'AIX',
      logo: {
        alt: 'AIX Logo',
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
          href: 'https://aix.signalx.studio',
          label: 'Launch App',
          position: 'left',
        },
        {
          type: 'search',
          position: 'right',
        },
        {
          href: 'https://github.com/signal-x-studio/aix',
          label: 'GitHub',
          position: 'right',
        },
      ],
    },
    footer: {
      style: 'light',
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
              to: '/category/user-guide',
            },
            {
              label: 'Concepts',
              to: '/category/concepts',
            },
          ],
        },
        {
          title: 'Product',
          items: [
            {
              label: 'Launch App',
              href: 'https://aix.signalx.studio',
            },
            {
              label: 'Pricing',
              href: 'https://aix.signalx.studio/#pricing',
            },
          ],
        },
        {
          title: 'Community',
          items: [
            {
              label: 'GitHub',
              href: 'https://github.com/signal-x-studio/aix',
            },
            {
              label: 'Issues',
              href: 'https://github.com/signal-x-studio/aix/issues',
            },
            {
              label: 'Discussions',
              href: 'https://github.com/signal-x-studio/aix/discussions',
            },
          ],
        },
      ],
      copyright: `Copyright © ${new Date().getFullYear()} AIX by Signal X Studio. Built with Docusaurus.`,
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
