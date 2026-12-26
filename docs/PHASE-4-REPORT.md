# Admin Console implementation and verification

## Scope and baseline

The local branch checkpoint-phase-three preserves the pre-change index and working tree. The implementation checklist tracks the remaining manual verification. The Phase Four attachment stops partway through workflow B. This handover uses sections 3, 7 and 8 of the PDF for those areas.

The approved Phase One brand revision supersedes the PDF's green and orange palette. The console keeps navy #071D49, royal blue #1646B8, electric yellow #FFD600, cool grey #F4F6FA, white and charcoal #111827. It shares the app fonts.

## Walkthrough

Use /login and the demo password demo123. Go to /admin. Ctrl or Cmd + K searches permitted directories. Expand a record to inspect it. Submit an action and type a reason. Cancelling the prompt leaves the record unchanged. Open /admin/audit as the super administrator to review successful and failed admin commands.

| Identity | Access |
| --- | --- |
| admin@demo.ng | All modules, including logistics, settings, staff and audit |
| support@demo.ng | Edit customers, orders and returns. View merchants, products, reports and overview |
| catalog@demo.ng | Edit merchants, products, catalogue, promotions, reviews and content. View orders, reports and overview |
| finance@demo.ng | Manage finance and reports. View customers, merchants, orders, returns, promotions and overview |

Logistics, audience notifications and audit are super-only because the role matrix has no separate grants for them. Invitations create local accounts with the demo password. No email is sent. The super administrator can restrict named modules within the PRD role matrix. Use comma-separated module names under Staff. The browser session is shared across tabs. These controls simulate authentication and authorization. Anyone with control of local storage can alter the database. Production needs server-enforced sessions, permission checks, transactions and independent audit storage.

- Submit a product from /seller/products/new as store@demo.ng. Review Pending in /admin/products as catalog@demo.ng. Check images, variants, category and brand. Approve or request corrections. The merchant can revise and resubmit. The existing approved version of an edited listing stays live until approval. Unpublish to remove a listing immediately.
- Complete checkout as ada@demo.ng. Compare the order number and seller-specific tracking events in /seller/orders, /admin/orders and /account/orders. Admin actions check the current state before advancing a shipment.
- Open a return on a delivered order. The buyer can respond to information requests or dispute a rejection. Support can resolve a disputed line in /admin/returns. Decisions update the original request, merchant activity and customer notifications.
- Use /admin/catalogue to add departments, append subcategories, move or hide categories and set attribute and variant labels. Slugs stay stable. Existing products and orders are retained. Category images use local image numbers. Browser-created categories resolve in the storefront client.
- In /admin/content choose a content type and supply a local destination, product ID, merchant or category slug, or page text. In /admin/promotions use an uppercase voucher code or a flash sale title with a live product ID. Publish or save as draft. Dates use Lagos calendar days, inclusive. The storefront evaluates schedules when it loads the catalogue.
- Delivery configuration in /admin/logistics adds pickup locations and state surcharges to the default checkout options. Use exact state names. The free delivery threshold applies in Lagos outside Express. The admin notification toggle controls customer notices from the console.

## Financial conventions

All values are simulated whole naira. GMV excludes cancelled fulfilments and includes sales later refunded. Merchant-funded promotions reduce seller gross. Platform-funded built-in coupons reduce customer payment. The current product-coupon mechanism treats new percentage vouchers as seller-funded. Delivery charges are excluded from commissions. The configurable demo VAT is inclusive and shown in checkout. No gateway fee is charged.

New orders capture commission rates at checkout. Existing orders default to 5%. Revenue is rounded commission per fulfilment after line refunds. Earnings remain pending through the configured return window (default seven days) and unresolved returns. Payout requests reserve available funds until paid or rejected. Legacy payouts count as paid. No bank, courier or payment service is contacted. Refunds to wallet credit the paid merchandise share. Original-method refunds credit only the wallet portion locally. Remaining external reversals are simulated.

Report dates filter sales and order cohorts. Active account counts and queue sizes are current snapshots. Growth includes only new registrations with known timestamps. The previous period uses the same number of calendar days immediately before the selected dates.

## Additional workflows

- KYC reviewers can inspect fictional uploaded documents, request changes, record warnings and review a second submission. Owners can add clarification and replace their sample document. Never use actual personal records.
- In the product editor, select text for bold or italic, insert headings or bullets, preview the description, upload up to eight images, choose a square crop and drag photos into order. The optional video field takes an HTTPS URL. SEO descriptions update in the browser. Private costs stay on the owner's store record. The SKU stock importer expects a two-column SKU,stock file. Price changes create drafts for moderation.
- In Catalogue, set the department's display order, commission and variant labels. Add a product group under an existing subcategory. Brand rows support a logo, description and official store slug. In Products, expand a pending record and focus its summary. A approves, R rejects and N opens the next record. Approval and rejection still require a typed reason.
- In Settings, a merchant can choose a low-stock threshold, reorder shop sections, pause sales through a date and specify regional supplements such as Lagos=300, Kano=600. Supplements apply per seller and exclude pickup and qualifying free deliveries. The verification OTP for a fictional bank change is 123456. Closing a store requires the exact store name, cleared fulfilments and no outstanding funds.
- In Promotions, publish a Campaign with a percentage and an optional category slug. The owner selects a listing in /seller/campaigns. Review that application in /admin/promotions. Flash sales take a live product ID. Optional caps count units by listing and campaign title. Schedule dates include both endpoints. In Content, reorder sections or hide them by name. Supply a local link for a banner, or use Page with title About, Privacy or Terms. Use FAQ for help entries.
- In /admin/orders, choose a courier or advance one shipment. For a delivered line with no return, a blank refund amount returns the entire line to stock. A smaller positive amount lets the buyer keep it. The same distinction applies to disputes. Original-method reversals credit the wallet-funded share first and simulate the remainder. A resolved line cannot be refunded again.
- Weekly payout requests are opt-in. While the browser is active, the app checks on startup and hourly for eligible balances, at least seven days apart per store. Finance can hold, release, reject or approve a request, or approve all pending requests together. Holds continue to reserve funds. The browser never sends money.
- Product questions support buyer submissions and seller answers. The seller dashboard counts product views and cart additions recorded in this browser and shows customer cohorts. There is no historical reconstruction. Review hiding applies to customer-submitted reviews. Seeded editorial samples stay fixed.

## Scope limits

The application is a frontend demonstration. Notifications go to local records only. Jobs do not run while the browser is closed. Uploads use browser storage and can reach quota. Separate tabs can race on shared writes. Static metadata cannot index unpublished browser-only records. Formatting supports headings, bullets, bold and italic. The crop tool centers a square. Physical devices, hardware barcode readers and screen readers require separate validation.

## Verification on 26 December 2026

The production build used local fonts. TypeScript passed and all 33 Playwright tests passed in Edge against the production preview. The run used two workers and reused the local preview on port 3197. The storefront and administrator login were also checked on localhost port 3000. The [testing guide](TESTING.md) describes coverage and remaining manual checks.
