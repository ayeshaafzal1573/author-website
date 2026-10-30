# Author Website

A premium editorial website for an author: journal/articles, a bookshop with cash-on-delivery ordering, paid memberships with members-only writing, a newsletter, and a complete admin panel. Nearly everything on the public site — text, images, homepage sections, navigation, colours, fonts, social links, SEO — is managed from the admin panel without touching code.

**Stack:** Next.js 16 (App Router, Server Actions) · TypeScript · Tailwind CSS 4 · PostgreSQL · Prisma 7 · TipTap 3 · Zod 4 · Stripe (optional)

---

## Quick start

Requirements: **Node.js 20.9+** and **PostgreSQL 14+**.

```bash
npm install
cp .env.example .env            # then edit DATABASE_URL, ADMIN_EMAIL, ADMIN_PASSWORD
npx prisma migrate deploy       # create tables
npx prisma generate             # generate the typed client
npm run db:seed                 # owner admin + default settings + sample content
npm run dev                     # http://localhost:3000
```

Sign in to the admin at **`/admin/login`** with `ADMIN_EMAIL` / `ADMIN_PASSWORD`.

The seed adds **sample content** (a fictional author, essays, books, plans, social links) so the site looks complete on first run. Edit or delete it from the admin. Running the seed again never overwrites existing records.

---

## Environment variables

| Variable | Required | Description |
|---|---|---|
| `DATABASE_URL` | ✓ | PostgreSQL connection string used by the app (on Neon: the **pooled** string) |
| `DIRECT_URL` | Neon | Direct connection for migrations and seeding (on Neon: the string **without** `-pooler`) |
| `NEXT_PUBLIC_SITE_URL` | ✓ | Public URL, e.g. `https://ameliahart.com` (SEO, sitemap, Stripe redirects) |
| `STORAGE_DRIVER` | | `local` (default) or `s3` |
| `UPLOAD_DIR` | | Local upload folder (default `./storage/uploads`) — must be persistent |
| `S3_BUCKET`, `S3_REGION`, `S3_ENDPOINT`, `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY` | for S3 | Any S3-compatible storage (Neon storage, AWS S3, Cloudflare R2…). The standard `AWS_*` names also work. |
| `S3_PUBLIC_URL` | | Public base URL of the bucket. Leave empty for a **private** bucket: images are then served through the app at `/uploads/*` (this is how Neon storage is set up). |
| `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET` | | Enables automatic recurring membership billing |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `ADMIN_NAME` | seed | Used to create the first owner account |

Secrets are read only on the server; nothing secret is stored in the database or sent to the browser.

---

## Admin accounts

```bash
# Create an admin, or reset an existing admin's password (signs them out everywhere)
npm run admin:create -- --email you@example.com --name "Your Name" --password "a-long-password" --role OWNER
```

Roles:

| Role | Access |
|---|---|
| **Owner** | Everything, including managing admin users |
| **Admin** | Everything except admin users |
| **Editor** | Articles, categories & tags, author profile, media library |

Owners can also add, edit, deactivate and remove admins in **Admin → Admin users**.

---

## What the admin controls

| Area | Admin page |
|---|---|
| Website name, logo, favicon, navigation, contact details, currency, shipping fee | Settings |
| Footer text & links, default SEO title/description/keywords, share image | Settings |
| Hero heading, introduction, buttons, hero images; homepage section **visibility, order and headings** | Homepage |
| Colour palette (curated presets + fine-tuning), font pairing, text size, heading scale, button style, corner radius, header & footer layouts — with live preview | Design |
| Author name, portrait, bio, personal story, achievements, publications | Author profile |
| Articles: rich text, cover, category, tags, draft / publish / **schedule**, free / members-only, featured, SEO | Articles |
| Books: cover, gallery, price, compare-at price, stock, publish, enable purchases, featured, details, SEO | Books |
| Orders: search, filter by status, status changes with history, customer details, CSV export | Orders |
| Membership plans, members, manual activation, cancellation, payment verification, subscription history | Members, Payments, Plans |
| Newsletter subscribers: search, add, unsubscribe, delete, CSV export | Subscribers |
| Contact form inbox | Messages |
| Social links (Instagram, Facebook, LinkedIn, YouTube, X, TikTok — only filled ones are shown) | Social media |
| Membership payment provider and bank-transfer instructions | Payments setup |

---

## How key features work

**Scheduled publishing.** Set an article's status to *Scheduled* with a future date. It appears automatically once that time passes — no cron job needed. Admins can preview drafts and scheduled articles from the editor.

**3D books.** Each book has "preview pages" (Admin → Books; blank line between pages). Readers open the book by clicking its cover and turn pages by clicking, with the arrow buttons or with the keyboard. On the homepage, the featured book travels across the hero and opens as visitors scroll. Admin → Homepage → Hero visual switches between this and a classic portrait. Admin → Design → Animations sets motion to Full, Subtle or Off, and the OS "reduce motion" setting is always respected.

**Cart & orders (cash on delivery).** Visitors add books to a cart, which is stored in their browser, and check out with their delivery details. At checkout the server re-prices every item from the database. Customers get a unique order number (e.g. `ORD-261030-ZV5CV4`). Their confirmation page is protected by a private token. Stock is reserved atomically, so two customers can't buy the last copy. Cancelling an order returns its stock, and reinstating a cancelled order reserves the stock again.

**Memberships.** Members register, choose a monthly or yearly plan, and get access to members-only articles while their membership is active. Expired memberships lose access automatically.

- **Manual mode (default):** the member pays by bank transfer and submits the transaction reference. An admin verifies it in **Payments**, which activates or extends the membership. Renewals are manual: members renew from their account during the last 30 days, and renewals stack onto the remaining period. Admins can also grant or extend memberships directly (gifts, offline payments).
- **Stripe mode:** recurring card billing through Stripe Checkout. Webhooks activate, renew and cancel memberships. To enable it:
  1. Set `STRIPE_SECRET_KEY` and `STRIPE_WEBHOOK_SECRET`, then restart.
  2. In the Stripe dashboard, add a webhook to `https://YOUR-SITE/api/stripe/webhook` with the events `checkout.session.completed`, `invoice.paid`, `customer.subscription.updated` and `customer.subscription.deleted`.
  3. Select Stripe in **Admin → Payments setup**.

  Test this flow in Stripe test mode before going live.

Members can cancel from their account and keep access until the period ends. They can undo the cancellation until then.

**Newsletter.** Signups are collected and managed here. Sending emails is done with your email provider (Mailchimp, Buttondown, etc.): export the CSV and import it there. Each subscriber has a personal unsubscribe link at `/newsletter/unsubscribe?token=…`.

---

## Performance

Public data (settings, author, social links, articles, books, plans) is cached on the server with tags, so pages render in ~20–30 ms instead of making several database round trips. Admin saves invalidate the relevant tags immediately. Article lists refresh every minute, so scheduled posts appear on time, and every cache refreshes at least every 5 minutes. The admin is dynamic but kept to about one database round trip per page:
- Relations load through single JOIN queries (Prisma `relationJoins`).
- Validated sessions are cached for 30 seconds, and logout or permission changes clear that cache.
- Dashboard and sidebar counts use one SQL statement each.
- Pooled connections stay open for 10 minutes (opening a TLS connection to a distant database can take over a second).
- The pool is warmed when the server starts (`src/instrumentation.ts`).

For the lowest latency, deploy in the same region as your database (Neon `us-east-2` → Vercel `iad1`).

## Security notes

- Admin and member sessions are random tokens. Only their SHA-256 hash is stored, in an httpOnly, SameSite=Lax cookie (Secure in production). Admin sessions expire after 12 hours. Changing a password signs out the user's other sessions.
- Passwords are hashed with bcrypt (cost 12). Logins are rate-limited per account and per IP.
- Every server action and admin API re-checks the session and role. `src/proxy.ts` only provides a fast redirect before rendering.
- All rich text is sanitized on save and again on render. Admin-entered links are restricted to `https:`, `mailto:`, `tel:` or relative paths.
- Uploaded files are identified by their actual bytes (JPG, PNG, WebP, GIF, ICO; max 5 MB). SVG is rejected.
- CSV exports neutralise spreadsheet formula injection.
- Forms include honeypots and rate limits against spam.

The rate limiter is in-memory, which suits a single server instance. If you run several instances, back it with Redis.

---

## Scripts

| Command | Purpose |
|---|---|
| `npm run dev` | Development server |
| `npm run build` / `npm start` | Production build / server |
| `npm run typecheck` | TypeScript check |
| `npm run lint` | ESLint |
| `npm test` | Unit tests (`tests/`) |
| `npm run db:migrate` | Create a new migration after editing `prisma/schema.prisma` |
| `npm run db:deploy` | Apply migrations (production) |
| `npm run db:seed` | Seed defaults and sample content |
| `npm run admin:create` | Create an admin or reset an admin's password |

---

## Using Neon

1. Create a project at [neon.tech](https://neon.tech). In **Connect**, copy both connection strings:
   - **Pooled** (host contains `-pooler`) → `DATABASE_URL`
   - **Direct** (pooling turned off) → `DIRECT_URL`
2. Put both in `.env` (and in your hosting provider's environment variables).
3. Create the tables and the first admin:
   ```bash
   npx prisma migrate deploy
   npm run db:seed
   ```
Keep `?sslmode=require` on both strings. Neon's free tier suspends idle databases, so the first request after a pause can take a second or two.

## Deployment

The app needs a Node.js host plus a PostgreSQL database.

1. Create a PostgreSQL database (see **Using Neon** above) and set `DATABASE_URL` / `DIRECT_URL`.
2. Set `NEXT_PUBLIC_SITE_URL` to your real domain.
3. **Storage:** on serverless or ephemeral hosts (Vercel, most container platforms), use `STORAGE_DRIVER=s3`. Local disk is not persistent there. On a VPS, local storage works as long as `UPLOAD_DIR` is on a persistent disk and included in your backups.
4. Build and migrate:
   ```bash
   npm ci
   npx prisma migrate deploy
   npm run build
   npm start
   ```
5. Run `npm run db:seed` once (or `npm run admin:create`) to create the first admin.
6. Put the site behind HTTPS. Secure cookies are enabled automatically in production.

**Vercel:** set the build command to `prisma migrate deploy && npm run build`, add the environment variables, and use S3/R2 storage.

---

## Project structure

```
prisma/              schema, migrations, seed
scripts/             create-admin
src/
  app/(site)/        public pages (home, about, articles, books, orders, membership, account, contact)
  app/admin/         admin login + protected panel
  app/api/           upload, CSV exports, Stripe webhook
  app/uploads/       serves locally stored uploads
  actions/           server actions (public, member, admin/*)
  components/        ui/ (shared), site/ (public), admin/ (panel)
  lib/               db, auth, settings, storage, payments, memberships, sanitising, utils
  proxy.ts           fast route gate for /admin and /account
tests/               unit tests
```
