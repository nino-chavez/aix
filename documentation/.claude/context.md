# Clear Cite Documentation

## Project Overview

Docusaurus-based documentation site for the Clear Cite application. Provides user guides, API documentation, and technical references.

## Tech Stack

- **Framework:** Docusaurus
- **Language:** TypeScript
- **Styling:** Docusaurus themes + custom CSS
- **Deployment:** Vercel
- **Parent Project:** Clear Cite (Next.js app)

## Project Location

**Path:** `~/Workspace/02-local-dev/apps/clear-cite/documentation/`

**Note:** This is a subdirectory of the main clear-cite project, not a separate repository.

## Project Structure

```
documentation/
├── docs/                   # Documentation markdown files
├── blog/                   # Blog posts (optional)
├── src/                    # Custom React components
├── static/                 # Static assets
├── docusaurus.config.ts    # Main configuration
├── sidebars.ts             # Sidebar navigation
└── package.json            # Dependencies
```

## Domains & Routing

### Production URLs
- **Via Next.js proxy:** `clear-cite.signalx.studio/docs`
  - Proxied from main Clear Cite app
  - baseUrl configured as `/docs/`
  - url configured as `https://clear-cite.signalx.studio`

### Preview/Development URLs
- **Direct Vercel:** `clear-cite-docs.vercel.app`
  - Works at root (`/`) for testing
  - Environment-based configuration switches baseUrl

## Environment-Based Configuration

The `docusaurus.config.ts` uses `VERCEL_ENV` to determine the base configuration:

```typescript
const isProduction = process.env.VERCEL_ENV === 'production';
const baseUrl = isProduction ? '/docs/' : '/';
const url = isProduction ? 'https://clear-cite.signalx.studio' : 'https://clear-cite-docs.vercel.app';
```

**Production (VERCEL_ENV === 'production'):**
- baseUrl: `/docs/`
- url: `https://clear-cite.signalx.studio`
- Accessed via: `clear-cite.signalx.studio/docs`

**Preview/Development (all other deployments):**
- baseUrl: `/` (root)
- url: `https://clear-cite-docs.vercel.app`
- Accessed via: `clear-cite-docs.vercel.app`

## Git Repository

**Parent Repository:** Same as Clear Cite main app
- Check with `git remote -v` in parent directory
- Changes are committed to the main clear-cite repo

## Development

### Install Dependencies
```bash
cd ~/Workspace/02-local-dev/apps/clear-cite/documentation
npm install
```

### Run Development Server
```bash
npm start
# Opens at http://localhost:3000
```

### Build
```bash
npm run build
```

### Serve Build Locally
```bash
npm run serve
```

## Deployment

### Automatic
- Push to main branch triggers production deployment
- baseUrl automatically set to `/docs/` for production

### Manual (if needed)
```bash
vercel --prod
```

## Common Tasks

### Add New Documentation Page
1. Create `.md` or `.mdx` file in `docs/` directory
2. Update `sidebars.ts` if needed
3. Test locally with `npm start`
4. Commit and push

### Update Navigation
Edit `sidebars.ts` to modify sidebar structure.

### Customize Theme
- Colors: Edit `docusaurus.config.ts` → `themeConfig.colorMode`
- Styles: Add custom CSS in `src/css/custom.css`
- Components: Create React components in `src/components/`

### Add Static Assets
Place files in `static/` directory. They'll be available at the root of the docs site.

## Key Configuration Files

### docusaurus.config.ts
Main configuration file containing:
- Site metadata (title, description, url)
- baseUrl configuration (environment-dependent)
- Theme configuration
- Plugin settings
- Navbar and footer config

### sidebars.ts
Defines sidebar navigation structure. Auto-generated or manually configured.

## Integration with Main App

The documentation is proxied by the main Clear Cite Next.js app using rewrites in `next.config.js`:

```javascript
async rewrites() {
  return [
    {
      source: '/docs/:path*',
      destination: 'https://clear-cite-docs.vercel.app/docs/:path*'
    }
  ]
}
```

This allows docs to be accessed at `clear-cite.signalx.studio/docs` while being a separate Docusaurus deployment.

## Troubleshooting

### Styles Not Loading
- Check baseUrl configuration in `docusaurus.config.ts`
- Ensure environment variable `VERCEL_ENV` is set correctly
- Clear build cache: `rm -rf .docusaurus build`

### 404 on Assets
- Verify assets are in `static/` directory
- Check asset paths in markdown (should be absolute from baseUrl)

### Navigation Issues
- Ensure `sidebars.ts` structure matches `docs/` directory
- Check for broken links with `npm run build` (build fails on broken links)

## Notes

- This is part of the clear-cite monorepo structure
- Uses environment-based configuration for flexible deployment
- Production baseUrl is `/docs/` to work with Next.js proxy
- Preview deployments work at root for easier testing
- All commits go to the main clear-cite repository
