This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.

## Studio commission requests

The wheel submits requests to POST /api/commission on the Next.js server. No email is sent. Each accepted request creates a timestamped folder under .commissions with request.json and vessel.png. Open the JSON file for the visitor’s contact details and notes. Append its wheelPath to your studio site address to reopen the vessel.

Use a private, persistent writable directory on the server. Set COMMISSION_DIR to an absolute path on a persistent volume in production. Keep it outside public files, source control and deployment bundles. Ephemeral or read-only filesystems cannot reliably retain submissions. For multiple servers, mount the same private volume on each and enforce rate limits at the proxy. If the proxy rewrites the host, set STUDIO_URL to your public origin without a trailing slash.

Commission records include finishedDimensions in inches and centimeters. These are requested finished targets from the sculpted geometry, including the rim and fluting. The opening is the inner diameter at the lip and the foot is the outside diameter at the base. The linked size fields scale the entire piece. Older designs without an explicit size use 6 inches per scene unit. No clay or firing shrinkage allowance is applied.
## Shopify storefront

Set these environment variables in .env.local and in the deployment settings. Restart Next.js after editing them.

~~~dotenv
SHOPIFY_STORE_DOMAIN=vhpgci-c0.myshopify.com
SHOPIFY_STOREFRONT_TOKEN=
# SHOPIFY_POTTERY_COLLECTION=pottery
SHOPIFY_MERCH_COLLECTION=studio-wear
~~~

Use a [public Storefront API token](https://shopify.dev/docs/storefronts/headless/building-with-the-storefront-api/getting-started) from the Shopify Headless channel for a locked store. Leave the token blank only if tokenless product and cart access works. Never use an Admin token. The server reads the token and keeps the cart ID in an HTTP-only cookie. Without a domain the studio uses its local samples with checkout disabled.

Publish active products in Studio Wear to the storefront channel. Leave SHOPIFY_POTTERY_COLLECTION unset to keep pottery sales off. Set it to the pottery collection handle when ready. Use the collection handles above or override them. Manual collection sorting determines which Shopify product each 3D object opens.

- Pottery uses the first 17 products, left to right from the bottom shelf up.
- The closet uses the first three products in tee, tote, cap order.
- Extra products appear in the collection grid. Unassigned objects open the grid. The 3D props are fixed, so put matching items in those slots.
- Set inventory tracking and the out-of-stock sales policy on each Shopify variant. The storefront checks availability on opening a collection, uses Shopify cart totals, and fetches a fresh checkout URL. Shopify handles payments, orders, shipping, taxes and stock changes. Test shipping and payments in Shopify before launch.

For a local integration test, set SHOPIFY_STORE_DOMAIN=mock.shop in development, leave collection overrides unset, and start the dev server on port 3000. Run **node --test tests/shopify.mjs** from another terminal. It uses demo products and stops before opening checkout. Restore your own domain afterward.
