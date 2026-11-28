# Second Hour watch shop

A no-build storefront prototype. Open `index.html` in a modern browser to browse the sample collection, add watches to a bag, and manage listings with **Manage stock**.

The hero includes a pauseable, video-style product tour made from animated crops of the sample watch photo. Replace the image sources on its four `.hero-reel-frame` elements in `index.html` with your own full-watch, dial, case, and strap photos for a product-specific tour.

## Before using it for your business

- Replace the sample shop name and copy in `index.html`.
- Set the support address in the footer link in `index.html`.
- Update the sample listings and prices. The initial collection uses Nigerian naira formatting, but its numeric sample prices are illustrative and were not converted from another currency.

## Prototype limitations

Product changes, simulated orders, tracking IDs, and ratings are saved in the current browser's local storage; they are not shared across devices, and the stock manager is not protected by a server login. Product photos are limited to 2 MB each when uploaded.

Checkout is a local demo only. It validates customer detail formats and a test card number, but never saves or sends the card number and never charges a customer. Use only the displayed test number; never enter a real card. The tracking page shows the demo order status and does not connect to a delivery carrier.

A live shop needs server-side product/order storage, secure admin access, a payment provider such as Paystack, verified payment callbacks, and real carrier tracking. Do not treat the browser-only demo's simulated payment confirmation as a paid order.

The returns section is a demo policy draft: 7-day contact window, item returned in the same condition with original packaging and accessories, case-by-case return shipping, and approved refunds to the original payment method. Replace `support@example.com` and confirm the wording before using it for real sales.
