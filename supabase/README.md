# Backend setup (Supabase)

Unwrap uses Supabase for logins, saved experiences, public share links and photo storage.
You only need to do this once.

## 1. Create the project
1. Go to https://supabase.com, create a project, and wait for it to finish starting.
2. **Project Settings → API**: copy the **Project URL** and the **anon / publishable key**.

## 2. Add the keys to the app
```bash
cp .env.example .env.local
# then paste the two values into .env.local
```
On Vercel, add the same two variables under **Settings → Environment Variables**.

## 3. Create the tables, security rules and photo bucket
**SQL Editor → New query**, paste the whole of [`schema.sql`](./schema.sql), and press **Run**.
It is safe to run again later.

## 4. Allow your site URLs for login emails
**Authentication → URL Configuration**
- **Site URL**: your production URL (for local work: `http://localhost:3000`)
- **Redirect URLs**: add `http://localhost:3000/auth/callback` and `https://YOUR-DOMAIN/auth/callback`

Without this, the link in the confirmation email won't bring people back to the app.
(To skip email confirmation while testing: **Authentication → Providers → Email → turn off "Confirm email"**.)

## 5. Run it
```bash
npm install
npm run dev
```
Open http://localhost:3000/login, create an account, then start a Birthday experience.

## How it fits together
| Piece | Where |
| --- | --- |
| Login / sign-up / sign-out | `app/login`, `app/auth`, `components/auth` |
| Keeps people signed in and protects `/dashboard`, `/create`, `/edit` | `proxy.ts`, `lib/supabase/session.ts` |
| Save, publish, unpublish, delete | `app/actions/experiences.ts` |
| Checks what the browser sends before saving | `lib/data/validate.ts` |
| Reading experiences | `lib/data/experiences.ts` |
| Public share page | `app/e/[slug]` |
| Editing a saved draft | `app/edit/[id]` |
| Photo upload (compress + Storage) | `lib/photos.ts`, `PhotoField` in `components/experience/ui.tsx` |

## Privacy model
- Row level security means people can only read and change **their own** experiences.
- Nobody can list or browse experiences. A published one can only be opened by someone who has its link
  (`/e/<random-slug>`), through the `get_published_experience` function.
- Photos are in a public bucket under unguessable file names. Anyone with a photo's direct URL can open it.
- Editing a published experience updates the live link right away.
- Deleting an experience also deletes its photos. Photos removed while editing are deleted straight away.

## Free plan, credits and premium pages
Run these two files in the SQL Editor, in this order (each once, safe to re-run):

1. [`freemium.sql`](./freemium.sql): credits, monthly plan, premium page types, the 3-live-gift limit,
   link expiry, and the `publish_experience`, `unlock_page`, `keep_forever` and `public_experience_status` functions.
2. [`freemium-guard.sql`](./freemium-guard.sql): adds `unpublish_experience` and stops signed-in users from editing the
   paid columns directly (status, link, expiry, kept_forever, event date) or putting a locked premium page on a live gift.

**Run the guard before using the app version that calls these functions**, and don't run it with an older app
version, because the older Publish button wrote those columns directly and would be blocked.

How the app uses it
- Publish calls `publish_experience`. Errors like `limit_reached` and `premium_locked` become friendly messages.
- A premium page (Wrapped) shows a lock in the page list. Publishing a gift that uses it opens an "Unlock" dialog.
- Free links end a week after the event date (taken from the countdown page). Ended links show "This gift has ended".
- Free gifts show a small "Made with Unwrap" footer.
- To try it out, add credits by hand (see the bottom of `freemium.sql`). There's no payment flow yet.
