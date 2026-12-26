# Marketplace testing guide

Use Edge on localhost. Run a single dev server. Keep your test data on one port. Only use fictional data. A fresh private window starts with the original mock records. Switching accounts is supported through /login. Clearing site storage removes your local orders and products.

## Automated runs

Run npx tsc --noEmit and npm run lint. Run npm run build before npx playwright test. Playwright starts a local production server on port 3197. Run npx playwright test tests/merchant.spec.ts to isolate the seller suite. The production build is a snapshot, so rebuild after editing source.

The suite covers storefront navigation, responsive campaigns and images, catalogue consistency, variant selection, cart persistence and recovery, vouchers, mobile failed payment and retry, cancellation, registration, reset and account isolation. The merchant suite checks that searching K10001-0 leaves one product row. It also verifies merchant activation controls, archive and restore, and a wallet refund after a discount. The merchant suite uses isolated browser contexts and a Node fixture with a temporary in-memory storage adapter. The browser tests switch to the catalogue role, approve a listing through the console and purchase it through customer checkout. They also inspect merchant tracking as an administrator. Fixture changes are written only to the test browser. Refresh your own browser normally to retain your personal demo state.

## Console verification

The console suite uses the published routes. It visits all 17 administration modules at a 390-pixel viewport and opens the first record where available. It checks KYC resubmission, private data exclusion, catalogue moderation through checkout, permission changes, order tracking, refund idempotency, dispute credits, weekly payout reservations, campaign eligibility, CMS publication, checkout configuration and audit outcomes. Two browser tabs race for a single remaining unit. A separate isolated page injects a quota error and checks that a failed stock update leaves the complete prior record intact.

Manual checks should include an actual screen reader and keyboard, a physical phone, barcode scanning on a printed sheet, and concurrent use on devices with small storage quotas. Browser viewport tests cannot establish those results.

## Manual checks

1. Sign in as ada@demo.ng with demo123. Choose an Oriki phone. Note the SKU, available stock and price. Add it to the cart and complete checkout. Record the reference. Repeat with a second seller to check line separation.
2. Sign in as store@demo.ng. In /seller/orders find the reference. Only Oriki lines should be visible. Open the order, confirm, pack and create the demo shipment. Check the tracking code and packing slip. Switch to the second shop to process its own lines when appropriate.
3. Return to Ada's account. Check /account/orders and notifications. Finish delivery as the owner. Submit a return as Ada and process it under /seller/returns as the correct shop. Check that one refund restores the units and removes the action. A fresh browser also has Ada's delivered KSW-DEMO-01 at Adireya Plus Market.
4. As the owner, open /seller/products/new. Enter product and shipping information, add unique SKU rows and save a draft. Edit it, then submit. Confirm that the pending item is absent from storefront search. Switch to catalog@demo.ng and approve it from /admin/products. Sign in as ada@demo.ng and buy the listing. Try importing the CSV template and inspecting a row with negative stock.
5. On /seller/inventory update several quantities. Verify history, then revisit the product. The selected SKU should have the saved availability. A stale cart must fail validation if it exceeds remaining stock.
6. In /seller/campaigns create a 10% campaign for one product with zero minimum and dates including today. Check the product and a newly added cart line. Try a store voucher against eligible and unrelated items. Pause the code and try again. Reload an open tab after a scheduled boundary.
7. Open /seller/payouts. Compare gross, commission, refunds, pending and net values to the CSV. The fixture test advances a delivery past the return window. A fresh account has no immediately payable sales.
8. Invite a fictional staff email and sign in using demo123. Check that grant changes and deactivation take effect. Confirm staff@demo.ng sees products and orders and gets a 403 screen on /seller/payouts and /seller/settings.
9. Try /seller/onboarding. Save halfway and reload. Use demo account 0000000000 and ID DEMO-1234, sign with the entered name, choose a disposable password and use 123456. Switch to catalog@demo.ng, approve the application at /admin/merchants, then sign back in as the new merchant. Verify it has no other seller's inventory.
10. Change description, contact and branding in Settings and open the public shop. Check the theme toggle, drawer and keyboard navigation on a narrow viewport. Check the date range and chart tooltips with Adireya selected.

Manual exercises are instructions, not a claim that every combination has been executed.
