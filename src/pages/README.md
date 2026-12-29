# Pages

Every screen of the app is here. One folder per route group.

## URL → file

| URL                       | Page file                          |
| ------------------------- | ---------------------------------- |
| `/`                       | `landing/LandingPage.tsx`          |
| `/docs`, `/docs/:topic`   | `docs/DocumentationPage.tsx`       |
| `/mcp`                     | `mcp/McpPage.tsx`                  |
| `/simulator`              | `src/App.tsx` (workspace, in App)  |
| `/simulator/:sceneId`     | `src/App.tsx` (workspace, in App)  |
| `/dashboard`              | `dashboard/DashboardPage.tsx`      |
| `/admin`                  | `admin/AdminPage.tsx`              |
| `/about`                  | `about/AboutPage.tsx`              |
| `/contact`                | `contact/ContactPage.tsx`          |
| `/privacy`                | `legal/PrivacyPage.tsx`            |
| `/terms`                  | `legal/TermsPage.tsx`              |

The route table is `routes.ts`. `matchRoute` turns a URL into a page.
`getCanonicalRedirect` sends old links to the right URL.
`index.ts` exports all pages, so `src/App.tsx` imports them from `./pages`.

## Files next to a page

Data that only one page uses lives in the same folder.
For example `docs/tutorialData.ts` holds the docs content.

Parts that more than one page uses stay in `src/components/`
(for example `SiteHeader`, `SiteFooter`, modals, panels).

## Add a page

1. Make a folder and a file, for example `pricing/PricingPage.tsx`.
2. Add the name to `AppView` in `routes.ts` and return it from `matchRoute`.
3. Export the page from `index.ts`.
4. Render it in `src/App.tsx` next to the other `if (currentView === ...)` blocks.
5. Add the title and description in `src/lib/seo.ts`.
