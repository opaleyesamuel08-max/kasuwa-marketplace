# Implementation checklist

## Existing foundation

- [x] Storefront, shared catalogue, variant pricing, category navigation and wishlist
- [x] Customer checkout, simulated payments, orders, tracking and account screens
- [x] Local Phase Two Git checkpoint b1bcbd8 and regression suite before seller implementation
- [x] Separate Next.js development and production output directories

## Merchant Center

- [x] Responsive shell, store picker, theme, notifications and scoped routes
- [x] Five-step onboarding with locally saved progress, demo bank records and verification state
- [x] Seller metrics, Recharts sales, category breakdown, previous period comparison and order volume
- [x] Product drafts, CSV draft import, duplication, editing, bulk actions, archive and moderation command
- [x] Multiple photos, option rows, matrix generation, SKU inventory edits and history
- [x] Shipment tracking, order detail, prints, transitions and restricted seller data
- [x] Return decisions, history, dispute state, mock refund and inventory reversal
- [x] Payout calculations, transaction ledger, CSV exports, campaigns and vouchers
- [x] Staff grants, activity history, business profile, branding, settings and customer messaging
- [x] Shared mock contracts and local integration tests

## Merchant and administration workflows

- [x] Formatted descriptions, SEO snippets, square image crop, drag sorting, video links, private costs and third-level groups
- [x] Bulk price drafts, SKU stock import, replenishment thresholds, column chooser and selectable Code 39 labels
- [x] Regional shipping supplements, vacation dates, storefront section order and settlement account verification
- [x] Traffic, conversion, customer cohorts, warnings and performance breakdown
- [x] Marketplace campaigns, buyer questions, reply suggestions and rating filters
- [x] Weekly simulated payout requests, holds, batches, split refunds and store closure
- [x] Role-scoped administration, moderation, KYC review, returns, logistics, content, reports, settings and audit
- [ ] Manual physical-device, barcode scanner and screen reader checks
- [x] Two-tab last-unit checkout and simulated storage quota failure during inventory edits
- [ ] Extended stress testing of unrelated simultaneous writes and real browser storage limits

See [Phase Four report](PHASE-4-REPORT.md) for scope and financial assumptions. External identity verification, banking, messages and production authorization remain outside this browser demo.
