# Shared marketplace architecture

## Browser boundaries

The Next.js layouts mount the MSW catalogue before rendering routes. src/app/(store)/layout.tsx replaces the shopping navigation with the Merchant Center shell on /seller. The static seed supports server metadata. A URL ending in a merchant product identifier is resolved inside the browser because the server cannot read local drafts. The client catalogue omits unpublished records.

src/types/market.ts adds optional business data and per-store shipments to the existing Market and Order types. src/types/merchant.ts defines shops, moderation records, privileges and a discriminated union of allowed commands. src/mocks/market.ts continues to persist one database under kasuwa-market-v2. Existing databases acquire merchant data lazily. src/mocks/business.ts merges the original 1,200 records with approved products, archive flags, promotion schedules and inventory. The demo owner manages Oriki Official Store and Adireya Plus Market. Staff initially have orders and products access at Oriki only.

Zustand owns the active user and carts. src/api/merchant.ts scopes reads and commands to the active user and shop. Orders expose only that shop's lines, the buyer's first name, city and delivery method. The application never needs to send the whole database to a merchant page. Storefront data is projected separately so business settings, staff and drafts are omitted. Browser storage remains accessible in developer tools. These checks simulate permissions and cannot replace a server.

## Orders and inventory

Checkout checks current prices and stock before committing. A merchant writes the available quantity. The database stores that quantity plus the sold counter, so subtracting sold units on the next query gives the requested availability. Unshipped purchases count as reserved and have already reduced available units. Cancellation or completed return reverses the sales delta once. A return against the historical sample can make the signed sales delta negative because the starting inventory already excludes that purchase.

src/lib/shipments.ts tracks each seller's events separately. A command must match the current state. The customer sees each shipment and the slowest non-cancelled stage. New orders with a managed merchant use manual progression for those stores. Unmanaged sellers and legacy unsplit orders retain elapsed-time simulation. An approved return advances through pickup and inspection before refund. Rejection can become a dispute. Disputes remain open for future review.

## Finance and promotions

The storefront sample rate of 5% applies to merchandise after seller-funded discounts and refunds, rounded per seller order to whole naira. Delivery is excluded and platform voucher costs are assumed to be platform funded. A merchant voucher applies only to matched lines and shares its discount proportionally. One voucher can accompany a scheduled product campaign. Campaign usage counts orders, with Lagos calendar dates. Prices refresh on catalogue queries. Final checkout revalidates even if an open tab still shows an older quote.

Earnings stay pending until the configured return window closes and outstanding cases resolve. The default is seven days. New orders snapshot commission rates. Paid and pending payouts reduce available earnings. Rejection releases reserved funds. The seeded delivered order is two days old, so a fresh account can have zero available funds. No funds move. Wallet credits use local records. The demo does not reconcile external payments, split-payment reversals or bank statements.

## Persistence and cache

TanStack Query separates merchant snapshots by owner and seller. Successful commands update the current snapshot and invalidate dependent catalogue and customer queries. Storage events refresh other tabs or reload them when the browser identity changes. Switching roles shares the login across tabs on one origin. Use sequential logins for a buyer-to-merchant walkthrough. Store selection and editor recovery are tab-local. Images are scaled WebP data URLs in browser storage. Large image sets may reach quota. There is no cross-device sync, distributed transaction service or durable file storage.

The moderation entry point moderate(user, storeSlug, productId, rejectionReason?) accepts the current catalogue or admin identity only. Rejection records a reason. Approval revalidates attributes and SKUs before merging the revision. The admin route uses src/api/admin.ts to project records for each role. Every action reconstructs available commands from the current database and session. The merchant cannot approve their own store. See PHASE-4-REPORT.md for workflows and limitations.
