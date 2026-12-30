# Screens

Every page component of the app is here. One folder per route group.

## URL -> App Router page -> component

| URL                       | Next.js page                       | Component                          |
| ------------------------- | ---------------------------------- | ---------------------------------- |
| `/`                       | `src/app/page.tsx`                 | `landing/LandingPage.tsx`          |
| `/docs`, `/docs/:topic`   | `src/app/docs/...`                 | `docs/DocumentationPage.tsx`       |
| `/mcp`                    | `src/app/mcp/page.tsx`             | `mcp/McpPage.tsx`                  |
| `/simulator`              | `src/app/simulator/page.tsx`       | `src/SimulatorApp.tsx`             |
| `/simulator/:sceneId`     | `src/app/simulator/[sceneId]/...`  | `src/SimulatorApp.tsx`             |
| `/dashboard`              | `src/app/dashboard/page.tsx`       | `dashboard/DashboardPage.tsx`      |
| `/admin`                  | `src/app/admin/page.tsx`           | `admin/AdminPage.tsx`              |
| `/about`                  | `src/app/about/page.tsx`           | `about/AboutPage.tsx`              |
| `/faq`                    | `src/app/faq/page.tsx`             | `faq/FaqPage.tsx`                  |
| `/contact`                | `src/app/contact/page.tsx`         | `contact/ContactPage.tsx`          |
| `/privacy`                | `src/app/privacy/page.tsx`         | `legal/PrivacyPage.tsx`            |
| `/terms`                  | `src/app/terms/page.tsx`           | `legal/TermsPage.tsx`              |

`PublicPageClients.tsx` wraps the page components with the auth modal and navigation callbacks.
`routes.ts` keeps the URL table and `getCanonicalRedirect`; `src/proxy.ts` uses it for old links.

## Files next to a page

Data that only one page uses lives in the same folder.
For example `docs/tutorialData.ts` holds the docs content.

Parts that more than one page uses stay in `src/components/`
(for example `SiteHeader`, `SiteFooter`, modals, panels).

## Add a page

1. Make a folder and a file here, for example `pricing/PricingPage.tsx`.
2. Add the name to `AppView` in `routes.ts` and return it from `matchRoute`.
3. Export the page from `index.ts`.
4. Add a wrapper in `src/components/PublicPageClients.tsx`.
5. Add `src/app/pricing/page.tsx` with `pageMetadata('/pricing')` and `<JsonLd path="/pricing" />`.
6. Add the page entry in `src/data/seoPages.ts`.
