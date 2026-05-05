# AnonRooms 🌑

Anonymous, pseudonymous real-time chat rooms. No signup. No tracking. No fluff.

---

## Stack

- **Frontend**: Next.js 14 (App Router) + Tailwind CSS
- **Backend**: Supabase (PostgreSQL + Realtime)
- **Deployment**: Vercel

---

## Setup Guide

### 1. Create a Supabase Project

1. Go to [supabase.com](https://supabase.com) and create a new project.
2. Wait for it to provision (~2 minutes).

### 2. Run the Database Schema

1. In your Supabase dashboard, go to **SQL Editor**.
2. Open `supabase/schema.sql` from this project.
3. Paste the entire contents and click **Run**.
4. This creates all tables, indexes, RLS policies, the global room, and the helper function.

### 3. Enable Realtime

1. In Supabase dashboard → **Database** → **Replication**.
2. Ensure `messages` and `boards` tables have **Realtime** enabled.
   _(The schema SQL already runs `ALTER PUBLICATION supabase_realtime ADD TABLE ...` but double-check here.)_

### 4. (Optional) Enable Message Expiry via pg_cron

1. In Supabase dashboard → **Database** → **Extensions** → enable **pg_cron**.
2. In the SQL Editor, run:
```sql
select cron.schedule(
  'delete-expired-messages',
  '*/5 * * * *',
  $$ delete from public.messages where expires_at < now() $$
);
```
This cleans up expired messages every 5 minutes.

### 5. Set Environment Variables

Copy `.env.local.example` to `.env.local` and fill in:

```bash
cp .env.local.example .env.local
```

```env
NEXT_PUBLIC_SUPABASE_URL=https://yourproject.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_service_role_key
```

Find these in: Supabase dashboard → **Settings** → **API**.

> ⚠️ Never commit `.env.local` to git. The service role key bypasses RLS.

### 6. Install & Run

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

---

## Admin Setup

To make a user an admin:

1. Have the user visit the site and get assigned an identity.
2. In Supabase SQL Editor, run:
```sql
UPDATE public.users
SET is_admin = true
WHERE username = 'TheirUsername';
```
3. They'll see an **Admin** button in the chat header for each board.

### Admin capabilities:
- Edit board settings (TTL, rate limit, description)
- Delete boards
- Delete messages
- Review & resolve user reports
- Manage blocked words (profanity filter)
- Ban/unban users

---

## Deployment to Vercel

1. Push to GitHub.
2. Import the repo in [vercel.com](https://vercel.com).
3. Add the three environment variables in Vercel's project settings.
4. Deploy.

---

## Identity System

- On first visit, a **64-character hex token** is generated client-side.
- `SHA-256(token)` is stored as `user_hash` in the database — the raw token never leaves the browser.
- A random username like `FrozenHeron42` is assigned.
- The token is stored in `localStorage`.
- Users can **copy/reveal** their token from the identity panel (avatar in sidebar footer).
- Users can **restore** their identity on any device by pasting their saved token.
- Users can **generate a new identity** (old one is abandoned unless token was saved).

---

## Project Structure

```
src/
  app/
    api/
      auth/route.ts          # Register / restore identity
      messages/route.ts      # Send / fetch messages
      boards/route.ts        # List / create boards
      reports/route.ts       # Submit reports
      admin/route.ts         # All admin actions
    layout.tsx
    page.tsx
    globals.css
  components/
    chat/
      Sidebar.tsx            # Board list + identity footer
      ChatPanel.tsx          # Messages + input
      MessageBubble.tsx      # Individual message
      CreateBoardModal.tsx   # New room form
      IdentityPanel.tsx      # Token management
      IdentityGate.tsx       # Fallback if identity fails
    admin/
      AdminBar.tsx           # Admin panel modal
    ui/
      LoadingScreen.tsx
  hooks/
    useBoards.ts             # Board fetching + creation
    useMessages.ts           # Messages + realtime subscription
  lib/
    supabase.ts              # Supabase clients
    identity.ts              # Token gen, hashing, storage
    identity-context.tsx     # React context for identity state
    theme-context.tsx        # Dark/light mode
    utils.ts                 # cn()
  types/
    index.ts                 # TypeScript types
supabase/
  schema.sql                 # Full DB schema
```

---

## Security Notes

- Raw tokens are **never sent to or stored on the server**.
- All server-side writes use the **service role key** via server-side API routes only.
- All user inputs are sanitized and length-limited.
- Rate limiting is enforced at the database level via a PostgreSQL function.
- RLS is enabled on all tables; anonymous reads are allowed, writes go through authenticated API routes.

---

## Customization

| Feature | Where to change |
|---|---|
| Max message length | `src/app/api/messages/route.ts` → `MAX_CONTENT_LENGTH` |
| Username word lists | `src/lib/identity.ts` → `ADJECTIVES` / `NOUNS` arrays |
| Default rate limit | `supabase/schema.sql` → global board insert |
| TTL options in UI | `src/components/chat/CreateBoardModal.tsx` → `TTL_OPTIONS` |
| Profanity filter words | Admin panel → Filter tab (or directly in `blocked_words` table) |
