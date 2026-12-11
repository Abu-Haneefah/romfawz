# Romfawz Travels & Tours

Romfawz is a Hajj and Umrah travel website built with Next.js App Router, TypeScript, Supabase Auth/Postgres, Cloudinary signed image uploads, and Brevo transactional email.

## Local setup

1. Install dependencies with `bun install` (or `npm install`).
2. Copy `.env.example` to `.env.local` and set your Supabase project URL and publishable/anon key.
3. Set the Cloudinary cloud name, API key, and API secret to enable admin program-photo uploads. The API secret must remain server-only.
4. Set `BREVO_API_KEY`, `BREVO_SENDER_EMAIL`, and `BREVO_SENDER_NAME` to send transactional email. Verify the sender in Brevo first.
5. Run `bun run dev` (or `npm run dev`).

## Supabase migration and first super admin

Apply `supabase/migrations/202611250001_initial_admin_foundation.sql` in the Supabase Dashboard SQL Editor. It creates profiles, dynamic Hajj/Umrah programs, applications, documents, manual-payment records, bank accounts, lead and activity tables, the application-balance view, role policies, storage rules, and the account-profile trigger. It seeds Romfawz’s FCMB account (account number `2002951583`). If you already applied the original migration with the placeholder account, also run `supabase/migrations/202612110001_admin_bootstrap_and_bank_account.sql` to update it.

Create the administrator account in Supabase Dashboard → Authentication → Users. Apply `202612110001_admin_bootstrap_and_bank_account.sql` if you created your database with the original migration, then promote the first admin in the SQL Editor. The transaction-local bootstrap flag only works when no super admin exists and resets automatically at commit:

```sql
begin;
select set_config('romfawz.allow_first_admin', 'on', true);
update public.profiles
set role = 'super_admin'
where email = 'admin@your-domain.com' and role = 'customer';
commit;
```

The administrator signs in at `/admin/login` with that email and password. Supabase stores and refreshes the session in secure cookies. Admin pages check the account role on the server; the browser cannot promote its own profile.

## Programs and uploads

Super admins create programs under `/admin/packages`. Published programs appear in the public **Find your journey** section near the top of the home page. Program images are uploaded directly to Cloudinary using a short-lived signature from an authenticated server route. The Cloudinary API secret is never sent to the browser.

Payment proofs use the private `payment-proofs` Supabase Storage bucket and 7-day signed review links by default. Cloudinary authenticated assets are also supported for proofs stored as `cloudinary:<image-or-raw>:<public-id>#<format>`.

## Manual bank transfer payments

This site does not use a payment gateway. Pilgrims record a transfer; a super admin checks the bank statement and proof, then confirms, rejects, or requests more information from `/admin/payments`. Only confirmed funds count toward an application balance. Confirmation creates a receipt number and logs the decision. Pilgrims are shown the configured active bank account in payment settings.

When configured, Brevo sends email after a payment review decision and an application status change (including approval). Set the sender to an address/domain verified by Brevo. The dashboard decision is still saved if Brevo is unavailable; check the Brevo transaction log for delivery status.

## Checks

```bash
bun run lint
bun run typecheck
bun run build
```
