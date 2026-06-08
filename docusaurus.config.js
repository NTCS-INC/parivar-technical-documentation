// @ts-check
// Docusaurus v3 — docs-only site. See https://docusaurus.io/docs/configuration
const { themes: prismThemes } = require('prism-react-renderer');

/** @type {import('@docusaurus/types').Config} */
const config = {
  title: 'Parivar Rebuild Docs',
  tagline: 'NestJS · Next.js · Flutter/RN · Postgres · Redis',

  // Update these to your real deployment URL after Vercel gives you a domain.
  url: 'https://parivar-rebuild-docs.vercel.app',
  baseUrl: '/',

  // Broken links only warn (the docs contain illustrative angle-bracket / inline-code tokens).
  onBrokenLinks: 'warn',
  onBrokenAnchors: 'warn',

  // Treat .md as CommonMark (so JSON braces and <placeholder> tokens don't trip MDX/JSX parsing).
  markdown: {
    format: 'detect',
    hooks: {
      onBrokenMarkdownLinks: 'warn',
    },
  },

  i18n: { defaultLocale: 'en', locales: ['en'] },

  presets: [
    [
      'classic',
      /** @type {import('@docusaurus/preset-classic').Options} */
      ({
        docs: {
          // Serve docs at the site root (no /docs prefix).
          routeBasePath: '/',
          sidebarPath: require.resolve('./sidebars.js'),
        },
        blog: false,
        theme: {
          customCss: require.resolve('./src/css/custom.css'),
        },
      }),
    ],
  ],

  themeConfig:
    /** @type {import('@docusaurus/preset-classic').ThemeConfig} */
    ({
      colorMode: {
        defaultMode: 'light',
        respectPrefersColorScheme: true,
      },
      navbar: {
        title: 'Parivar Rebuild Docs',
        items: [
          {
            type: 'docSidebar',
            sidebarId: 'docsSidebar',
            position: 'left',
            label: 'Documentation',
          },
        ],
      },
      footer: {
        style: 'dark',
        copyright:
          'Parivar — internal engineering documentation. Built with Docusaurus.',
      },
      prism: {
        theme: prismThemes.github,
        darkTheme: prismThemes.dracula,
        additionalLanguages: ['bash', 'json', 'sql'],
      },
      tableOfContents: {
        minHeadingLevel: 2,
        maxHeadingLevel: 4,
      },
    }),
};

module.exports = config;
