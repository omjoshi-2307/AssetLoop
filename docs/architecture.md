# AssetLoop — Frontend Architecture

## 1. Architecture Overview

AssetLoop is a client-side Single Page Application (SPA) built with React 19, TypeScript 6, Vite 8, Tailwind CSS v4, and `shadcn/ui`. The codebase is structured to support incremental delivery of independent B2B asset lifecycle modules while maintaining centralized routing, typed configuration, and a unified visual system.

```
src/
├── app/
│   ├── App.tsx                  # Root component composing providers and RouterProvider
│   ├── router.tsx               # Central React Router configuration
│   └── providers/
│       └── AppProviders.tsx     # Top-level context providers boundary
├── components/
│   ├── ui/                      # shadcn/ui primitives (Base UI + CVA + Tailwind v4)
│   └── layout/                  # Shell and structural layout components
├── features/                    # Domain-sliced feature modules (added per implementation phase)
├── config/
│   ├── env.ts                   # Typed VITE_* environment configuration
│   └── navigation.ts            # Central route metadata and navigation entries
├── lib/
│   ├── utils.ts                 # Classname merge helper (`cn`)
│   └── supabase/
│       └── client.ts            # Lazy Supabase client placeholder
├── types/
│   └── navigation.ts            # Shared navigation and route types
├── styles/
│   └── globals.css              # Tailwind v4 entry, theme variables, base layer
└── main.tsx                     # Application DOM bootstrap
```

## 2. Feature Organization

Feature code is organized vertically under `src/features/` by business capability so UI, hooks, API queries, validation schemas, and feature-local types stay cohesive:

| Feature Folder | Responsibility |
| --- | --- |
| `features/auth/` | Authentication views, session context integration, organization onboarding |
| `features/dashboard/` | Overview KPIs, utilization summary, recovery highlights |
| `features/marketplace/` | Searchable B2B catalog for RENT, SELL, and REUSE listings |
| `features/assets/` | Owned asset inventory, availability windows, listing management |
| `features/bookings/` | Rental reservations, booking lifecycle states, handover/return logs |
| `features/requests/` | Inbound/outbound inquiries and workflow approvals across RENT/SELL/REUSE |
| `features/matching/` | SmartMatch recommendations pairing idle supply with open demand |
| `features/analytics/` | Utilization rates, revenue/cost recovery, and circular reuse metrics |

Shared cross-feature components belong in `src/components/`, shared utilities and backend clients belong in `src/lib/`, and shared domain contracts belong in `src/types/`. Folders under `src/features/` are created as each module is built to avoid dead stubs.

## 3. Routing Approach

Routing uses `react-router-dom` v7 (`createBrowserRouter` + `RouterProvider`) defined centrally in `src/app/router.tsx`:

- **Metadata-Driven Navigation:** `src/config/navigation.ts` defines the canonical list of top-level navigation routes (`APP_ROUTES`), preventing drift between sidebar/header navigation and route registration.
- **Root Layout Shell:** All primary routes render inside `RootLayout` (`src/components/layout/RootLayout.tsx`) via `<Outlet />`.
- **Phase 1 Placeholder Routes:**
  - `/` — Overview
  - `/marketplace` — Marketplace
  - `/assets` — My Assets
  - `/bookings` — Bookings
  - `/requests` — Requests
  - `/smartmatch` — SmartMatch
  - `/analytics` — Analytics
  - `/settings` — Settings
  - `*` — Fallback Not Found handler

As feature modules are implemented, route entries in `src/app/router.tsx` will swap `RoutePlaceholder` for lazy-loaded or direct feature page components, with protected route wrappers introduced alongside Supabase authentication.

## 4. Design System — Sapphire & Slate

Phase 1 initializes `shadcn/ui` (`base-nova`, `neutral` base color) in `src/styles/globals.css` as a clean baseline. The next UI implementation phase will apply AssetLoop's **Sapphire & Slate** design system on top of those CSS variables and `@theme inline` tokens:

| Token | Hex Value | Intended Role |
| --- | --- | --- |
| Navy | `#101B33` | Dark navigation surfaces, high-contrast headers, executive emphasis |
| Primary Blue | `#2563EB` | Primary actions, active navigation states, interactive focus |
| Teal | `#0F766E` | Circular reuse indicators, SmartMatch & recovery accents |
| Background | `#F8FAFC` | Application canvas background |
| Border | `#E2E8F0` | Card dividers, table strokes, input boundaries |
| Secondary Text | `#64748B` | Supporting metadata, muted labels, table captions |
| Success | `#16A34A` | Available assets, approved bookings, positive recovery metrics |
| Warning | `#F59E0B` | Pending requests, maintenance holds, expiring windows |

Keeping these tokens centralized in `src/styles/globals.css` ensures all `shadcn/ui` primitives and Tailwind utility classes (`bg-primary`, `border-border`, `text-muted-foreground`, etc.) inherit the brand theme automatically.

## 5. Planned Supabase Integration

Backend services will integrate through `@supabase/supabase-js`:

1. **Client Initialization:** `src/lib/supabase/client.ts` reads `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` via `src/config/env.ts`. Until credentials are provided in `.env.local`, `isSupabaseConfigured()` returns `false` and `supabase` remains `null` so local UI development never fails or connects unexpectedly.
2. **Authentication & Multi-Tenancy:** Supabase Auth will manage user sessions, mapped to organization workspaces and role-based memberships enforced via PostgreSQL Row Level Security (RLS).
3. **Database & Workflows:** Core tables will model organizations, assets, availability windows, marketplace listings (`RENT`, `SELL`, `REUSE`), requests, bookings, and recovery transactions.
4. **Storage:** Supabase Storage buckets will store asset photography, inspection sheets, and handover documentation behind signed URLs or RLS-scoped policies.
5. **Matching & Automation:** SmartMatch scoring and state transition notifications can leverage PostgreSQL functions / Supabase Edge Functions without leaking privileged keys to the client.
