# Merchant Center handover

## Scope

The local baseline commit b1bcbd8 preserves the earlier storefront and customer work. All Phase Three work is in the working tree. No remote push or deployment was performed. The original PRD, PHASE-1.md, learning guide and earlier completion notes informed the work. Dedicated architecture, testing and checklist files have been added because there were no standalone versions in the project.

## Routes

The two Next.js entry points are /seller and /seller/[...path]. The following paths use the same workspace shell. Some paths intentionally share a screen.

| Route under /seller | Behaviour |
| --- | --- |
| /, /dashboard | Owner metrics or staff shortcuts by permission |
| /onboarding | Five steps, resume, fictional verification and pending store review |
| /products | Search, filter, edit, duplicate, bulk submit, archive, restore and discard drafts |
| /products/new, /products/:id/edit, /products/:id/duplicate | Product form, image previews, option rows, local recovery and moderation |
| /products/bulk-upload | CSV preview and import to draft |
| /inventory | SKU availability, reserved counts, low stock, bulk adjustment and history |
| /orders, /orders/:reference | Filtered order list and scoped order, fulfilment, cancellation, timeline and packing slip |
| /returns | Review, request information, accept or reject, pickup, inspection, refund and dispute |
| /payouts, /transactions | Combined balances, settlement ledger, simulated payout, CSV |
| /analytics, /performance | Shared sales metrics, category and product performance, date comparisons |
| /campaigns, /vouchers | Scheduled product promotions and store vouchers |
| /staff | Invite, change role and grants, activate or disable, review activity |
| /settings, /shipping, /store-design | Shared profile and branding form, descriptive shipping preferences and account settings |
| /messages, /reviews | Buyer conversation replies and feedback |
| /help | Seller instructions and support link |

## File inventory

New source files

- src/app/(seller)/seller/[...path]/page.tsx
- src/features/merchant/Center.tsx, Tools.tsx, Business.tsx, Products.tsx, Orders.tsx and Reports.tsx
- src/api/merchant.ts, src/mocks/business.ts, src/lib/shipments.ts, src/types/merchant.ts and src/styles/merchant.css
- tests/merchant.spec.ts

Updated source and configuration

- next.config.ts and tsconfig.json separate build outputs and include production route types. package.json and package-lock.json add Recharts 3.11.3 as the direct dependency.
- src/app/(seller)/seller/page.tsx, src/app/(store)/layout.tsx and src/app/(store)/[...path]/page.tsx connect the new routes, layout, storage refresh and locally approved products.
- src/api/market.ts, src/mocks/browser.ts, src/mocks/market.ts, src/lib/pricing.ts, src/types/catalogue.ts and src/types/market.ts connect shared inventory, orders, returns, reviews, discount eligibility and seller data.
- src/components/commerce/CartSummary.tsx and src/features/Checkout.tsx apply merchant voucher eligibility.
- src/features/Detail.tsx, Orders.tsx, Screen.tsx and account/Purchases.tsx display variant photos, public reviews, shipment status, branding and return responses.
- README.md and docs/LEARNING-GUIDE.md are updated. docs/ARCHITECTURE.md, docs/IMPLEMENTATION-CHECKLIST.md, docs/TESTING.md and this report are new.

## Cross-dashboard contract

The existing browser database owns customer records and merchant changes. The seller query exposes scoped projections. Owner and staff permissions are checked on reads and writes. A product submission creates a pending revision. The authorized catalogue test fixture publishes a revision through the mock API. No moderation screen has been added. Prices and stock are revalidated when an order is committed. Shipment changes update the order, timeline and customer notifications. Return decisions write back to the original request. The financial ledger derives sales from order lines.

See ARCHITECTURE.md for financial rules and technical trade-offs. See TESTING.md for reproducible steps. See IMPLEMENTATION-CHECKLIST.md for remaining PRD items. The interface uses local addresses and browser storage. Do not use real customer, identity or bank information.

## Verification notes

All 13 baseline tests passed before the seller changes. A production regression run passed all 20 tests after integration. The development smoke test then found that navigating from the dashboard lost the search term. The search now reads the Next.js route query. A new assertion on the merchant permissions test checks that K10001-0 yields exactly one row. After that fix, standalone TypeScript and ESLint checks, the production build and all seven merchant tests passed. The seven-test rerun took 50.8 seconds. The other 13 tests were last run in the full suite before this seller-only search fix.

In an isolated development browser, / and /login returned HTTP 200 on port 3002. The owner accessed /seller and switched to Adireya Plus Market. Three Recharts surfaces rendered with the seeded order. At 390 pixels the dashboard document width stayed at 390. Desktop and mobile screenshots were inspected and the merchant wordmark was corrected. Additional checks covered scheduling a percentage voucher, importing one valid CSV row alongside one invalid row, and adding a local product photo.

- Workflow A passed from Ada's checkout through merchant confirmation, packing, shipment, delivery and the customer timeline.
- Workflow B passed for two variants, draft edit, pending visibility, denied owner approval, authorized catalogue approval and a browser visit to the new product URL.
- Workflow C passed through a merchant stock adjustment and storefront availability. The shared checkout validator independently rejected the out-of-stock SKU in a fixture. A simultaneous real two-browser checkout race was not exercised.
- Workflow D passed from a customer request through merchant decisions and refund back to the customer return list. A separate fixture verified that a repeat refund fails and the platform voucher cannot become wallet credit.

Testing was performed in headless Microsoft Edge, including emulated viewports. Physical devices, every combination of role and route, all CSV dialects, real printing, time-zone boundaries and exhaustive accessibility testing remain unverified. The dashboard can be empty for Oriki on a fresh browser. Choose Adireya to see historical data or place a new customer order.
