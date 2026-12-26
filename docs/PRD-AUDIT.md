# Kasuwa frontend PRD audit

26 December 2026 · [PRD v1.0](../Kasuwa%20Marketplace%20Frontend%20PRD.pdf) · **Hold full sign-off**

All 33 PDF pages reviewed against the working tree. This is a document and source review with targeted runtime checks. It does not certify every control or every screen. The original PDF governs this comparison. Later visual choices are identified separately. No remote publication was performed.

## Evidence from this run

- Production build succeeded with 16 static pages generated. Next reported 180 kB first-load JS on the homepage. This does not measure total transferred JS after hydration.
- Playwright on Edge against the local production build reported 34 individual passes across the seven spec files in tests. These cover the implementation's own paths. The admin smoke test uses 17 internal module names.
- Separately signed in as admin@demo.ng in a fresh Edge context and navigated directly to each fixed admin path from page 11. Read the first h1 after navigation. This tests routing, not every control. Dynamic ID routes were reviewed in code only.
- With the homepage loaded on the production preview, switched the browser context offline and reloaded. Edge returned ERR_INTERNET_DISCONNECTED. There was no fallback page.
- axe-core 4.14.1 on the development server, WCAG A/AA tags through 2.2, heights 900 px. At each of 360, 768 and 1280 px, the homepage reported 52 contrast nodes and 94 visible-label/accessibility-name mismatches at serious or critical severity. Examples include flash discount badges and the Wishlist button. Login had zero serious or critical findings at 360 and two label mismatches each at 768 and 1280. Counts are affected nodes per run, not unique defects. Retest after fixes on production and include manual keyboard and screen reader review.

## Admin route results

All paths below are relative to /admin/. A denial means the rendered 403 screen, not an assertion about the HTTP status.

| Result | Paths |
| --- | --- |
| Expected module heading (11) | customers, products, orders, returns, promotions, notifications, reviews, logistics, reports, staff, settings |
| Access denied for super admin (17) | dashboard, sellers, sellers/applications, products/moderation, categories, brands, attributes, disputes, payouts, transactions, commissions, flash-sales, vouchers, cms/banners, cms/homepage, cms/pages, audit-log |
| Unmapped detail patterns (5) | customers/:id, sellers/:id, products/:id, orders/:id, disputes/:id |

In src/features/Admin.tsx the full path suffix becomes the area. The exact-key permission map in src/api/admin.ts rejects unknown keys even for super admin. Several equivalents are grouped under overview, merchants, catalogue, finance, content and audit. Map the required URLs to the appropriate module, selected view and record before checking module permissions. Keep unauthorized access denied. Add regression tests for every path, including restricted roles and valid record IDs.

## Page-by-page findings

| PDF page | Evidence and remaining work |
| --- | --- |
| 1–2 | Cover and index establish v1.0 and the 14 sections. No acceptance checks here. |
| 3 | All four app trees exist. Commerce and merchant tests cover the purchase and fulfilment loop. Installability and Lighthouse scores of at least 90 performance and 95 accessibility remain unverified. |
| 4 | Admin path failures disprove full screen coverage. No complete state matrix, measured 4G LCP below 2.5 seconds or six-tap guest checkout evidence. |
| 5 | The later navy/yellow storefront differs from the green/orange tokens. Record the redesign as an amendment before closing visual compliance. |
| 6 | Local Inter and Plus Jakarta Sans in src/app/layout.tsx. refresh.css uses custom sizes, radii and colors. Motion and dark-theme coverage need review. |
| 7 | Current wordmark and hero proportions differ. Hero.tsx uses shared campaign assets across breakpoints. |
| 8 | Mock logins, permission grants and staff restrictions exist. Check every role against each corrected route and write operation. |
| 9 | Denied and account switching exist. Valid super-admin links also show denial as reproduced above. |
| 10 | Storefront routing in Screen.tsx, auth pages and product middleware present. Preview tests cover metadata endpoints and catalogue access. Individual static and failure routes still need acceptance coverage. |
| 11 | Account Dashboard.tsx and merchant Center.tsx dispatch the listed page families. See admin route results. Catch-all routes alone cannot establish screen completion. |
| 12 | SearchBar.tsx has a 250 ms debounce. Hero.tsx uses 8 seconds instead of 5. The new promo tiles and ten category shortcuts replace the specified desktop arrangement and eight shortcuts. |
| 13 | Catalogue, variant and image tests pass. Verify all filters, history scroll restoration, mobile pagination, gesture zoom and each CMS placement individually. |
| 14 | Detail.tsx, Screen.tsx and cart components cover product sections, comparison and cart actions. Seller pages, review sorting and slot reminders need deeper acceptance checks. |
| 15 | Guest retry, OTP, registration and recovery tests pass. Checkout.tsx offers preset card endings including 0000. The requested card-entry form, Luhn validation and brand detection are missing from that flow. Use fictional inputs only. |
| 16 | Purchase, return and isolation tests pass. Dashboard.tsx supports wishlist sharing. Its saved-ID list does not display the requested price difference since saving. |
| 17 | Personal.tsx and Community.tsx group money, settings and communication screens. Payment methods use preset cards. Full ticket, notification, loyalty and review lifecycle coverage remains unverified. |
| 18 | Merchant tests cover resumable onboarding, draft editing and moderation. Check every KPI, chart, field and timed autosave requirement. |
| 19 | SKU and stock changes, shipments, returns and payouts have tests. Bulk labels, physical print output, shipping templates and ledger statements still require end-to-end review. |
| 20 | Campaign, staff and settlement tests pass. Center.tsx shares views for several sections. Seller help provides brief guidance and a support link. Academy articles and video placeholders are incomplete. |
| 21 | Admin.tsx provides search, records and commands. Dedicated detail, KYC, moderation and category paths are missing. Verify all charts, moderation shortcuts and typed reasons per action. |
| 22 | Payout hold/release, partial disputes, refunds, FAQ publishing and configuration tests pass. Multiple required finance, CMS and marketing paths fail. Validate scheduling, audience segmentation and reports separately. |
| 23 | Reusable layout and commerce components exist. No Storybook catalogue or exhaustive variant/state documentation found. |
| 24 | db.ts seeds Faker with 2026, 120 brands, 60 sellers and 1,200 products. Five generated reviews per product. market.ts initializes demo users, one order and zero returns versus 500 customers, 3,000 orders and 150 returns. Verify other quotas and distributions. |
| 25 | browser.ts exposes three MSW reads for catalogue, reviews and suggestions. Other operations use local functions and storage. Full mock HTTP surface and API-only separation are incomplete. |
| 26 | Footer labels demo data. Local pricing and relative dates exist. Content and image provenance were not exhaustively verified. |
| 27 | Next, React, TypeScript, Tailwind, Query, Zustand, MSW, Recharts, Embla and Playwright present. package.json omits prescribed tools including Storybook, Vitest, React Hook Form, Zod and TanStack Table. Document accepted substitutes or implement them. |
| 28 | Store group has loading and error boundaries. Equivalent files are absent for other app groups. Admin.tsx and providers.tsx import mock storage directly. |
| 29 | Responsive and metadata tests pass for selected flows. See accessibility failures. Check all breakpoints, 44 px targets, keyboard operation, structured data and measured performance. |
| 30 | Manifest present. Offline reload failed. UI strings remain inline. No matching instrumentation found for view_item, add_to_cart and begin_checkout in src. |
| 31 | Tests cover variant/SKU binding, cart persistence, checkout, fulfilment and onboarding. Still measure typeahead under 300 ms and verify URL/scroll restoration, every payment path and cross-role order identity. |
| 32 | Moderation, settlement and permissions have targeted tests. Per-screen coverage, no serious axe issues, typed API isolation and real-phone review are unmet or unverified. |
| 33 | Real payments, production authentication, external messaging, courier APIs and native apps are explicitly excluded. Keep the browser demo labeled and use fictional data only. |

## Release decision

1. Restore canonical admin navigation and detail views with permission regression tests. Resolve the accessibility findings and add a verified offline fallback.
2. Complete the checkout, account, data and mock API gaps. Agree on the visual and tooling amendments. Verify the remaining feature details against their page references.
3. Produce a screen-by-screen state and role matrix, Lighthouse and 4G measurements, physical phone evidence and per-screen test or story coverage. Repeat the build and regression suite before sign-off.

A preview can be labeled as an incomplete frontend demo. Do not describe it as meeting all v1 acceptance criteria.

Run note — All 34 individual test results were logged as passing. The runner stalled during server teardown and was interrupted, so a clean suite exit was not recorded.
