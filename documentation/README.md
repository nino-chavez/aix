# AIQ Documentation

**Answer Intelligence Quotient - Measure Your AI Visibility**

This documentation site is built using [Docusaurus](https://docusaurus.io/), a modern static website generator.

**Live Site**: https://aiq-docs.vercel.app
**Main App**: https://aiq.signalx.studio

## Installation

```bash
npm install
```

## Local Development

```bash
npm start
```

This command starts a local development server and opens up a browser window at `http://localhost:3000`. Most changes are reflected live without having to restart the server.

## Build

```bash
npm run build
```

This command generates static content into the `build` directory and can be served using any static contents hosting service.

## Deployment to Vercel

This documentation is automatically deployed to Vercel when changes are pushed to the `main` branch.

### Initial Vercel Setup

1. **Install Vercel CLI** (if needed):
   ```bash
   npm install -g vercel
   ```

2. **Login to Vercel**:
   ```bash
   vercel login
   ```

3. **Deploy from documentation directory**:
   ```bash
   cd documentation
   vercel
   ```

4. **Configure Project Settings**:
   - Framework Preset: Other
   - Build Command: `npm run build`
   - Output Directory: `build`
   - Install Command: `npm install`
   - Root Directory: `documentation`

5. **Set Production Domain** (optional):
   ```bash
   vercel --prod
   ```

### Continuous Deployment

Once configured, Vercel automatically:
- Deploys preview builds for pull requests
- Deploys to production when merging to `main`
- Provides deployment status and URLs

### Manual Deployment

To manually deploy to production:

```bash
cd documentation
vercel --prod
```

## Documentation Structure

```
docs/
├── intro.md
├── getting-started/
│   ├── installation.md
│   ├── configuration.md
│   └── quick-start.md
├── user-guide/
│   ├── dashboard.md
│   ├── query-generation.md
│   ├── query-library.md
│   ├── query-execution.md
│   └── analytics.md
├── concepts/
│   ├── aeo-geo.md
│   ├── query-types.md
│   ├── citation-tracking.md
│   └── llm-providers.md
└── workflows/
    ├── query-discovery.md
    ├── competitive-analysis.md
    └── content-strategy.md
```

## Contributing to Documentation

1. **Edit Markdown Files**: Documentation files are in `docs/`
2. **Preview Locally**: Run `npm start` to see changes
3. **Build Test**: Run `npm run build` to ensure no errors
4. **Commit Changes**: Standard git workflow
5. **Push to GitHub**: Vercel auto-deploys

## Troubleshooting

### Broken Links Warning
If you see broken link warnings during build, check `onBrokenLinks` in `docusaurus.config.ts`. It's currently set to `'warn'` to allow development with incomplete documentation.

### Build Failures
- Clear cache: `npm run clear`
- Reinstall dependencies: `rm -rf node_modules && npm install`
- Check for MDX syntax errors in markdown files

## Documentation Resources

- [Docusaurus Documentation](https://docusaurus.io/)
- [MDX Documentation](https://mdxjs.com/)
- [Vercel Documentation](https://vercel.com/docs)
