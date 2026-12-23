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
- Denied displays a 403 message with an account switch. RoleHome shows the access summary for a permitted merchant or administrator. Their full workspaces belong to future phases.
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

Run npx tsc --noEmit, npm run lint and npm run build. After a successful build, npx playwright test starts an isolated production server on port 3197. The browser tests expect Microsoft Edge. Stop other processes writing to .next before building.
