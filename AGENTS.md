# AGENTS.md — AssetLoop Engineering Guide

## 1. Project identity

**AssetLoop** is a B2B Business Asset Utilization & Recovery Ecosystem. It helps organizations put underused equipment and infrastructure back to work through three lifecycle paths:

- **RENT** — temporary access and recurring value for the asset owner.
- **SELL** — capital recovery from surplus assets.
- **REUSE** — extend useful asset life through redistribution.

The priority differentiator is structured, bulk, date-aware requirement matching for startups, businesses, and event organizers. Example: an organizer needs 40 laptops, 5 projectors, and 40 chairs for a two-day event.

Read [docs/product-scope.md](docs/product-scope.md) for the product requirements and [docs/architecture.md](docs/architecture.md) for current and planned architecture.

## 2. Current implementation status

The repository currently contains:
- React 19 + TypeScript + Vite application foundation.
- React Router configuration and responsive shared application shell.
- Tailwind CSS v4 and approved monochrome design tokens.
- Workspace overview with truthful empty states; no seeded business records or simulated metrics.
- Placeholder routes for Marketplace, My Assets, Bookings, Requests, SmartMatch, Analytics, and Settings.
- Supabase client configuration boundary, but no connected production backend or persistent workflows.

Do not introduce fabricated business records, sample KPIs, simulated activity, fake notifications, or mock search results. Do not describe placeholder routes or planned integrations as completed functionality. Update the documentation when a feature is implemented and verified.

## 3. Technology stack

- **Runtime/build:** React 19, TypeScript 6, Vite 8.
- **Styling:** Tailwind CSS v4 through \`@tailwindcss/vite\`.
- **UI primitives:** shadcn/ui, Base UI, and class-variance-authority.
- **Icons:** lucide-react.
- **Routing:** react-router-dom v7.
- **Backend integration (planned):** @supabase/supabase-js.
- **Linting:** ESLint with typescript-eslint, eslint-plugin-react-hooks, and eslint-plugin-react-refresh.

Use \`package.json\` and \`package-lock.json\` as the source of truth for exact installed versions.

## 4. Source organization

- \`src/app/\` — application composition, providers, and route tree.
- \`src/components/ui/\` — reusable shadcn/ui primitives.
- \`src/components/layout/\` — shared application shell and route scaffolding.
- \`src/features/dashboard/\` — implemented dashboard feature and its demo data.
- \`src/features/<domain>/\` — create a domain feature folder when its implementation begins (for example, marketplace, assets, bookings, requests, or matching).
- \`src/config/\` — runtime environment and navigation configuration.
- \`src/lib/\` — shared utilities and infrastructure clients.
- \`src/types/\` — shared TypeScript types.
- \`src/styles/globals.css\` — Tailwind v4 entry point and design tokens.
- \`docs/\` — product scope, architecture, and engineering documentation.

Do not create empty feature directories just to imply that a module exists. Keep feature-specific UI, hooks, validation, and data access close to the feature.

## 5. TypeScript and React standards

- Follow the compiler settings in the relevant tsconfig files.
- Use \`import type\` for type-only imports when required by \`verbatimModuleSyntax\`.
- Do not add deprecated \`baseUrl\` settings; preserve the existing \`@/*\` path alias configuration.
- Avoid TypeScript constructs disallowed by \`erasableSyntaxOnly\`; prefer \`as const\` objects and union types over enums.
- Use small, focused functional components with explicit prop types.
- Keep business rules and data access out of presentational components.
- Avoid duplicated route maps and duplicated domain logic.
- Use stable, descriptive names and handle loading, empty, error, and success states.

## 6. UI and accessibility standards

- Follow the existing Sapphire & Slate design tokens in \`src/styles/globals.css\`.
- Prefer existing primitives in \`src/components/ui/\` before introducing a new control.
- Add shadcn/ui primitives with the configured CLI when appropriate; inspect generated code and keep only what the feature needs.
- Respect native HTML semantics. Do not override a button's native role with list, tab, or other unrelated roles.
- Every interactive element must be keyboard operable and have an accessible name.
- Provide visible focus states and appropriate labels for inputs and icon-only controls.
- Do not rely on color alone to communicate status.
- Test layouts at desktop, tablet, and narrow mobile widths.
- Avoid unnecessary gradients, excessive glass effects, and decorative UI that obscures operational information.

## 7. Business logic invariants

- Support the three distinct listing paths: RENT, SELL, and REUSE.
- Treat event and bulk requirements as first-class use cases.
- For rentals, check both requested quantity and date availability.
- Never allow an approved reservation to allocate more units than are available.
- A request is not a confirmed booking until owner approval and a successful backend reservation.
- Enforce final availability checks atomically on the backend; frontend checks alone cannot prevent double booking.
- SmartMatch must be deterministic and explainable in the initial MVP. Show match reasons and do not invent availability, stock, or prices.
- Do not claim user, company, or asset verification without a real verification process.
- Do not publish environmental-impact claims without a documented calculation method and source data.

## 8. Security and environment

- Never commit \`.env\`, \`.env.local\`, credentials, access tokens, or private keys.
- Keep \`.env.example\` limited to variable names and safe placeholders.
- All \`VITE_*\` variables are exposed to the browser. Never place a Supabase service-role key or any privileged secret in them.
- Treat client input and external payloads as untrusted.
- When Supabase is implemented, enforce organization-level authorization with PostgreSQL Row Level Security (RLS) on every organization-scoped table.
- Do not treat hidden UI, route guards, or client-side role checks as authorization boundaries.
- Keep asset files private by default and use appropriate Storage access policies.

## 9. Dependencies and tooling

- Keep dependencies lean and avoid overlapping component, icon, or styling libraries.
- Runtime dependencies should be required by the shipped application. Development-only CLIs and tooling should be in \`devDependencies\`.
- Do not add a second package manager or lockfile without an explicit project decision.
- Respect Tailwind CSS v4; do not introduce a legacy \`tailwind.config.js\` unless a documented need requires it.
- Preserve the Vite and TypeScript alias configuration consistently.

## 10. Required workflow for implementation tasks

1. **Inspect first:** read the relevant feature files, route configuration, design tokens, package scripts, and applicable docs.
2. **Plan narrowly:** implement one coherent feature slice at a time; do not refactor unrelated modules.
3. **Implement real behavior:** do not replace a functional requirement with a static mock or decorative control.
4. **Validate:** add or update tests for business logic and important interactions.
5. **Run checks:** execute \`npm run lint\` and \`npm run build\`.
6. **Browser verify:** inspect the affected route, responsive layout, keyboard interactions, and browser console.
7. **Document:** update product and architecture docs when behavior or system boundaries change.
8. **Report:** summarize files changed, behavior implemented, validation results, known limitations, and any follow-up work.

## 11. Git safety

- Do not amend, rebase, force-push, delete branches, or rewrite published history unless the user explicitly authorizes the exact operation.
- Do not commit generated output, \`node_modules/\`, local environment files, or secrets.
- Review the diff and staged files before committing.
- Preserve the repository's single-\`main\`-branch submission constraint unless the user explicitly changes it.
- Do not create commits or push changes unless the user explicitly asks for that action.
