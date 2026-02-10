## SureDelivery – Next.js MVP

SureDelivery is a production‑ready MVP for a courier & errands platform built with **Next.js 14 (App Router)**, **TypeScript**, **Tailwind CSS v4**, and **Supabase**.

- **Build without env vars:** `npm run build` **succeeds** even when `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` are not set (e.g. first deploy on Vercel before Supabase exists). Features that need Supabase (order form, tracking, admin) will show a friendly “not configured” message until you set the variables and redeploy.

It includes:

- **Public landing + order form** (`/`) – create new delivery requests.
- **Public tracking** (`/track`) – track orders via `track_order` RPC.
- **Admin dashboard** (`/admin`) – Supabase Auth login, list/search/update orders, export CSV, generate WhatsApp messages.
- **Static terms & refund policy** (`/terms`).

Branding:

- **Primary**: `#0A2A43` (navy)
- **Secondary**: `#12375A`
- **Accent**: `#16A34A`
- **Background**: `#F5F7FB`

---

## 1. Local development

### 1.1 Prerequisites

- Node.js 20+ (recommended by Next 16)
- npm (or pnpm / yarn / bun)
- A Supabase project (free tier is fine)

### 1.2 Install dependencies

From the project root:

```bash
npm install
```

### 1.3 Environment variables

Create a `.env.local` file in the project root:

```bash
NEXT_PUBLIC_SUPABASE_URL=your-supabase-url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-supabase-anon-key
```

You can find these in the Supabase dashboard under **Project Settings → API**.

### 1.4 Run the dev server

```bash
npm run dev
```

Then open `http://localhost:3000`.

- `/` – SureDelivery landing page + order form
- `/track` – track order by Order ID (e.g. `SD-ABC234`)
- `/admin` – admin dashboard (Supabase Auth email/password)
- `/terms` – terms & refund policy

---

## 2. Supabase setup

### 2.1 Create a Supabase project

1. Go to `https://supabase.com` and create a project.
2. Note your **Project URL** and **anon public key** – used in `.env.local`.

### 2.2 Apply database schema, functions & policies

In the Supabase dashboard, open the **SQL editor** and run each of the following files from the project:

- `supabase/schema.sql`
- `supabase/functions.sql`
- `supabase/policies.sql`

You can either paste them into the SQL editor or use the Supabase CLI.

#### What these files do

- **`schema.sql`**
  - Creates `public.orders` table with:
    - Customer fields (`customer_name`, `phone`, `email`)
    - Delivery fields (`pickup_address`, `dropoff_address`, `item_description`, `delivery_instructions`)
    - Status (`status`) and quote fields (`quote_subtotal`, `quote_surcharge`, `quote_discount`, `quote_total`, `currency`)
    - Notes and timestamps (`notes`, `created_at`, `updated_at`)
  - Adds indexes for `order_code`, `phone`, `status`.

- **`functions.sql`**
  - `generate_order_code()`:
    - Returns Order IDs like `SD-XXXXXX`.
    - Uses only characters `A–Z` (excluding `I` and `O`) and digits `2–9` (no `0` or `1`).
  - `track_order(p_order_code)`:
    - RPC that returns **public tracking fields only**: order code, status, item summary, quote total, notes, created_at, customer_name.
    - Marked `SECURITY DEFINER` and granted to `anon` and `authenticated`.

- **`policies.sql`**
  - Enables **RLS** on `public.orders`.
  - Allows **public (anon)**:
    - `INSERT` only (placing new orders).
  - **No direct `SELECT`** for anon – public users must use `track_order` RPC to see tracking info.
  - Allows **admins** (authenticated with `app_metadata.is_admin = true`) to:
    - `SELECT`, `INSERT`, `UPDATE`, `DELETE` orders.

### 2.3 Mark admin users

The `/admin` dashboard is protected via Supabase Auth with RLS:

1. In Supabase, create a user via **Authentication → Users** (or programmatically).
2. For each admin user, set **`app_metadata.is_admin = true`**.
   - In the dashboard, you can edit the user’s JSON and add:

   ```json
   {
     "is_admin": true
   }
   ```

3. Only users with this flag (and a valid password) can read/update orders from the admin dashboard.

---

## 3. App features & flows

### 3.1 Public landing + order form (`/`)

- Clean hero with value props for courier/errand services.
- Order form collects:
  - Name, phone, optional email
  - Pickup & drop‑off addresses
  - Item description
  - Optional delivery instructions
- On submit:
  - Inserts into `public.orders` via Supabase.
  - `order_code` is generated in the database via `generate_order_code()`.
  - Shows confirmation with the generated **SureDelivery Order ID**.
  - Links the user directly to the `/track` page.

### 3.2 Tracking (`/track`)

- User provides an Order ID (e.g. `SD-ABC234`).
- Frontend calls the Supabase RPC:

  - `track_order(p_order_code)` – returns:
    - `order_code`, `status`, `item_summary`, `quote_total`, `notes`, `created_at`, `customer_name`.

- Displays:
  - Status badge
  - Item summary
  - Quote (or “Pending quote”)
  - Notes and created time

### 3.3 Admin dashboard (`/admin`)

- **Supabase Auth** email/password login.
- Once logged in (and `is_admin = true` in `app_metadata`), admins can:
  - List recent orders (limited, ordered by `created_at`).
  - Search by `order_code` or `phone`.
  - Edit:
    - `status` (`pending`, `quoted`, `in_transit`, `delivered`, `cancelled`)
    - Quote fields: `quote_subtotal`, `quote_surcharge`, `quote_discount`, `quote_total`
    - `notes` (used for internal context and customer updates)
  - **Export CSV** of the current orders list.
  - Generate a **WhatsApp update message** template for a selected order and copy it to the clipboard.

Internally, all list/update operations go through Supabase JS in the browser and are enforced by RLS.

### 3.4 Terms & refund policy (`/terms`)

- Static content outlining:
  - Service description
  - What can/can’t be carried
  - Pricing & quotes
  - Cancellations, refunds, failed deliveries
  - Liability and privacy

---

## 4. UI, components & branding

- Layout is handled via `app/layout.tsx`:
  - `Header` with brand + navigation links.
  - `Footer` with contact/WhatsApp details.
  - Fixed **WhatsApp button** linking to `https://wa.me/254740644484`.
- Tailwind v4 is configured via `app/globals.css`:
  - CSS variables and `@theme inline` define primary/secondary/accent/background colors.
  - Clean, card‑based UI appropriate for production MVP on desktop & mobile.

No heavy extra libraries (no Prisma, no Stripe) – everything is kept simple and Vercel‑friendly.

---

## 5. Deploying to Vercel

- The app **builds successfully** without Supabase env vars. On first deploy (before adding env vars), the site will load; the order form, tracking, and admin will show a “not configured” message.
- Once you add `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` in Vercel and **redeploy**, those features will work.

### Vercel setup checklist

1. **Create a Supabase project** at [supabase.com](https://supabase.com) and note Project URL and anon key.
2. **Run the SQL files** in the Supabase SQL editor: `supabase/schema.sql`, `supabase/functions.sql`, `supabase/policies.sql`.
3. **Set Vercel env vars:** Project → Settings → Environment Variables. Add for **Production** (and **Preview** if you use it):
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
4. **Redeploy** (e.g. trigger a new deployment or push a commit). The build will succeed; after redeploy, order form, tracking, and admin will use Supabase.

### Deploy steps

1. Push this repository to GitHub/GitLab/Bitbucket.
2. Create a new project on Vercel and import this repo.
3. (Optional for first deploy) In the Vercel project settings, add environment variables as above.
4. Deploy – Vercel will detect the Next.js app and build it. The build does **not** require env vars.
5. After adding Supabase env vars and redeploying:
   - Confirm `/` loads the SureDelivery landing page and the order form is enabled.
   - Place a test order and verify a record in `public.orders` and tracking on `/track`.
   - Log in as an admin on `/admin` and verify listing/updating/export/WhatsApp message generation.

You now have a production‑ready SureDelivery MVP that can be iterated on (payments, rider app, webhooks, etc.) as needed.

