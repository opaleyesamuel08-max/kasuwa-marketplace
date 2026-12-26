# Learning Kasuwa from one purchase

Use sample names, phones and addresses. All data is simulated inside the browser. Nothing here provides real login security, payment processing or shipping. Do not enter a real password or banking information.

## Try it

1. Start with npm run dev on localhost. Sign in at /login with ada@demo.ng and demo123. Other PRD accounts use store, staff, admin, support, catalog and finance at demo.ng with the same initial password. Select a role to try a one-click login. The OTP for demo verification is 123456.
2. Visit /c/fashion/t-shirts. Open a crew-neck shirt, choose white and M, then add two. Choose another colour and add one more. Look at the two separate lines in /cart.
3. Use KASUWA10 on a spend of at least ₦5,000 for 10% off up to ₦10,000. WELCOME takes ₦2,000 off a spend of ₦10,000 or more. Try removing the voucher, adjusting the quantity and saving a line for later.
4. Go to /checkout. Step through address, delivery, payment and review. The preset ending in 0000 declines after two seconds. Retry with 4242. The payment control accepts only preset demos. No full card number, expiry, CVV or bank credentials are requested.
5. Open /account/orders to see the order. Cancel before shipment to restore stock. For guest tracking, use the order reference and original demo phone at /track. Try /account/returns/new/KSW-DEMO-01 while signed in as Ada for a return against a delivered sample order.

## Product families, options and stock

A template is a family of products. A record is an individual listing in that family. A variant is one exact configuration on the listing. A SKU (stock keeping unit) identifies a single variant, for example a particular shirt in white and M. The same shirt in black and M has another SKU. This is why cart lines are matched by SKU instead of name.

- src/mocks/templates.ts describes families and their photographs. src/mocks/models.ts and specifications.ts describe differences between listings. src/mocks/variants.ts generates combinations, unit prices and stock.
- src/lib/selection.ts finds a gallery, checks filters against a single available combination and keeps promotional rails from repeating the same families. The 256 base photos are reused by related models. The four gallery detail crops per photo are not independent angles.
- Detail reads the selected variant whenever an option changes. It renders the corresponding image, availability and price. Product cards offer a quick add for the displayed configuration and a link to change options.

## Components and responsibilities

### Cart and checkout

- CartSummary renders both the compact header preview and the full shopping cart. It groups items by merchant, checks quantities and can move an exact variant to saved items. Breakdown is the small reusable list of subtotal, discount, delivery and total.
- AddressFields renders labelled Nigerian address inputs. It receives the values and a setter from its parent. The parent therefore keeps the address even when the checkout step changes.
- Checkout controls the four steps, keeps in-progress choices in memory and prevents another click during payment. Countdown displays the simulated transfer window. The cart, addresses explicitly saved by a customer and successful orders persist. Refreshing in the middle of checkout restarts the form.
- OrderView reads a saved order instead of recalculating past purchases using today's prices. Timeline lists timestamped order events. Tracker accepts a reference and phone and shows only the matching timeline.

### Sign-in and permissions

- Auth handles registration, password sign-in, the OTP step and demo password reset. Verification in progress is held in memory. Restart the form if you reload before verification.
- Denied displays a 403 message with an account switch. Admin.tsx renders the console. Read PHASE-4-REPORT.md for the role matrix and walkthrough. Seller routes use Center.
- Dashboard checks that the active role is a customer before rendering account content. Its sidebar becomes a selector on phones. Content chooses a screen using the path. Overview shows totals and the latest delivery. Collection shows the wishlist or recent items.

### Customer tools

- History searches and filters purchases. Returns lets a customer request a refund for a delivered SKU during the seven-day window. Preview displays a local image. The file is not sent to a server. Reviews lets the customer create, edit and delete a rating for delivered items.
- Money handles the wallet, ledger, loyalty rewards, vouchers and preset masked payment methods. Settings manages contact preferences, addresses, security controls and profile details.
- Community maintains notifications, simulated seller conversations, shareable referral links and ticket threads. Replies are local canned text. Ticket attachments store only the filename.

## How data moves

1. src/types/market.ts describes addresses, profiles, lines, orders and returns. TypeScript checks their shapes while you develop.
2. Zustand in src/stores/shop.ts stores active shopping state in the browser. Switching accounts separates saved carts and shopping lists. A guest basket can merge into the signed-in basket.
3. src/lib/pricing.ts contains pure functions. The same inputs produce the same amounts on the cart, review and order screens. The order action checks the current SKU price and stock again.
4. src/api/market.ts exposes customer operations through useMarket. TanStack Query keeps a separate view for each owner. The mock database in src/mocks/market.ts keeps shared orders, profiles, inventory changes and return requests. The catalogue uses MSW. Customer commands operate directly on the local typed mock database.
5. The checkout action uses a request ID to recognise retries. An order stores each seller and purchased SKU. Inventory starts from the deterministic seed and subtracts the units sold. A valid cancellation records an event and reverses those units once. The storefront query refreshes after a purchase or cancellation.
6. This is a single-browser demonstration. Local storage is inspectable and editable, including mock personal details and session state. A real application needs server-side authorisation, transactions and a payment provider. Do not use this demo to handle real customer data.

## Visual system and checks

The approved revision supersedes the original green and orange palette. Use the navy and yellow tokens in src/styles/tokens.css and Tailwind aliases in src/app/globals.css. Shared account and shopping rules live in src/styles/customer.css. PHASE-1.md explains the original storefront code and the visual revision.

Run npx tsc --noEmit, npm run lint and npm run build. After a successful build, npx playwright test starts an isolated production server on port 3197. The browser tests expect Microsoft Edge. Development uses .next and production uses build. Use one development process.

## Merchant Center walkthrough

Start at /login with store@demo.ng and demo123. The customer and seller sign in on the same origin so they share orders. Use the profile menu to change identities. See docs/TESTING.md for exercises.

### Navigation and data

- src/app/(seller)/seller/page.tsx and src/app/(seller)/seller/[...path]/page.tsx mount Center from src/features/merchant/Center.tsx. It reads the URL and selects a screen. Try collapsing the sidebar, selecting Adireya Plus Market, opening the notifications menu and changing theme. src/styles/merchant.css contains the responsive grid, mobile drawer, colour variables, table rules and print styles.
- Center asks stores and view in src/api/merchant.ts what the active user can see. Role-based access control means that roles and granted permissions determine allowed actions. Hiding a button helps navigation. The command function independently checks identity, store membership and permission before writing. Test by signing in as staff and opening /seller/payouts.
- Context and useStore in src/features/merchant/Tools.tsx pass the current shop snapshot and command runner down the component tree. TanStack Query keeps the most recent result in a cache. Invalidating it marks the result stale and requests current data for active subscribers. Try saving a new stock count and opening the product page. The current catalogue is read through src/mocks/browser.ts and projected by src/mocks/business.ts.
- Table in Tools.tsx receives column names and rows. Pagination displays one slice of that array at a time. On Inventory, move to the next page and filter for low stock. Metrics turns a set of labels and numbers into cards. csv builds a local download from rows. Fields maps field names to labelled text controls.
- Upload reads a local file and draws a smaller copy onto a canvas. Thumb previews it. No photo is sent to cloud storage. Try adding a photo you own, selecting it for a variant and removing the sample image.

### Products and inventory

- Products, Editor, Bulk and Inventory live in src/features/merchant/Products.tsx. CRUD means create, read, update and delete. Create a listing, find it in the list, edit its price and discard the draft. Published products can be archived and restored so earlier order history still makes sense.
- Editor uses a dynamic form. Changing category changes the available subcategories and specifications. Enter a starting SKU and try generating Blue, Red with S, M. The four combinations get separate rows. Set stock and photos separately. The tab can recover a named form after ten seconds without changes. Explicit Save draft writes to the mock store. Submit for review checks required fields. A live product stays available during revision.
- Bulk reads a CSV template, previews row errors and creates drafts. Open each draft to finish it. Inventory accepts several edited rows per save. A unit already promised to a customer is reserved. It has already been deducted. See src/lib/shipments.ts and src/mocks/market.ts for the event history and stock calculations.
- src/types/merchant.ts describes commands and their inputs. A pending record remains outside the public product list until moderate in src/api/merchant.ts accepts it under an authorized reviewer. See the test in tests/merchant.spec.ts for a local example.

### Fulfilment and reporting

- Orders and Returns live in src/features/merchant/Orders.tsx. A transition is a permitted step from one state to another. Confirm a placed order, pack it and create a shipment. Each command supplies the previous state so replaying an older command fails. Only the current seller's lines appear. Customer tracking in src/features/Orders.tsx shows shipment progress. Return responses appear in src/features/account/Purchases.tsx.
- Overview, Plot and Finance live in src/features/merchant/Reports.tsx. Overview filters orders by date, groups the results and passes those numbers into Recharts. Plot draws responsive bars and tooltips. Try comparing Today to 30 days at Adireya. No bars appear without orders. A product's sold units are counted from order lines.
- Finance uses balances in src/mocks/business.ts. For a ₦10,000 merchandise sale without a refund, 5% commission is ₦500. The remaining ₦9,500 stays pending during the return period. Once settled, a simulated payout reduces the available amount. Download the ledger and compare it with the order detail.

### Managing a business

- src/features/merchant/Business.tsx contains Onboarding, Branding, Preferences, Staff, Campaigns and Inbox. Onboarding saves progress locally without storing a clear-text password or OTP. Branding previews a logo and banner. Preferences publishes public fields to src/features/Screen.tsx. Save a description and visit the shop.
- Staff lets the owner grant only selected actions to invited users. Try disabling a fictional staff account. Campaigns schedules a price reduction or checkout voucher. src/lib/pricing.ts calculates the eligible portion of the cart. Add a different seller's item to see why only part of a subtotal qualifies.
- Inbox reads customer threads and reviews by shop. Send a question using the customer messages screen, reply as the owner and reopen messages as the customer. Public review replies are included in the MSW reviews response.
