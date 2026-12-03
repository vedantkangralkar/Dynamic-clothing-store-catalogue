# PROJECT_PLAN.md — Clothing Store Catalog + Admin Dashboard

> **READ THIS FIRST (instructions to Claude)**
> You are picking up a project from this file alone. Do not ask for clarification on anything already decided here. Do not re-plan or propose alternatives to the stack. Read the whole file, check "Which session am I in?", and begin work immediately.
> Only ask the user a question if you are truly blocked and no sensible default exists. Otherwise make the decision, note it in the summary, and move on.

---

## 0. Which session am I in?

| If the user sent… | Then you are in… | Do this |
|---|---|---|
| Only this file | **Session 1** | Go to section 8 → Session 1 and start building |
| This file + project zip + `SUMMARY_S1.md` | **Session 2** | Read the summary, unzip, verify it builds, continue with Session 2 tasks |
| This file + project zip + `SUMMARY_S2.md` | **Session 3** | Same as above, continue with Session 3 tasks |

If the zip or summary is missing in Session 2+, tell the user exactly which file is missing (see section 10) and stop.

---

## 1. Product definition

A **catalog-only** website for a physical clothing store. No cart, no checkout, no orders, no customer accounts, no payments.

- **Public site:** visitors browse clothing by category, filter by features, search, view item details with images, and contact the store (phone / WhatsApp / directions).
- **Admin dashboard:** a single secured area where the store admin logs in and performs full CRUD on **categories**, **category features**, and **items** (with image upload).

### Core business rules (non-negotiable)
1. **An item must belong to a category.** No category → no item. Item form must block saving without a category.
2. If no categories exist, the item form/empty state shows a prominent **"Create category"** button. The item form also has an inline **"+ Create category"** option inside the category picker.
3. Categories are a tree (max depth 3), e.g. `Shirt → Plain Shirt`, `Shirt → Checks Shirt`, `Pant`, `Suit`.
4. Items can only be assigned to **leaf categories** (categories with no children).
5. Each category defines its own **features** (e.g. Sleeve: Long / Sleeveless, Fit, Fabric, Color, Size). Admin can add, edit, reorder and remove features **when creating a category and at any later time**. Children inherit their ancestors' features.
6. Admin can upload multiple images per item (one marked primary).

---

## 2. Decided tech stack (do not change)

| Concern | Choice | Why |
|---|---|---|
| Frontend | **React 18 + Vite + TypeScript** | Requested; TS reduces bugs across sessions |
| Styling | **Tailwind CSS v3.4** + `lucide-react` icons + `@fontsource-variable/inter` | Modern, fast, stable |
| Routing | `react-router-dom` v6 | Standard |
| Data fetching | `@tanstack/react-query` | Caching, loading/error states |
| Forms/validation | `react-hook-form` + `zod` + `@hookform/resolvers` | Safe input validation |
| Toasts | `sonner` | Simple |
| Image handling | `browser-image-compression` | Resize/convert to WebP before upload |
| Backend | **Supabase** (Postgres + Auth + Storage + Row Level Security) | Secure with no custom server; fewest sessions; free tier fine |
| Hosting | Vercel or Netlify (static) | Security headers via config file |

**No custom Node server.** Security is enforced in the database through RLS, not only in the UI.

---

## 3. Data model (Postgres / Supabase)

Write all of this as migration SQL in `supabase/migrations/`. Use `uuid` PKs (`gen_random_uuid()`), `created_at`/`updated_at` timestamps.

### `admins`
`user_id uuid PK → auth.users(id)`. Only users listed here are admins.
Helper: `public.is_admin()` — `SECURITY DEFINER`, `STABLE`, returns `exists(select 1 from admins where user_id = auth.uid())`.

### `categories`
`id, parent_id (nullable → categories.id), name, slug (unique), description, sort_order, is_active`
- Constraint: depth ≤ 3 (trigger).
- Trigger: cannot add a child to a category that already has items.
- Delete policy: `ON DELETE RESTRICT` for children and items. UI shows a clear message ("Move or delete the N items / subcategories first").

### `category_features`
`id, category_id → categories ON DELETE CASCADE, name, key (slug, stable), type, options text[], is_required, show_in_filter, sort_order`
- `type` ∈ `select | multiselect | text | number | boolean`
- `options` used for `select`/`multiselect` (e.g. `{Long,Sleeveless}`).
- **Effective features of a category = own features + all ancestors' features** (resolve with a SQL function `get_effective_features(category_id)` or in the app).

### `items`
`id, category_id → categories (NOT NULL, ON DELETE RESTRICT), name, slug (unique), description, price numeric (nullable — "price on request" allowed), currency default 'INR', feature_values jsonb default '{}', status ('draft' | 'published'), is_featured bool, sort_order`
- Trigger: `category_id` must reference a leaf category.
- `feature_values` is keyed by the feature's `key`, e.g. `{"sleeve":"Long","fit":"Slim","color":["Blue","White"]}`.
- Validate `feature_values` against the effective features in the app (zod, generated dynamically). Optionally add a DB check function in Session 3.
- Deleting a feature option / feature that is in use by items → app must warn with the count and require confirmation (values are then stripped).

### `item_images`
`id, item_id → items ON DELETE CASCADE, path (storage path), alt, sort_order, is_primary`
- At most one primary per item (partial unique index).
- Max 8 images per item (enforce in app + trigger).

### Storage
Bucket `catalog-images`: **public read**, **write/delete only if `is_admin()`**. Bucket-level limits: 5 MB per file, MIME allowlist `image/jpeg, image/png, image/webp`. Path format: `items/{item_id}/{uuid}.webp`.

### API grants (required)
Supabase projects created after May 2026 no longer expose `public` tables to the Data API automatically. Without explicit `GRANT`s, every request fails with `permission denied for table …` (Postgres code 42501), **before** RLS is even checked. So the migrations must contain explicit grants:
- `anon`: `SELECT` only, on `categories`, `category_features`, `items`, `item_images`, `store_settings`.
- `authenticated`: `SELECT/INSERT/UPDATE/DELETE` on `categories`, `category_features`, `items`, `item_images`; `SELECT, UPDATE` on `store_settings`; `SELECT` on `admins`. Writes are still limited to admins by RLS.
- `GRANT USAGE ON SCHEMA public TO anon, authenticated`.
- **Any new table or view added in a later session must get its own grants and RLS policies in a new numbered migration.** Grants live in `supabase/migrations/0003_rls_and_storage.sql` for the base model.

### RLS policies
- `categories`, `category_features`: `SELECT` for everyone (anon) ; `INSERT/UPDATE/DELETE` only `is_admin()`.
- `items`, `item_images`: public `SELECT` only where `status = 'published'` (for images, via the parent item); admins can see and write everything.
- `admins`: no public access at all; readable only by the user for their own row.
- RLS **enabled on every table**. No table without policies.

---

## 4. Security requirements ("secured enough")

Implement all of these; list each as done/not done in the summary.

**Auth & access**
- Supabase email + password login for admin. **Disable public sign-ups** in Supabase dashboard (instruction in README). Admin user is created manually in the dashboard and inserted into `admins`.
- Frontend route guard on `/admin/*` is **UX only**; real protection = RLS + `is_admin()`.
- Check `is_admin()` after login; if the user is authenticated but not an admin, sign out and show a generic "Access denied".
- Generic login error message (no "email not found" vs "wrong password" distinction). Client-side login attempt cooldown after 5 failures (Supabase also rate-limits).
- Session idle timeout (e.g. 30 min inactivity → sign out). Logout button always visible.

**Supabase project settings (set when creating the project)**
- Data API: **enabled**.
- "Grant API access to new tables automatically": **off** (grants are explicit in migrations, least privilege).
- "Enable RLS on new tables automatically": **on** (safety net).
- Public sign-ups: **off**. Optional: MFA on the admin account.

**Data & input**
- Only the Supabase **anon key** is ever in the frontend. **Never** ship the service-role key. `.env` is git-ignored; ship `.env.example` only.
- All inputs validated with zod (lengths, formats, numeric ranges). Slugs generated server-safe (lowercase, a-z0-9-).
- Never use `dangerouslySetInnerHTML`. Render text as text.
- Image upload: validate MIME and size client-side, re-encode through canvas/compression (strips EXIF/metadata, forces WebP), random filenames (never the user's filename).

**Deployment hardening**
- Provide `vercel.json` **or** `netlify.toml` with: `Content-Security-Policy` (script/style/img/connect restricted to self + Supabase project origin), `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY` (or CSP `frame-ancestors 'none'`), `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy`, HSTS.
- Admin routes: `<meta name="robots" content="noindex">` and excluded in `robots.txt`.
- Run `npm audit` and note results. Pin dependency versions (commit lockfile).
- Optional (recommend in README): enable Supabase MFA for the admin account.

---

## 5. Feature specification

### 5.1 Admin dashboard (`/admin`)
- **Login** `/admin/login`
- **Overview** `/admin`: counts (categories, items, drafts), recent items, quick actions (Create category, Add item).
- **Categories** `/admin/categories`
  - Tree/list view with item counts; create / edit / delete / reorder; toggle active.
  - **Category form** (drawer or page): name, slug (auto), parent (optional), description, and a **Features builder**:
    - Add feature → name, type, options (chip input for select/multiselect), required toggle, "use as filter" toggle.
    - Drag or arrow-button reorder, edit, remove.
    - Preset quick-add chips for common features (Size, Color, Fabric, Fit, Sleeve: Long/Sleeveless, Pattern). Admin can still add custom ones.
    - Shows inherited features from the parent (read-only, labelled "Inherited from Shirt").
  - Seed script/SQL (optional, clearly separated from migrations) with example: Shirt → Plain Shirt / Checks Shirt with Sleeve feature; Pant; Suit.
- **Items** `/admin/items`
  - Table/grid with thumbnail, name, category, status, price; search; filter by category/status; pagination.
  - Create / edit / delete (with confirm dialog), duplicate item, quick toggle publish/draft and featured.
  - **Item form:** category picker (grouped tree, leaf-only selectable, with inline "+ Create category"); on category selection the form **dynamically renders that category's effective features**; name, description, price, status; **multi-image uploader** (drag & drop, preview, progress, reorder, set primary, delete, alt text).
  - Hard guard: save disabled until a valid category is chosen. If zero categories exist, the page shows an empty state with a **Create category** button instead of the form.
- **Settings** `/admin/settings` (Session 3): store name, phone, WhatsApp number, address, Google Maps link, opening hours — stored in a `store_settings` single-row table (public read, admin write).

### 5.2 Public site
- `/` Home: hero, featured items, category tiles, store info strip.
- `/shop` and `/c/:categorySlug`: grid of items with breadcrumb, **dynamic filters** generated from the category's `show_in_filter` features, search, sort (newest / price), URL-synced filters.
- `/item/:slug`: image gallery (zoom/swipe), details, features table, price or "Price on request", CTAs: **Call**, **WhatsApp enquiry** (pre-filled message with item name + link), **Get directions**.
- `/about` / `/contact`: store info, map link, hours.
- 404 page, loading skeletons, empty states, error states.

### 5.3 Design direction ("modern")
- Clean, editorial, lots of whitespace. Neutral palette (stone/zinc) + **one** accent color; defined as CSS variables/Tailwind tokens in one place so it can be rethemed.
- Inter variable font; large confident headings; rounded-xl cards, subtle shadows, smooth hover/focus transitions (CSS or `framer-motion` only if it earns its weight).
- Fully responsive (mobile-first). Admin works on tablet at minimum.
- Accessible: semantic HTML, focus rings, labels, alt text, keyboard-usable dialogs, WCAG AA contrast.
- Image performance: lazy-load, fixed aspect ratios (no layout shift), `srcset`-style sizing via compressed uploads.

---

## 6. Folder structure (target)

```
/
├─ PROJECT_PLAN.md            (this file, keep unchanged)
├─ README.md                  (setup + deploy + security checklist)
├─ .env.example
├─ vercel.json | netlify.toml
├─ supabase/
│  ├─ migrations/             (numbered .sql files)
│  └─ seed.sql                (optional sample data)
├─ public/ (robots.txt, favicon)
└─ src/
   ├─ main.tsx, App.tsx, router.tsx
   ├─ lib/ (supabase.ts, queryClient.ts, utils.ts, slug.ts, env.ts)
   ├─ types/ (db.ts)
   ├─ schemas/ (zod: category, feature, item, auth)
   ├─ hooks/ (useAuth, useCategories, useItems, useIdleLogout…)
   ├─ services/ (categories.ts, features.ts, items.ts, images.ts, settings.ts)
   ├─ components/
   │  ├─ ui/ (Button, Input, Select, Dialog, Drawer, Badge, Skeleton, EmptyState, ConfirmDialog…)
   │  ├─ admin/ (Sidebar, Topbar, CategoryForm, FeatureBuilder, ItemForm, ImageUploader, DataTable…)
   │  └─ public/ (Header, Footer, ItemCard, FilterPanel, Gallery, CategoryTile…)
   └─ pages/
      ├─ admin/ (Login, Overview, Categories, Items, ItemEdit, Settings)
      └─ public/ (Home, Shop, Item, Contact, NotFound)
```

All Supabase calls go through `src/services/*` — never directly inside components.

---

## 7. Working rules for Claude (every session)

1. **Work in the sandbox** at `/home/claude/clothing-catalog`. Create real files; do not paste huge code blocks into chat.
2. **Verify before delivering:** run `npm install`, `npx tsc --noEmit`, `npm run lint` (if configured), and `npm run build`. Fix all errors. State results honestly in the summary. You cannot reach the user's Supabase project, so say clearly what could not be tested live.
3. **Follow the stack and rules above.** Where this plan is silent, pick the simplest option consistent with it and log it under "Decisions made" in the summary.
4. **Build in small, complete increments** (finish each task fully, with loading/empty/error states) rather than many half-done ones.
5. **Do not leave placeholders** like `// TODO implement` in delivered code unless listed in "Known gaps" in the summary.
6. **Never** include real secrets. Use `.env.example`.
7. **Context budgeting:** if the session is running long, finish the current task cleanly, skip to the end-of-session deliverables, and move unfinished tasks into "Remaining" in the summary. A clean handoff is better than a broken last file.
8. Keep this `PROJECT_PLAN.md` unchanged unless the user asks for a change. Progress is tracked in the summary files, referencing task IDs below. (Revision 2: added the "API grants" section, Supabase project settings and rules 10–11 after a real `permission denied` failure in Session 1.)
9. Keep chat replies short while working; the detailed record belongs in the summary file.
10. **Every new table, view or function needs explicit grants and RLS policies** in a numbered migration (see "API grants"). Never rely on Supabase default privileges. Prefer `GRANT` to the minimum roles needed.
11. If the user pastes an error or screenshot, diagnose from the exact message first. Search the web for current Supabase behaviour (defaults, key names, settings) rather than assuming, because the platform changes often.

---

## 8. Session roadmap (3 sessions)

### Session 1 — Foundation, backend, auth, categories & features
| ID | Task |
|---|---|
| S1-01 | Scaffold Vite + React + TS, install all dependencies, Tailwind config, design tokens, fonts, ESLint, path aliases |
| S1-02 | UI kit: Button, Input, Textarea, Select, Dialog, Drawer, Badge, Skeleton, EmptyState, ConfirmDialog, Toaster |
| S1-03 | Supabase migrations: all tables, triggers, indexes, `is_admin()`, RLS policies, storage bucket + policies (complete SQL for the **whole** model incl. `items`, `item_images`, `store_settings`, so Session 2 needs no schema work) |
| S1-04 | `lib/supabase.ts`, env validation, typed DB types, query client |
| S1-05 | Auth: login page, `useAuth`, admin check, route guard, logout, idle timeout, login cooldown |
| S1-06 | Admin layout: sidebar, topbar, responsive shell, overview page (real counts) |
| S1-07 | **Categories CRUD** with tree view, parent selection, depth/leaf rules, delete-blocking messages, reorder |
| S1-08 | **Features builder** (add/edit/reorder/remove, types, options chips, presets, inherited display) wired into the category form |
| S1-09 | Router with all routes (public pages as stubs with a basic header/footer) |
| S1-10 | `README.md` (Supabase setup step by step: create project, run migrations, create admin user, insert into `admins`, disable signups, create bucket if needed, env vars, run locally) |
| S1-11 | `seed.sql` sample data (Shirt → Plain/Checks with Sleeve feature, Pant, Suit) |
| S1-12 | Verify (tsc, lint, build), write handoff files (section 9) |

### Session 2 — Items, image upload, public catalog
| ID | Task |
|---|---|
| S2-01 | Verify the project builds; review `SUMMARY_S1.md` known gaps; fix anything broken first |
| S2-02 | Items service + hooks; dynamic zod schema built from effective features |
| S2-03 | Items list page (search, filters, pagination, quick publish/featured toggles) |
| S2-04 | Item form with category picker (leaf-only, inline "+ Create category", empty-state guard), dynamic feature fields |
| S2-05 | Image uploader: compress → WebP, validate, upload to storage, reorder, primary, delete, progress; cleanup of storage objects on item/image delete |
| S2-06 | Item edit/delete/duplicate flows with confirmations |
| S2-07 | Public site: Home, Shop/Category pages with dynamic filters + search + sort + URL-synced state |
| S2-08 | Public Item detail page: gallery, features table, Call / WhatsApp / Directions CTAs (config from env until settings page exists) |
| S2-09 | Skeletons, empty and error states everywhere; responsive pass |
| S2-10 | Verify, update README if needed, write handoff files |

### Session 3 — Settings, hardening, polish, deploy
| ID | Task |
|---|---|
| S3-01 | Verify build; fix carry-over issues from `SUMMARY_S2.md` |
| S3-02 | Store settings admin page + public use of settings (header/footer/contact/CTAs) |
| S3-03 | Security hardening pass: audit every RLS policy against section 4, CSP/headers config file, `robots.txt`, noindex on admin, `npm audit`, review for secrets, optional DB check for `feature_values` |
| S3-04 | SEO: titles/meta/Open Graph per page, sitemap approach, semantic markup |
| S3-05 | Performance: code-split admin routes, lazy images, bundle check |
| S3-06 | Accessibility + UI polish pass (focus states, contrast, motion-reduce, keyboard dialogs) |
| S3-07 | Final QA checklist (below), deployment guide (Vercel/Netlify + Supabase production settings), final README |
| S3-08 | Final handoff: `SUMMARY_S3.md` + commit file |

### Final QA checklist (Session 3)
- [ ] Migrations run cleanly in order on a brand-new project with the Supabase settings above (no `permission denied` errors)
- [ ] Anonymous API read of `items` returns published rows only; anonymous insert fails
- [ ] Cannot create an item without a category; empty-state "Create category" works
- [ ] Cannot assign item to a non-leaf category
- [ ] Cannot delete a category with items/children (clear message)
- [ ] Adding a feature to a category shows up in item form and public filters
- [ ] Non-admin / logged-out user cannot write anything (test via Supabase client in console)
- [ ] Draft items invisible on the public site and via anon API
- [ ] Upload rejects wrong type / oversize; images are WebP with random names
- [ ] Public sign-up disabled
- [ ] Security headers present on deployed site
- [ ] Mobile layouts checked (public + admin)

---

## 9. End-of-session deliverables (MANDATORY every session)

When the session's task list is done (or context is running low), produce **all** of these in `/mnt/user-data/outputs/` and present them to the user:

### 9.1 `SUMMARY_S{n}.md`
Must contain, in this order:
1. **Status table:** every task ID of this session → ✅ Done / ⚠️ Partial / ❌ Not done (with one-line note)
2. **Changes made:** list of files created/modified/deleted grouped by area (a changelog)
3. **Decisions made:** anything chosen that the plan didn't specify
4. **Schema notes:** tables/policies/functions that exist now and where the SQL is
5. **Security checklist status:** each item from section 4 → done / not done
6. **Verification results:** tsc / lint / build outcomes, and what could **not** be tested (e.g., live Supabase)
7. **Known gaps / bugs**
8. **Remaining tasks** (carry-over + next session's list)
9. **Manual steps the user must do** (e.g., run migration, create admin user, set env vars)
10. **File tree** of the project (excluding `node_modules`)
11. **Next-session instructions:** exactly which files the user should upload (section 10)

### 9.2 `COMMIT_S{n}.txt` — separate file, NOT part of the summary or plan
Contains ready-to-paste CLI lines only:
- For Session 1, include first-time setup: `git init`, `git add .`, `git commit -m "<message>"`, and a commented line for adding a remote and pushing.
- For later sessions: `git add .` and `git commit -m "<message>"`.
- Use Conventional Commits, one concise subject line (≤ 72 chars) plus an optional short body via a second `-m`. Example style: `feat(admin): add category CRUD and feature builder`.

### 9.3 Project zip: `clothing-catalog-S{n}.zip`
- The whole project **excluding** `node_modules`, `dist`, `.env` (and any real secrets). Include `.env.example`, `package-lock.json`, and the `supabase/` folder.
- Verify the zip lists correctly before presenting.

### 9.4 Final chat message
Short: what was completed, what the user must do manually, and what to upload next session. Do not repeat the whole summary.

---

## 10. What the user uploads at the start of each session

| Session | Upload |
|---|---|
| **1** | `PROJECT_PLAN.md` only |
| **2** | `PROJECT_PLAN.md` + `clothing-catalog-S1.zip` + `SUMMARY_S1.md` |
| **3** | `PROJECT_PLAN.md` + `clothing-catalog-S2.zip` + `SUMMARY_S2.md` |

Also helpful (only if there were problems): the exact error text or a screenshot, and which step it happened at.
**Never upload** `.env`, service-role keys, or passwords. Only `.env.example` goes in the zip.

The `COMMIT_S{n}.txt` file is for the user's terminal only and is not uploaded.

---

## 11. Start-of-session checklist for Claude (Sessions 2+)

1. Read this plan, then the latest `SUMMARY_S{n}.md` fully.
2. Unzip to `/home/claude/clothing-catalog`; run `npm install` and `npm run build`; fix breakage first.
3. Confirm manual steps from the summary (migrations/admin user/Supabase project settings) are assumed done unless the user reports otherwise. The user may have created a fresh database from the migrations in `supabase/`, so they must stay runnable in order on an empty project.
4. Continue with the next session's task table, honouring "Remaining" items from the summary first.
5. Do not refactor stable code without a reason logged in the summary.

---

*End of plan. Session 1 begins at task S1-01.*
