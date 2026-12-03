# SUMMARY_S1 — Foundation, backend, auth, categories & features

## 1. Status

| ID | Status | Note |
|---|---|---|
| S1-01 | ✅ Done | Vite + React 18 + TS, Tailwind 3.4, Inter, ESLint, `@/` alias, design tokens in `src/index.css` |
| S1-02 | ✅ Done | Button, Input/Textarea/Field, Select, Dialog, Drawer, Badge, Skeleton, EmptyState, ConfirmDialog, Toaster |
| S1-03 | ✅ Done | Three migrations cover the whole model (incl. items, item_images, store_settings). Revised after live testing: `0003` now also contains the API grants (see Fix log). Not yet confirmed: the user has not reported the result of running the updated migrations on a fresh project |
| S1-04 | ✅ Done | env validation, Supabase client, hand-written DB types, query client |
| S1-05 | ✅ Done | Login, `useAuth`, admin check, guard, logout, idle timeout, login cooldown |
| S1-06 | ✅ Done | Responsive admin shell; overview with real counts and recent items |
| S1-07 | ✅ Done | Tree view, create/edit/delete, parent rules, reorder, show/hide, delete-blocking messages |
| S1-08 | ✅ Done | Features builder in category form: types, option chips, presets, reorder, inherited display, in-use warnings |
| S1-09 | ✅ Done | All routes in place; public pages and Items/ItemEdit/Settings are stubs |
| S1-10 | ✅ Done | README.md |
| S1-11 | ✅ Done | supabase/seed.sql (DO block, run once) |
| S1-12 | ✅ Done | tsc, lint, build pass; this file, COMMIT_S1.txt and zip produced |

## 2. Changes made
All files are new (fresh project). Grouped:
- **Config:** package.json (+lockfile, versions pinned), vite/ts/tailwind/postcss/eslint configs, index.html, .gitignore, .env.example
- **Database:** supabase/migrations/0001–0003, supabase/seed.sql
- **Core:** src/lib (env, supabase, queryClient, utils, slug), src/types/db.ts, src/schemas (auth, category, feature)
- **Data layer:** src/services/categories.ts, features.ts; src/hooks (useAuth, useIdleLogout, useCategories)
- **UI kit:** src/components/ui/*
- **Admin:** components/admin (AdminLayout, RequireAdmin, CategoryForm, FeatureBuilder); pages/admin (Login, Overview, Categories, Items\*, ItemEdit\*, Settings\*) (\*stubs)
- **Public:** components/public/PublicLayout; pages/public/Stubs.tsx
- **Other:** README.md, public/robots.txt, favicon.svg, PROJECT_PLAN.md (copied unchanged)

## 2b. Fix log (after first live run)
- **Bug:** the Overview and Categories pages showed `permission denied for table categories` (42501). Cause: Supabase projects created after May 2026 do not auto-grant `public` tables to `anon`/`authenticated`, and my migrations had no `GRANT`s. Not an RLS problem.
- **Fix:** grants added to `supabase/migrations/0003_rls_and_storage.sql` (anon = read-only, authenticated = CRUD limited to admins by RLS). The user is recreating the database from the updated `supabase/` folder (delivered as `supabase.zip`, committed with `fix(db): grant Data API privileges to anon and authenticated roles`).
- **Project settings chosen:** Data API on; auto-grant to new tables **off**; auto-RLS on new tables **on**.
- **Plan updated (revision 2):** new "API grants" section, Supabase project settings, rules 10 and 11, extra QA items.
- **Noted, not yet acted on:** Supabase will retire legacy `anon`/`service_role` keys in early 2027. The app only uses the public key, so migrating means pasting the new publishable key into `VITE_SUPABASE_ANON_KEY` (variable could be renamed later). Check login still works after the swap. Plan to do it after Session 2.

## 3. Decisions made
- Accent colour is deep teal (`15 118 110`), neutrals are Tailwind stone. Change it in `src/index.css`.
- Dialog and Drawer use the native `<dialog>` element (focus trap and Esc for free).
- DB types are hand-written, not generated, to avoid a CLI dependency. Services cast results.
- Categories can only be hidden (`is_active`), not archived. Items cannot be created yet, so item-count rules are enforced in the DB triggers and mirrored in the form.
- Parent picker disables: itself and descendants, categories that would exceed depth 3, and categories that already have items.
- A child feature may not reuse a key inherited from an ancestor (blocked in the form).
- Removing a feature, an option, or changing a feature's type counts affected items first. If any, the admin must confirm, and those values are then stripped.
- Sort order for categories uses a global counter on create and swap-on-move among siblings.
- `login-lock` cooldown is kept in sessionStorage (resets when the tab closes; Supabase rate-limits server-side too).
- Dependencies postcss, vite, react-router-dom and supabase-js were bumped to the latest in-range versions after `npm audit`.
- Grants are explicit per table (least privilege) rather than relying on Supabase default privileges; new tables in later sessions must follow the same pattern.
- No `vercel.json` / `netlify.toml` yet (scheduled S3-03).

## 4. Schema notes (supabase/migrations)
- **0001_schema.sql:** admins, categories, category_features, items, item_images, store_settings (single row, pre-inserted); `is_admin()`; indexes; one-primary-image partial unique index; `updated_at` triggers.
- **0002_rules_and_functions.sql:** depth ≤ 3 + cycle + no-child-on-category-with-items trigger; leaf-only items trigger; max 8 images trigger; `get_effective_features(category_id)`.
- **0003_rls_and_storage.sql:** RLS enabled on all six tables; explicit `GRANT`s for `anon` (select only) and `authenticated` (CRUD, admin-gated by RLS); policies as per plan section 3; `catalog-images` bucket (public read, admin write/update/delete, 5 MB, jpeg/png/webp).
- Delete policy: `ON DELETE RESTRICT` for child categories and items; features `CASCADE`.

## 5. Security checklist (section 4)
| Item | Status |
|---|---|
| Email+password admin login | ✅ |
| Disable public sign-ups | ⚠️ Manual step (README step 3) |
| Route guard is UX only; RLS + `is_admin()` is real | ✅ (RLS written, untested live) |
| `is_admin()` check after login; sign out + generic denial | ✅ |
| Generic login error; cooldown after 5 failures | ✅ |
| 30-minute idle sign-out; logout always visible | ✅ |
| Only anon key in frontend; `.env` ignored; `.env.example` | ✅ |
| zod validation on all current forms; safe slugs | ✅ |
| No `dangerouslySetInnerHTML` | ✅ |
| Image upload validation / re-encoding / random names | ⏳ Session 2 (bucket limits already in SQL) |
| Security headers config (CSP, HSTS, etc.) | ❌ Session 3 |
| noindex on admin; robots.txt | ✅ |
| `npm audit` run and noted | ⚠️ See below |
| Dependency versions pinned, lockfile committed | ✅ |
| MFA recommended in README | ✅ |

## 6. Verification results
- `npx tsc --noEmit`: pass. `npm run lint`: pass. `npm run build`: pass (JS ≈ 490 kB / 136 kB gzip).
- **Not tested:** SQL migrations and seed (no Postgres in the sandbox), RLS behaviour, login against a real Supabase project, any UI in a browser, drag/zoom/keyboard behaviour. Treat the first run as the real test.
- `npm audit`: 14 findings remain (2 low, 9 moderate, 3 high). Runtime ones: **react-router 6.x** (open-redirect and ReDoS advisories; fix needs React Router 7) and **zod 3.x** (memory exhaustion on oversized arrays; fix needs Zod 4). Both require breaking upgrades. Mitigations now: the post-login redirect only accepts paths starting with `/admin` from our own router state; array fields have `.max()` limits; zod only parses admin-entered data. The rest are dev tooling (eslint, typescript-eslint, esbuild/vite dev server). Revisit in S3-03.

## 7. Known gaps / bugs
- Items, ItemEdit, Settings and all public pages are stubs (by design).
- Stripping removed feature values loops over items one by one (fine for a small store).
- Category save is several requests, not a transaction. A mid-way failure can leave a category saved without all its features; saving again fixes it.
- Reordering rewrites the sibling sort order one request at a time.
- No code-splitting yet (S3-05).

## 8. Remaining tasks
All of **Session 2** (S2-01 … S2-10) and **Session 3** (S3-01 … S3-08). Extra carry-overs: React Router 7 / Zod 4 upgrade decision, one-transaction category save via an RPC (optional).

## 9. Manual steps for you
1. Create the Supabase project with the Data API settings from README §1 (auto-grant off, auto-RLS on), then run the three migrations in order. Use the **updated** `supabase/` folder (grants included in `0003`).
2. Turn off public sign-ups; create the admin user; insert it into `admins`.
3. Copy `.env.example` → `.env` and fill in URL + anon key.
4. `npm install && npm run dev`; sign in at `/admin/login`; create a category and try the features builder.
5. If any SQL errors appear, send me the exact error text and which file.
6. *(Optional)* Run `supabase/seed.sql` once.

## 10. File tree
```
.env.example
.gitignore
PROJECT_PLAN.md
README.md
eslint.config.js
index.html
package-lock.json
package.json
postcss.config.js
public/favicon.svg
public/robots.txt
src/App.tsx
src/components/admin/AdminLayout.tsx
src/components/admin/CategoryForm.tsx
src/components/admin/FeatureBuilder.tsx
src/components/admin/RequireAdmin.tsx
src/components/public/PublicLayout.tsx
src/components/ui/Badge.tsx
src/components/ui/Button.tsx
src/components/ui/ConfirmDialog.tsx
src/components/ui/Dialog.tsx
src/components/ui/EmptyState.tsx
src/components/ui/Input.tsx
src/components/ui/Select.tsx
src/components/ui/Skeleton.tsx
src/components/ui/Toaster.tsx
src/hooks/useAuth.tsx
src/hooks/useCategories.ts
src/hooks/useIdleLogout.ts
src/index.css
src/lib/env.ts
src/lib/queryClient.ts
src/lib/slug.ts
src/lib/supabase.ts
src/lib/utils.ts
src/main.tsx
src/pages/admin/Categories.tsx
src/pages/admin/ItemEdit.tsx
src/pages/admin/Items.tsx
src/pages/admin/Login.tsx
src/pages/admin/Overview.tsx
src/pages/admin/Settings.tsx
src/pages/public/Stubs.tsx
src/router.tsx
src/schemas/auth.ts
src/schemas/category.ts
src/schemas/feature.ts
src/services/categories.ts
src/services/features.ts
src/types/db.ts
src/vite-env.d.ts
supabase/migrations/0001_schema.sql
supabase/migrations/0002_rules_and_functions.sql
supabase/migrations/0003_rls_and_storage.sql
supabase/seed.sql
tailwind.config.js
tsconfig.json
vite.config.ts
```

## 11. Next session
Upload (use the updated project: replace its `supabase/` folder and README with the latest ones first): `PROJECT_PLAN.md`, `clothing-catalog-S1.zip`, `SUMMARY_S1.md`.
