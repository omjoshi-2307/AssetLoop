# AGENTS.md — AssetLoop Frontend Engineering Guide

## Project Purpose

**AssetLoop** is a B2B Business Asset Utilization & Recovery Ecosystem. It helps organizations turn idle, surplus, or underutilized commercial and industrial assets into measurable value through three core circular workflows: **RENT**, **SELL**, and **REUSE**.

## Technology Stack

- **Runtime & Build:** React 19 (`^19.3.1`), TypeScript (`~6.0.3`), Vite 8 (`^8.4.0`)
- **Styling:** Tailwind CSS v4 (`^4.3.5`) via `@tailwindcss/vite`
- **UI Primitives:** `shadcn/ui` (`base-nova` style, `neutral` base color, CSS variables enabled, `@base-ui/react` primitives)
- **Icons:** `lucide-react`
- **Routing:** `react-router-dom` v7 (`createBrowserRouter` + `RouterProvider`)
- **Backend Platform (Planned):** `@supabase/supabase-js`
- **Linting:** ESLint (`eslint.config.js` with `typescript-eslint`, `eslint-plugin-react-hooks`, `eslint-plugin-react-refresh`)

## Architecture Conventions

Source code lives under `src/` with clear separation between app shell, reusable UI, domain features, configuration, and shared utilities:

- `src/app/` — Root composition (`App.tsx`), central router (`router.tsx`), and `providers/` (`AppProviders.tsx`).
- `src/components/ui/` — `shadcn/ui` primitives managed via the shadcn CLI (`components.json`).
- `src/components/layout/` — Shared shell components (`RootLayout.tsx`, `RoutePlaceholder.tsx`).
- `src/features/` — Domain-sliced feature modules (`auth/`, `dashboard/`, `marketplace/`, `assets/`, `bookings/`, `requests/`, `matching/`, `analytics/`) added as each module is implemented.
- `src/lib/` — Infrastructure clients and utilities (`lib/utils.ts`, `lib/supabase/client.ts`).
- `src/config/` — Typed runtime env access (`env.ts`) and navigation/route definitions (`navigation.ts`).
- `src/types/` — Shared TypeScript interfaces and domain types.
- `src/styles/globals.css` — Tailwind CSS v4 entry point, `@theme inline` mappings, and CSS custom property tokens.

Path alias `@/*` maps directly to `./src/*` in `vite.config.ts`, `tsconfig.json`, and `tsconfig.app.json`.

## TypeScript & React Coding Standards

- Follow `tsconfig.app.json` compiler rules strictly: `verbatimModuleSyntax`, `erasableSyntaxOnly`, `noUnusedLocals`, and `noUnusedParameters` are enabled.
- Use `import type` for type-only imports (`verbatimModuleSyntax`).
- Do **not** add `baseUrl` to `tsconfig` files; TypeScript 6 deprecates `baseUrl` in favor of relative `paths` entries (`"@/*": ["./src/*"]`).
- Avoid TypeScript `enum` or parameter properties that violate `erasableSyntaxOnly`; prefer `as const` objects and union types.
- Write small, focused functional components with explicit prop interfaces and shallow nesting.
- Keep business logic and data fetching cleanly separated from presentational components.
- Never duplicate route maps, form schemas, or shared UI patterns; extract shared helpers or data-driven structures.

## Component Reuse & Design System Guidelines

- Always check `src/components/ui/` before creating custom low-level controls.
- Add new primitives via `npx shadcn@latest add <component>` rather than hand-rolling accessible primitives.
- Keep `eslint.config.js` strict; the scoped `react-refresh/only-export-components` override applies only to `src/components/ui/**/*.{ts,tsx}` for shadcn variant exports.
- The current styling foundation uses shadcn/ui's default **neutral** tokens in `src/styles/globals.css`. When implementing the UI phase, apply the **Sapphire & Slate** palette documented in [docs/architecture.md](docs/architecture.md) consistently via CSS variables and Tailwind v4 `@theme inline` tokens rather than scattered arbitrary hex values.

## Security Requirements

- Never commit `.env`, `.env.local`, API keys, tokens, or credentials to Git.
- Use `.env.example` strictly for empty placeholder keys (`VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`).
- Only browser-safe public values may use the `VITE_` prefix. Never place Supabase `service_role` keys or private secrets in frontend code.
- Enforce multi-tenant authorization via Supabase Row Level Security (RLS) policies on the backend; never treat client-side route guards or UI checks as security boundaries.
- Validate and sanitize user-supplied data and external payloads before rendering or mutating state.

## Instructions for Future AGY Tasks

1. **Inspect Before Editing:** Read `package.json`, `components.json`, `src/styles/globals.css`, `src/app/router.tsx`, and relevant feature docs before making changes.
2. **Respect Tailwind CSS v4:** Do not introduce a legacy `tailwind.config.js` unless strictly required; configure theme tokens in `src/styles/globals.css` using `@theme inline` and CSS variables.
3. **Preserve Aliases:** Keep `@/` consistent across `vite.config.ts`, `tsconfig.json`, `tsconfig.app.json`, and `components.json`.
4. **Keep Dependencies Lean:** Avoid adding overlapping UI libraries, CSS-in-JS runtimes, or unused packages.
5. **Verify Every Change:** Run `npm run build` (`tsc -b && vite build`) and `npm run lint` (`eslint .`), and verify affected routes in the running app after changes.
6. **Do Not Auto-Commit:** Leave Git commits and branch management to the user unless explicitly requested.
