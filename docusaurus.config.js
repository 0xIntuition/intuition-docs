const { versions, lastVersion, defaultVersion, includeCurrentVersion } = require('./docs-versions.config');
const { redirects, createRedirects } = require('./redirects.config');

const onlyIncludeVersions = process.env.NODE_ENV === 'development' && process.env.DOCS_VERSIONS
  ? process.env.DOCS_VERSIONS.split(',').map((name) => name.trim()).filter(Boolean)
  : undefined;
// Keep the site default at V1, but let development load a subset without it.
// Pass every requested name through so Docusaurus still rejects invalid filters.
const docsLastVersion = onlyIncludeVersions && !onlyIncludeVersions.includes(lastVersion)
  ? onlyIncludeVersions[0]
  : lastVersion;

// CSS variables keep Prism's inline styles in sync with the active docs theme.
const docsCodeTheme = {
  plain: {
    color: 'var(--docs-text)',
    backgroundColor: 'var(--docs-surface)',
  },
  styles: [
    { types: ['comment', 'prolog', 'doctype', 'cdata'], style: { color: 'var(--docs-muted)' } },
    { types: ['keyword', 'boolean', 'constant', 'number', 'class-name'], style: { color: 'var(--docs-accent)' } },
    { types: ['string', 'char', 'attr-value', 'inserted'], style: { color: 'var(--docs-code-string)' } },
    { types: ['function', 'tag', 'property', 'selector'], style: { color: 'var(--docs-text)' } },
    { types: ['deleted'], style: { textDecorationLine: 'line-through' } },
  ],
};

/** @type {import('@docusaurus/types').Config} */
const meta = {
  title: 'Intuition Docs',
  tagline:
    'Explore comprehensive documentation for Intuition, including guides, references, and best practices.',
  url: 'https://www.docs.intuition.systems',
  baseUrl: '/',
  favicon: '/img/intuitionLogoGithub.png',
  i18n: {
    defaultLocale: 'en',
    locales: ['en'],
  },
  onBrokenLinks: 'throw',
};

/** @type {import('@docusaurus/plugin-content-docs').Options} */
const defaultSettings = {
  breadcrumbs: true,
  editUrl: ({ version, versionDocsDirPath, docPath }) => version === versions.v1.name
    ? undefined
    : `https://github.com/0xIntuition/intuition-docs/tree/main/${versionDocsDirPath}/${docPath}`,
  showLastUpdateTime: false,
  sidebarCollapsible: true,
  remarkPlugins: [
    [require('@docusaurus/remark-plugin-npm2yarn'), { sync: true }],
  ],
  sidebarPath: require.resolve('./sidebars.js'),
};

/** @type {import('@docusaurus/plugin-content-docs').Options[]} */
const docs = [];

/**
 * Create a section
 * @param {import('@docusaurus/plugin-content-docs').Options} options
 */
function create_doc_plugin({
  sidebarPath = require.resolve('./sidebars.js'),
  ...options
}) {
  return [
    '@docusaurus/plugin-content-docs',
    /** @type {import('@docusaurus/plugin-content-docs').Options} */
    ({
      ...defaultSettings,
      sidebarPath,
      ...options,
    }),
  ];
}

const { webpackPlugin } = require('./plugins/webpack-plugin.cjs');
const tailwindPlugin = require('./plugins/tailwind-plugin.cjs');
const docs_plugins = docs.map((doc) => create_doc_plugin(doc));

const plugins = [
  require.resolve('./plugins/markdown-export-plugin.cjs'),
  tailwindPlugin,
  ...docs_plugins,
  webpackPlugin,
  [
    '@docusaurus/plugin-client-redirects',
    {
      redirects,
      createRedirects,
    },
  ],
];

const fs = require('fs');
const sdksHTML = fs.readFileSync('./src/snippets/sdks.html', 'utf-8');
const resourcesHTML = fs.readFileSync('./src/snippets/resources.html', 'utf-8');

/** @type {import('@docusaurus/types').Config} */
const config = {
  ...meta,
  // The validated build stages all six bundles before Docusaurus resolves links.
  staticDirectories: ['static', ...(process.env.LLMS_STATIC_DIR ? [process.env.LLMS_STATIC_DIR] : [])],
  plugins,
  future: {
    experimental_faster: true,
    v4: true,
  },

  trailingSlash: false,
  themes: ['@docusaurus/theme-live-codeblock', '@docusaurus/theme-mermaid'],
  clientModules: [
    require.resolve('./src/client/set-framework.js'),
    require.resolve('./src/learn/landing-gate.ts'),
  ],
  scripts: [{ src: 'https://cdn.statuspage.io/se-v2.js', async: true }],
  markdown: {
    mermaid: true,
    hooks: { onBrokenMarkdownLinks: 'throw' },
  },
  presets: [
    [
      '@docusaurus/preset-classic',
      /** @type {import('@docusaurus/preset-classic').Options} */
      ({
        docs: {
          path: versions.current.docsDir,
          id: '_data',
          routeBasePath: versions.current.routeBase,
          ...defaultSettings,
          lastVersion: docsLastVersion,
          includeCurrentVersion,
          versions: Object.fromEntries(Object.values(versions).map(
            ({ name, label, path, banner, badge, noIndex }) =>
              [name, { label, path, banner, badge, noIndex }],
          )),
          ...(onlyIncludeVersions ? { onlyIncludeVersions } : {}),
        },
        blog: false,
        theme: {
          customCss: [
            require.resolve('./src/css/custom.css'),
            require.resolve('./src/css/api-reference.css'),
            require.resolve('./src/css/docs-design.css'),
          ],
        },
        sitemap: {
          ignorePatterns: ['**/tags/**', '/api/*', `${versions.v1.routeBase}/**`],
        },
        googleTagManager: {
          containerId: 'GTM-5FDFFSS',
        },
      }),
    ],
  ],

  themeConfig:
    /** @type {import('@docusaurus/preset-classic').ThemeConfig} */
    ({
      colorMode: {
        defaultMode: 'dark',
        disableSwitch: false,
        respectPrefersColorScheme: false,
      },
      docs: {
        sidebar: {
          autoCollapseCategories: false,
          hideable: false,
        },
      },
      navbar: {
        logo: {
          href: defaultVersion.routeBase,
          src: '/logo/light.svg',
          srcDark: '/logo/dark.svg',
          alt: 'Intuition Documentation',
          height: '40px',
          width: '101px',
        },
        hideOnScroll: false,
        items: [
          {
            label: 'Documentation',
            to: defaultVersion.routeBase,
            className: 'guides-top-header',
            position: 'left',
          },
          {
            type: 'custom-versionSwitcher',
            position: 'left',
          },
          {
            type: 'search',
            position: 'right',
          },
          {
            label: 'Ecosystem Portal',
            href: 'https://portal.intuition.systems',
            className: 'docs-nav-pill docs-nav-portal',
            position: 'right',
          },
          {
            label: 'Build',
            to: '/docs/build',
            className: 'docs-nav-pill',
            position: 'right',
          },
          {
            label: 'Request invite',
            href: 'https://app.intuition.systems/',
            className: 'docs-nav-pill docs-nav-primary',
            position: 'right',
          },
          {
            type: 'dropdown',
            label: 'More',
            className: 'docs-nav-more',
            position: 'right',
            items: [
              { label: 'GitHub', href: 'https://github.com/0xIntuition' },
              { label: 'Website', href: 'https://intuition.systems' },
              { label: 'Network Hub', href: 'https://testnet.hub.intuition.systems/' },
              { label: 'Forum', href: 'https://atlas.discourse.group' },
              { label: 'Status', href: 'https://stats.intuition.sh/' },
            ],
          },
        ],
      },
      footer: {
        logo: {
          href: '/docs',
          src: '/logo/light.svg',
          srcDark: '/logo/dark.svg',
          alt: 'Intuition Documentation',
          height: '36px',
        },
        copyright: 'Copyright © Intuition Systems Inc. since 2023. All rights reserved.',
      },
      prism: {
        theme: docsCodeTheme,
        darkTheme: docsCodeTheme,
        additionalLanguages: [
          'dart',
          'ruby',
          'groovy',
          'kotlin',
          'java',
          'swift',
          'objectivec',
          'json',
          'bash',
          'solidity',
          'typescript',
          'javascript',
          'cpp',
        ],
        magicComments: [
          {
            className: 'theme-code-block-highlighted-line',
            line: 'highlight-next-line',
            block: { start: 'highlight-start', end: 'highlight-end' },
          },
          {
            className: 'code-block-error-line',
            line: 'highlight-next-line-error',
          },
        ],
      },
      algolia: {
        appId: '02BM8VR1N5',
        apiKey: 'a57ea0ddc696d1891962958f22cc7525',
        indexName: 'Intuition Docs',
        contextualSearch: true,
        searchParameters: {},
      },
    }),


};

module.exports = config;
