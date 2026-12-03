# Clothing Store Catalog + Admin Dashboard

A catalog-only website for a physical clothing store (no cart, checkout or customer accounts).
React 18 + Vite + TypeScript + Tailwind, with Supabase (Postgres, Auth, Storage, Row Level Security) as the backend.

**Status:** Session 1 of 3 complete (foundation, auth, categories, features). Items, images and the public catalog come next. See `SUMMARY_S1.md`.

## 1. Set up Supabase

1. Create a project at <https://supabase.com> (free tier is fine). In the project's **Data API** settings use:
   - Enable Data API: **on**
   - Grant API access to new tables automatically: **off** (the migrations grant exactly what is needed)
   - Enable RLS on new tables automatically: **on**
2. Open **SQL Editor** and run these files **in order**, each as a new query:
   1. `supabase/migrations/0001_schema.sql`
   2. `supabase/migrations/0002_rules_and_functions.sql`
   3. `supabase/migrations/0003_rls_and_storage.sql`
   
   The third file also creates the `catalog-images` storage bucket (public read, admin-only write, 5 MB, JPEG/PNG/WebP).
   Check **Storage** afterwards: the bucket should exist. If it does not, create it by hand with those settings.
3. **Disable public sign-ups:** Authentication → Sign In / Providers (or Settings) → turn **off** "Allow new users to sign up".
4. **Create the admin user:** Authentication → Users → Add user → Create new user. Enter email and a strong password, and tick "Auto Confirm User".
5. **Make that user an admin.** In the SQL Editor run (replace the email):
   ```sql
   insert into public.admins (user_id)
   select id from auth.users where email = 'admin@example.com';
   ```
   Being able to log in is not enough: only users listed in `admins` can write data or open the dashboard.
6. *(Optional)* Load sample categories: run `supabase/seed.sql` once.
7. *(Recommended)* Turn on multi-factor authentication for the admin account in Supabase.

## 2. Configure the app

1. Copy `.env.example` to `.env`.
2. In Supabase open Project Settings → API. Copy the **Project URL** into `VITE_SUPABASE_URL` and the **anon public** key into `VITE_SUPABASE_ANON_KEY`.
3. **Never** put the `service_role` key anywhere in this project. `.env` is git-ignored.

## 3. Run locally

```bash
npm install
npm run dev        # http://localhost:5173
```

Admin sign-in is at `/admin/login`.

Other scripts: `npm run build` (type-check + production build), `npm run lint`, `npm run preview`.

## Troubleshooting

- **`permission denied for table …` (code 42501):** the database roles are missing grants. Make sure the full `0003_rls_and_storage.sql` was run (it contains the `grant` statements). RLS problems look different (empty results, or "violates row-level security policy").
- **Logged in but kicked out with "Access denied":** the user is not in the `admins` table (step 5 above).

## 4. Security notes

- Real access control is Row Level Security plus `public.is_admin()` in the database. The route guard in the UI is only for convenience.
- Only the anon key is used in the browser.
- Signed-in non-admins are signed out immediately with a generic "Access denied".
- Login errors are generic, and the form pauses for 60 seconds after 5 failed attempts. Admin sessions sign out after 30 minutes of inactivity.
- Deployment headers (CSP, HSTS and so on) and the final hardening pass are scheduled for Session 3.

## 5. Project layout

```
supabase/migrations/   SQL schema, rules, RLS and storage (run in order)
supabase/seed.sql      optional sample data
src/services/          every Supabase call lives here
src/schemas/           zod validation
src/components/ui/     UI kit
src/components/admin/  admin shell, category form, features builder
src/pages/             admin and public pages
```

## 6. Roadmap

| Session | Scope |
|---|---|
| 1 (done) | Scaffold, UI kit, full database schema, auth, categories CRUD, features builder |
| 2 | Items, image upload, public catalog |
| 3 | Store settings, hardening, SEO, performance, accessibility, deployment |
