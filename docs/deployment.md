# Deployment Guide

AssetLoop is configured for Vercel. The frontend is built with Vite, while files in `api/` are deployed as Vercel serverless functions.

## 1. Connect the Git repository

1. Open the Vercel dashboard and choose **Add New → Project**.
2. Import `omjoshi-2307/AssetLoop` from GitHub.
3. Keep the project root at the repository root.
4. Confirm the framework is **Vite**.
5. Use the settings in `vercel.json`: `npm ci` for installation, `npm run build` for the build, and `dist` as the output directory.
6. Keep `main` as the production branch.

## 2. Configure environment variables

Add these in **Project → Settings → Environment Variables**. Select Production and Preview (and Development if using Vercel's local development command).

| Variable | Used by | Value |
| --- | --- | --- |
| `VITE_SUPABASE_URL` | Browser build | Your Supabase project URL |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | Browser build | Supabase publishable key |
| `SUPABASE_URL` | Serverless API | Same Supabase project URL |
| `SUPABASE_SECRET_KEY` | Serverless API only | Supabase secret key |

The `VITE_*` values are public and embedded in the browser build. The secret key must remain server-side: never prefix it with `VITE_`, commit it, or place it in client code.

Use the same Supabase project that contains the AssetLoop schema. Do not paste secret values into source files, README files, or chat messages.

## 3. Deploy

1. Save the environment variables.
2. Trigger a deployment from the connected `main` branch (or redeploy the latest commit after adding variables).
3. Wait for the Vercel build to finish.
4. Open the generated deployment URL.

Vercel builds the Vite frontend into `dist/` and deploys the `api/*.js` handlers as serverless functions. The SPA rewrites support direct refreshes on `/app` workspace routes without rewriting API paths.

## 4. Verify the deployment

After deployment, check these manually:

- Open the landing page and refresh it.
- Open a nested `/app` route directly and refresh it.
- Open `/api/assets`; a successful response is JSON (an empty list is valid).
- Submit a test listing using non-sensitive test contact details, then confirm it appears in the marketplace.
- Submit a requirement and a request, and confirm the UI reports the API result.
- Check Vercel Function logs if an API call returns a server error.

Do not use real personal contact details for test records. The current MVP does not expose owner-only deletion controls.

## 5. Local development

`npm run dev` starts the Vite frontend only. The `/api/*` routes need the Vercel Functions runtime. Use the Vercel CLI's local development command (`vercel dev`) after linking the project and configuring local environment variables.

For a frontend quality check, run:

```bash
npm ci
npm run lint
npm test
npm run build
```

## Current functional limits

Deployment does not add authentication or owner identity. AssetLoop intentionally has no login, signup, accounts, or sessions. Owner approval, booking creation, atomic inventory reservation, and requester history retrieval are implemented. Cross-device requester history requires the one-time key issued for requirements created after the requester-history migration. Deployment makes the existing MVP available online; it does not imply those workflows are complete.
