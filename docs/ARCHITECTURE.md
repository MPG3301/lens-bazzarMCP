# Lens Bazzar — Architecture & Phase Implementation Status

## Phase 1 (Implemented & Active)
- **Responsive Design System**: Midnight Navy (`#10283F`), Medical Teal (`#087F8C`), Soft Aqua (`#E5F4F6`), Cloud White (`#F7F9FC`), `Plus Jakarta Sans` + `Inter` + `JetBrains Mono`.
- **Public Storefront & Pages**: Homepage, Catalogue with optical parameter filters, Parent-Product & Manufacturer-Supported Child-SKU Product Detail Pages, Brand Directory & Brand Pages, Category Pages, Search Results, About, Contact, Business Partner Registration, Exclusive Optom Network landing + EOI form, Invitation Redemption, Login, and Legal/Policy pages.
- **Server-Side API & Role Isolation (`server.ts`)**:
  - Express API mounted with Vite middleware on port 3000.
  - Signed `HttpOnly` session cookies (`lb_session`).
  - Server-side price sanitization (`sanitizeProductForRole`): `wholesalePrice`, `optometristPrice`, and `purchaseCost` are never sent to unauthorized clients.
  - B2B Purchase Request creation (`Draft -> Submitted`) enforces verified partner/optometrist authorization and stock/expiry checks.

## Mocked / Sandbox Functionality in AI Studio Preview
- In the AI Studio container runtime, persistence uses an in-memory store seeded with clearly labelled fictional demo data (`packages/shared/demoData.ts`) instead of a live PostgreSQL + Redis + S3 cluster.
- `prisma/schema.prisma` defines the target production PostgreSQL relational schema for Phases 2–5.
- To remove demo data before production deployment, replace `packages/shared/demoData.ts` imports in `server.ts` with Prisma repositories and remove demo login presets from `server.ts` and `src/pages/LoginPage.tsx`.

## Planned Phases (2–5)
- **Phase 2**: Live PostgreSQL/Prisma persistence, NestJS modular API, Admin catalogue CRUD, CSV/Excel bulk import with validation error reports, and registration approval queue.
- **Phase 3**: Full B2B order state machine (`Under Review -> Approved -> Invoiced -> Packed -> Dispatched -> Delivered`), FEFO batch reservation, and immutable GST invoices + credit notes.
- **Phase 4**: Optometrist CRM, encrypted prescription records with strict organization-level isolation, and optometrist-to-customer billing.
- **Phase 5**: Transaction-ledger Rewards Engine, Recharts analytics, service worker offline fallback, and production Docker/Nginx deployment.
