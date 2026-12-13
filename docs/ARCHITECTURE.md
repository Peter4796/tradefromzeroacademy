# Architecture

## Shape
Modular monolith: one Next.js application, with clear boundaries inside `src/`.

```
src/
  app/            Routes (App Router). Pages are thin: they compose components and content.
  components/
    ui/           Primitives: Button, Badge, Card.
    layout/       Container, Section, SectionHeading.
    site/         Header, footer, page hero, breadcrumbs, status page, JSON-LD.
    journal/      Journal preview components (demonstration data only in P1).
  content/        Typed content registries: categories, course modules, tools, FAQ.
  lib/
    finance/      Pure financial calculation engine (decimal.js). No framework imports.
    journal/      Demonstration sample data and derived analytics.
    site-config.ts, seo.ts, format.ts, utils.ts
e2e/              Playwright end-to-end tests.
```

## Rendering
Public pages are statically generated. `generateStaticParams` builds category and tool pages. There are no dynamic APIs yet, so the site has no server runtime requirements beyond static hosting.

Client components are used only where interaction is needed: the balance chart and the quick-log demonstration.

## Security headers
Set in `next.config.ts`: `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, a restrictive `Referrer-Policy` and `Permissions-Policy`. `poweredByHeader` is disabled.

## Planned (not yet built)
Authentication (Auth.js), Neon PostgreSQL with Drizzle, server-side ownership checks, private object storage, payment abstraction with signed and idempotent webhooks, Resend email. See `docs/IMPLEMENTATION_ROADMAP.md`.
