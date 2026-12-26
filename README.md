# Kasuwa Marketplace

A development preview of a Nigerian marketplace built with Next.js 15, React 19, TypeScript, Tailwind CSS v4, Zustand, TanStack Query, Mock Service Worker (MSW) and Recharts.

**Demo only. Authentication, permissions, OTP verification, payments, refunds, payouts, identity checks and backend services are simulated in the browser.** Use fictional names, addresses and disposable passwords. Never enter real financial or identity information. Anyone with access to the browser can inspect or change the mock records.

## Features and status

- **Storefront** — 1,200 seeded products across 12 departments, SKU-level variants, product galleries, search, filters, sorting, comparisons and wishlists.
- **Customer account** — persistent carts, discount codes, guest and signed-in checkout, order tracking, returns, reviews, wallet and account settings.
- **Merchant Center** — onboarding, multiple stores, product drafts, inventory, per-seller fulfilment, return decisions, sales charts, promotions and staff permissions.
- **Admin Console** ? role-based review, merchant verification, order and return interventions, simulated finance, content, reports and audit history. See the [Phase Four walkthrough and remaining work](docs/PHASE-4-REPORT.md).

The [Phase Four handover](docs/PHASE-4-REPORT.md) covers mock financial assumptions, reviewer permissions, weekly settlement requests, seller campaigns and browser limitations. The [testing guide](docs/TESTING.md) includes manual checks.

## Installation

Use Node.js 22 or 24 LTS with npm. Run these commands from the repository root.

```sh
npm ci
npm run dev
```

Open the URL printed by Next.js. Run only one development server per checkout. On a local machine development writes to .next and production writes to build. Use the same browser and origin throughout a demo. Different ports and deployment URLs have separate localStorage. Clearing site data removes the demo changes.

## Try the demo

Visit /login. All built-in accounts initially use **demo123**. The simulated OTP is **123456**.

| Role | Login | Starting route |
| --- | --- | --- |
| Customer | ada@demo.ng | /account |
| Merchant owner | store@demo.ng | /seller |
| Merchant staff | staff@demo.ng | /seller |
| Admin Console | admin@demo.ng, support@demo.ng, catalog@demo.ng, finance@demo.ng | /admin |

Try the card preset ending in 0000 for a declined payment and 4242 for success. To see a seeded delivered order, sign in as the merchant owner and select Adireya Plus Market. New merchants can try /seller/onboarding.

## Validate and run a production preview

```sh
npx tsc --noEmit
npm run lint
npm run build
npx playwright test
npm start
```

Inter and Plus Jakarta Sans load locally from src/app/fonts. Playwright expects Microsoft Edge and starts its own local production server on port 3197. Keep that port free. The browser needs service workers and site storage enabled.

## GitHub and Vercel

Use the repository root and the Next.js framework preset. Keep the default Next.js output setting. The build command is `npm run build`. Vercel builds use .next. Dynamic routes require the Next.js runtime. Keep public/mockServiceWorker.js and public/images in Git.

No external API keys or database are required. Use HTTPS for remote previews so the browser can register the mock worker. Leave NEXT_PUBLIC_API_URL unset to keep the built-in /mock endpoints. Setting it switches the catalogue to a different API.

NEXT_PUBLIC_SITE_URL is optional. If used, set it to the public HTTPS origin with no path. For per-deployment preview links, leave it unset in previews. Metadata, structured data, robots.txt and the sitemap otherwise use the Vercel deployment hostname, preferring the production hostname on production deployments, then the request host when platform variables are absent. Never place secrets in NEXT_PUBLIC_ variables.

The npm production audit currently flags the PostCSS version bundled by Next.js. Review the advisory and a supported framework update before a public production launch. The preview uses the existing framework version.

## Guides

- [Merchant Center report](docs/PHASE-3-REPORT.md)
- [Learning guide](docs/LEARNING-GUIDE.md)
- [Architecture and financial assumptions](docs/ARCHITECTURE.md)
- [Implementation checklist and limitations](docs/IMPLEMENTATION-CHECKLIST.md)
- [Manual and automated tests](docs/TESTING.md)
- [Original storefront notes](PHASE-1.md)

Merchant approvals are exercised by a test fixture. The Admin Console remains outside this phase.
