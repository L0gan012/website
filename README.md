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
