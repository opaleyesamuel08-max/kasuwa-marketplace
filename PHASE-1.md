# Kasuwa storefront review

Read against the 33-page Kasuwa Marketplace Frontend PRD v1.0 in the project root. Scope follows the Phase 1 instructions. All people, prices, reviews, merchant claims and service policies here are sample data.

## Approved Phase 1 design revision

The December 22 design brief supersedes the original PRD's green and orange styling. The original PDF is unchanged. Git checkpoint d82d5c1 preserves the earlier storefront. The revision keeps the shopping flows, demo data relationships and phase boundaries intact.

### How to use the new theme

1. Start with src/styles/tokens.css. The primary navy (#071D49) anchors navigation and headings. Royal blue (#1646B8) highlights links and focus. Use yellow (#FFD600) for search and shopping actions with dark text. Crimson (#E11D48) indicates discounts and remaining stock.
2. src/app/globals.css maps the variables into Tailwind v4. For example, bg-primary text-white makes a navy surface, while bg-accent text-primary-hover hover:bg-accent-hover creates a high-contrast yellow action. For plain CSS, use var(--brand-primary) or var(--brand-accent).
3. src/styles/store.css defines storefront layout, card states and responsive rules. Keep the shared typography, square product containers and visible keyboard focus when adding new components. Plus Jakarta Sans is used for display text and Inter for body copy.
4. Future dashboard shells can opt into data-theme="dark" on a parent and use bg-background, bg-surface, text-foreground and text-secondary. The storefront stays light. The dark overrides are a starting palette, not a complete dark mode.
5. Hero.tsx contains editable HTML headlines, links and button labels. Campaign imagery lives in public/images/hero-0.webp through hero-4.webp. Each campaign uses original generated product compositions without human models. Product filenames follow the existing catalogue IDs. Gallery views include close-ups of the same photo.
6. After building, run npx playwright test. tests/design.spec.ts covers campaign images, viewport sizes, console errors and the cart notice. Check contrast again when changing colours. White on navy is 16.39:1 and dark navy on yellow is 13.09:1.

## Running locally

Use npm run dev and open http://localhost:3000. Use localhost or HTTPS so the browser can register MSW. Stop the dev server before a production build to avoid simultaneous writes to .next. The existing Google Fonts setup needs network access during the build. Set NEXT_PUBLIC_SITE_URL to the public origin for deployed canonical URLs and sitemap links.

Run npx tsc --noEmit, npm run lint, npm run build and then npx playwright test. The test configuration starts the production server on localhost port 3197 using installed Microsoft Edge. Use a fresh browser profile to check first-visit states.

## Code map

- src/app/(store) contains the homepage, shared layout, loading and error boundaries. The [...path] route checks public paths and passes route segments to src/features/Screen.tsx. Existing root layout and providers wrap the route group. Empty account, seller, admin and auth groups reserve space for later work locally.
- src/mocks/db.ts generates stable IDs and seeded prices, stock and reviews. src/mocks/browser.ts registers GET /mock/products, /mock/search/suggest?q= and /mock/reviews/:id through MSW. The product request returns the whole catalogue, so filtering and pagination operate locally. The mock catalogue request includes 200–600 ms latency and an optional failure simulation. src/api/catalogue.tsx provides typed requests and a shared catalogue context. src/api/indexing.ts exposes a separate deterministic snapshot for server metadata. Replacing the mock will require matching the response shapes and adapting that indexing snapshot.
- React Query caches the catalogue, suggestions and product reviews. Zustand persists preferences and lists in localStorage under kasuwa-shop. Product data is regenerated using seed 2026. Demo error simulation uses the separate simulate key. No real accounts, personal information submissions, payments or orders.
- src/components/layout contains the site chrome. src/components/commerce/Products.tsx contains card and rail components. src/features contains Hero, Catalogue, Detail and Screen. src/styles/store.css extends existing design tokens. src/components/ui/Dialog.tsx uses the browser's modal dialog and Escape support.
- Original generated product photography and campaign artwork are stored locally under public/images. The 256 product photos are reused across listings with four detail crops each. These are not independent product angles. The app icons are local assets.

## Catalogue and variants

A **template** is a product family, such as a crew-neck T-shirt. The catalogue has 177 families. Each row in src/mocks/templates.ts supplies the department, subcategory, base price, photographs, feature and available options. The category list is derived from these rows. To add an item, use a real matching photo, register the model details in models.ts and specifications.ts and check the department target in db.ts.

A **product record** is a model a merchant lists. It has a stable product ID, a page, a brand, technical details, a price and reviews. There are 1,200 records. Different constructions and configurations in the same family may share the same studio photograph. The 256 original product images have four close-up crops each. The 1,024 crops do not represent extra products or camera angles.

A **variant** is a particular choice a shopper can order. For example, the same T-shirt can come in black or white and six different sizes. EU shoe sizes, children's ages, waist measurements, storage, finishes, shades, pack weights and other options depend on the family. A SKU (stock keeping unit) identifies one exact choice. Stock is checked for that SKU, so an available white medium does not mean white XXL is available.

### Follow a selection through the code

1. In src/mocks/variants.ts, the generator builds a row for every option combination, with its own SKU, image, stock and unit price. Memory and storage are paired configurations. Disabled choices have no remaining units.
2. In src/features/Detail.tsx, clicking a button changes the selected variant. React renders its photograph, price, stock and specifications and resets quantity to one. A greyed-out colour can become selectable if you first pick a different size.
3. In src/lib/selection.ts, filters check all chosen options against one in-stock SKU. Homepage rails also reserve families and photographs to avoid presenting the same product in consecutive sections.
4. In src/stores/shop.ts, matching SKUs merge and different SKUs stay separate. Adding more than the available quantity fails. The browser saves the selection, price and quantity locally. src/components/commerce/CartSummary.tsx displays the lines and subtotal. Removing a line or resetting demo preferences clears the corresponding data. Checkout remains in Phase 2.
5. Old saved product IDs were generated on a repeating cycle of 32. Existing saved, recent and compared entries migrate to the matching original family representative. Duplicate preferences for the same old family may collapse. Old product page URLs may have changed.

Try /c/fashion/t-shirts. Open the first crew-neck design, select white and M, set quantity to two, and add it. Close the dialog, select black and M, then add one. Refresh and open Cart. You should see two lines with different SKUs and prices. On the first smartphone, compare 512GB in Teal and Gold.

## Manual checks

1. Home / — dismiss the notice, open Account and reset demo data to bring it back. Change the delivery location and reload. Try the category list with keyboard focus and the mobile Categories drawer. Follow a subcategory link.
2. Home promotions — allow five seconds between slides. Test pause, play, hover, all five dots, arrows and a touch swipe. Each Shop now link should open its department. Check quick links, flash timer, inventory meters, category tiles, mid-page links and rail arrows. Open a product then return to see history and recommendations.
3. /search — type phone, wait for suggestions, try Arrow Down and Enter, then submit plain text. Try phonse and an unrelated string. Check recent searches. Select a department on desktop.
4. /c/phones-tablets and /c/phones-tablets/smartphones — sort by each option, switch list/grid, adjust price bounds and leave the input, choose brand, rating, discount, seller, origin, storage, colour and delivery filters. Remove individual chips and clear all. Copy the URL, reload, then check Back. Use numbered pages on desktop and scroll on mobile. Mobile filters open in a sheet.
5. /p/<slug> — choose the first phone. Select 256GB and Gold, verify image, SKU, stock and price changes, and check the unavailable size is disabled. Try quantity limits, thumbnails, swipe, enlarge, share, save, location, door/pickup estimate, reviews, helpful votes, seller chat and follow. Use Add to cart and inspect the exact SKU in the local cart. Buy now still shows the Phase 2 notice.
6. /compare — select Compare on two different product pages. Open the tray, check differences, remove an item and reload. Try a fifth item. Saved items open from the header heart.
7. /official-stores, /store/<seller> and /brand/<brand> — open a merchant, switch tabs, follow and refresh. Use the brand name on a product to see its collection. Browse /deals by category and /flash-sales by tab. Reminder preferences are simulated.
8. /help and /help/delivery — search topics, expand answers, submit a sample contact form and ask chat about returns. Use a sample email for newsletter signup. Check /sell, /about, /privacy, /terms, /returns-policy, /shipping-info, /track and an invalid path. Tracking requires future orders.
9. Test at 360, 390, 768, 1024, 1280 and 1440 px. Try Tab, Escape and reduced-motion preferences. Toggle DevTools offline after loading to check the offline banner. Block the mock catalogue request and reload to check error/retry. Unblock before retrying.
10. Check /sitemap.xml, /robots.txt and /manifest.webmanifest. In DevTools inspect local mock fetches and view_item console events.

## Dependency and security notes

MSW supplies browser request interception, Faker supplies seeded numbers, Embla supplies carousel gestures, Playwright drives the browser checks and Prettier formats the TypeScript and CSS. No Next.js major upgrade was applied.

npm audit reports two findings (one high and one moderate) through Next.js and its bundled PostCSS. The reported advisories are GHSA-qx2v-qp2m-jg93, GHSA-6g55-p6wh-862q, GHSA-fxqj-rqcc-2cmp and GHSA-r28c-9q8g-f849. The proposed forced remediation upgrades Next.js to 16.5.3. Review separately before deployment. No force fix was applied.
