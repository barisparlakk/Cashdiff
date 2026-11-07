# CashDiff

Monorepo for CashDiff.

## `web/` — landing page

Next.js (App Router, TypeScript) app with the "Coming soon" page.

```bash
cd web
npm install
npm run dev
```

### Deploying to Vercel

1. Import this repository in Vercel.
2. In **Project Settings → General**, set **Root Directory** to `web`.
3. Leave the framework preset as **Next.js** and the build settings at their defaults, then deploy.

No `vercel.json` is needed.
