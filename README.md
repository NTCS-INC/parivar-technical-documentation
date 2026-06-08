# Parivar Rebuild Docs (Docusaurus)

A static documentation site for the Parivar platform rebuild (NestJS + Next.js + Flutter/RN). Built with [Docusaurus 3](https://docusaurus.io/).

## Contents

The documentation lives in `docs/`:

| Page | File |
| --- | --- |
| Overview / index | `docs/intro.md` |
| Technical Architecture | `docs/architecture.md` |
| Module Reference | `docs/modules.md` |
| Data Model & Schema | `docs/data-model.md` |
| Clinical Reporting | `docs/clinical-reporting.md` |
| Account Lifecycle | `docs/account-lifecycle.md` |

To edit content, just edit those markdown files. Sidebar order is set in `sidebars.js`; each file's title/order comes from its front matter.

## Run locally

```bash
npm install
npm start          # dev server with hot reload at http://localhost:3000
```

## Build

```bash
npm run build      # outputs static site to ./build
npm run serve      # preview the production build locally
```

## Deploy to Vercel

This repo is Vercel-ready (`vercel.json` is included).

1. Push this folder to a Git repository (GitHub/GitLab/Bitbucket).
2. In Vercel, **Add New → Project** and import the repo.
3. Vercel auto-detects Docusaurus. Settings (already in `vercel.json`):
   - Framework preset: **Docusaurus**
   - Build command: `npm run build`
   - Output directory: `build`
   - Install command: `npm install`
4. Deploy. After you get a domain, update `url` in `docusaurus.config.js`.

> No environment variables are required.

## Notes

- Docs are served at the site **root** (`routeBasePath: '/'`), so the Overview page is the homepage.
- `markdown.format: 'detect'` makes `.md` files render as CommonMark, which keeps JSON `{ }` and `<placeholder>` tokens in the docs from being parsed as JSX.
- Node 18+ is required (see `engines` in `package.json`).
