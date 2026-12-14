This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Authentication troubleshooting

This app uses Neon Managed Better Auth. Configure `NEON_AUTH_BASE_URL` with the Auth URL copied from the Neon Console (including its `/neondb/auth` path) and set `NEON_AUTH_COOKIE_SECRET` to a random secret of at least 32 characters. Keep the Auth URL on the same Neon branch as `DATABASE_URL`; Auth data is branch-specific.

When signup or login fails:

1. Check the browser Network panel for the failing request under `/api/auth/`.
2. Check the Next.js dev-server terminal for Neon Auth proxy/upstream logs. Development logging is set to `debug`.
3. In the Neon Console, confirm Auth is enabled for the branch and copy that branch's current Auth URL into `.env`; restart `npm run dev` after changing environment variables.
4. If the Auth request still returns HTTP 500, use the corresponding server log details and Neon Auth configuration to identify the upstream failure. The browser's HTTP 500 message alone does not include that detail.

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
