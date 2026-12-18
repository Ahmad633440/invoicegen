# Invoice Gen 🚀

Invoice Gen is a modern invoice builder for creating, previewing, saving, and downloading professional PDF invoices. It combines a responsive Next.js interface with Neon Managed Authentication and a PostgreSQL database backed by Prisma.

**Live application:** [https://invoicegen-eight-pi.vercel.app](https://invoicegen-eight-pi.vercel.app)

## Features ✨

- Create invoices with invoice numbers, dates, payment terms, billing details, and shipping details
- Add and remove multiple line items with quantities and rates
- Upload a logo and add notes or payment terms
- Calculate subtotals, advance payments, and balances due automatically
- Preview invoices before saving or downloading
- Export printer-ready PDF invoices directly in the browser
- Create an account or sign in with Neon Managed Better Auth
- Save invoices to a personal history
- Open and edit saved invoices as new copies
- Use light and dark themes
- Generate three invoices without authentication before prompting the user to sign in

## Tech Stack 🛠️

| Area | Technology |
| --- | --- |
| Framework | Next.js 16, React 19 |
| Language | TypeScript |
| Styling | Tailwind CSS 4, shadcn-style components |
| Authentication | Neon Managed Better Auth |
| Database | Neon PostgreSQL |
| ORM | Prisma 7 |
| PDF generation | `@react-pdf/renderer` |
| Deployment | Vercel |

## How It Works ⚙️

1. Start from `/invoice` or use **Start free now**.
2. Enter the invoice heading, number, client details, dates, line items, notes, and terms.
3. Optionally upload a PNG or JPG logo up to 700 KB.
4. Review the live totals and open the PDF preview.
5. Sign in to save the invoice and access it from **Invoice history**.
6. Download an invoice as `invoice-<invoice-number>.pdf`.

Anonymous users can generate up to three invoices. The limit is stored in the `invoice_free_visits` cookie. Signed-in users can continue using the builder and view saved invoices in their account.

## Getting Started

### Prerequisites

- Node.js 20.9 or later
- npm
- A Neon PostgreSQL database
- A Neon Managed Auth configuration

### Installation

```bash
git clone https://github.com/Ahmad633440/invoicegen.git
cd invoicegen
npm install
```

### Environment Variables

Create a `.env` file in the project root:

```env
DATABASE_URL="postgresql://..."
NEON_AUTH_BASE_URL="https://.../neondb/auth"
NEON_AUTH_COOKIE_SECRET="replace-with-a-random-secret-at-least-32-characters"
```

- `DATABASE_URL` — PostgreSQL connection string for the Neon database.
- `NEON_AUTH_BASE_URL` — the Neon Managed Auth URL, including the `/neondb/auth` path.
- `NEON_AUTH_COOKIE_SECRET` — a random secret of at least 32 characters used to secure authentication cookies.

Keep the Auth URL on the same Neon branch as `DATABASE_URL`. Neon authentication data is branch-specific.

### Database Setup

Generate the Prisma client and push the schema to the database:

```bash
npx prisma generate
npx prisma db push
```

For schema changes in an existing deployment, create a migration instead:

```bash
npx prisma migrate dev --name describe_your_change
npx prisma migrate deploy
```

### Run Locally

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Available Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start the Next.js development server |
| `npm run build` | Create a production build |
| `npm run start` | Start the production server |
| `npm run lint` | Run ESLint |
| `npx prisma generate` | Generate the Prisma client |
| `npx prisma db push` | Synchronize the Prisma schema with the database |

## Application Routes

| Route | Purpose |
| --- | --- |
| `/` | Product landing page |
| `/invoice` | Invoice editor and PDF preview |
| `/signin` | Sign in |
| `/signup` | Create an account |
| `/invoices` | Authenticated invoice history |
| `/invoices/[id]` | Saved invoice details |
| `/invoices/[id]/edit` | Open a saved invoice as a copy |
| `/api/auth/[...path]` | Neon Managed Better Auth API |

## Project Structure 📖

```text
app/
  (auth)/                 Sign-in and sign-up pages
  (dashboard)/            Invoice editor, history, and detail routes
  api/auth/[...path]/     Authentication API proxy
actions/                  Server actions for saving invoices
components/
  invoice/                Editor, preview, detail, and PDF download components
  ui/                     Reusable interface components
lib/
  auth/                   Authentication server and client configuration
  invoices/               Validation, formatting, and database queries
  pdf/                    React PDF invoice template
prisma/
  schema.prisma           Database models
proxy.ts                  Authentication and anonymous usage handling
```

## Authentication Troubleshooting

If sign-up or sign-in fails:

1. Inspect requests to `/api/auth/` in the browser network panel.
2. Review Neon Auth and Next.js logs in the development terminal.
3. Confirm that Neon Auth is enabled for the selected branch.
4. Copy the current Auth URL for that branch into `NEON_AUTH_BASE_URL`.
5. Ensure `DATABASE_URL` references the same Neon branch.
6. Restart `npm run dev` after changing environment variables.

## Deployment

The app can be deployed on Vercel:

1. Import the GitHub repository into Vercel.
2. Add `DATABASE_URL`, `NEON_AUTH_BASE_URL`, and `NEON_AUTH_COOKIE_SECRET` to the project environment variables.
3. Use the production Neon database and matching Auth URL.
4. Deploy the project.

For production deployments, run Prisma migrations against the production database before or as part of the deployment process.

## Contributing

Contributions are welcome. Before submitting a change:

1. Create a focused branch.
2. Keep changes type-safe and consistent with the existing Next.js and Prisma patterns.
3. Run `npm run lint`.
4. Run `npm run build` to verify that the app compiles.
5. Open a pull request with a clear description of the change.

## License

No license has been specified for this repository.
