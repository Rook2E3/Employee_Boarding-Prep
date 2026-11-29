# CPP402 Intern Portal — Implementation Documentation

## Overview

The Intern Portal is a full-stack web application built to manage the onboarding process for new interns. It supports three distinct roles — **Intern**, **HR**, and **Admin** — each with scoped access to different parts of the system. Interns read training modules and complete quizzes; HR manages intern authorization and monitors progress; Admin manages users, modules, quizzes, and system-wide settings.

---

## Tech Stack

| Layer        | Technology                             |
|--------------|----------------------------------------|
| Framework    | Next.js 16 (App Router, Server Actions) |
| Language     | TypeScript                             |
| Styling      | Tailwind CSS                           |
| Backend / DB | Supabase (PostgreSQL + Auth)           |
| ORM / Client | Supabase JS SDK (`@supabase/ssr`)      |
| Deployment   | Local (`npm run dev` / `npm run start`) |

---

## Project Structure

```
intern-portal/
├── app/
│   ├── page.tsx                  # Root redirect by role
│   ├── login/page.tsx            # Login page (dark glass UI)
│   ├── dashboard/page.tsx        # Intern dashboard (Server Component)
│   ├── modules/[id]/page.tsx     # Module reader + quiz
│   ├── profile/page.tsx          # Intern profile editor
│   ├── hr/page.tsx               # HR panel
│   ├── admin/page.tsx            # Admin panel
│   ├── actions/
│   │   ├── auth.ts               # login() + logout()
│   │   ├── quiz.ts               # submitQuiz()
│   │   ├── hr.ts                 # authorizeIntern() + resetInternQuiz()
│   │   ├── admin.ts              # CRUD: modules, quizzes, users
│   │   └── profile.ts            # updateProfile()
│   ├── error.tsx
│   ├── global-error.tsx
│   └── not-found.tsx
├── components/
│   ├── Navbar.tsx
│   ├── QuizSection.tsx
│   ├── TakeQuizButton.tsx
│   ├── QuizResetPanel.tsx
│   ├── ModuleManager.tsx
│   ├── HrInternTable.tsx
│   ├── AdminPanelClient.tsx
│   └── ProfileForm.tsx
├── lib/
│   ├── supabase/
│   │   ├── client.ts             # Browser client
│   │   ├── server.ts             # Server-side client (cookies)
│   │   └── admin.ts              # Service role client (bypasses RLS)
│   ├── errors.ts
│   ├── action-response.ts
│   └── quiz-attempts.ts
├── supabase/
│   ├── schema.sql
│   ├── seed_users.sql
│   ├── seed_modules.sql
│   └── fix_permissions.sql
├── proxy.ts                      # Next.js 16 route protection (renamed from middleware.ts)
└── .env.local
```

---

## Environment Variables

Create a `.env.local` file at the project root with the following:

```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project-ref.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-supabase-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-supabase-service-role-key
```

> **Note:** `SUPABASE_SERVICE_ROLE_KEY` is used exclusively on the server side (admin client). It must never be exposed to the browser.

---

## Database Schema

### Tables

#### `profiles`
Stores per-user metadata linked to Supabase Auth via `id` (UUID).

| Column          | Type                             | Notes                              |
|-----------------|----------------------------------|------------------------------------|
| `id`            | `uuid` (PK)                      | References `auth.users.id`         |
| `full_name`     | `text`                           | Editable by intern via profile page|
| `email`         | `text`                           | Set on user creation               |
| `user_role`     | `enum (intern, hr, admin)`       | Default: `intern`                  |
| `is_authorized` | `boolean`                        | Default: `false`; set by HR        |
| `created_at`    | `timestamptz`                    | Auto-set                           |

#### `modules`
Training content units.

| Column        | Type      | Notes                   |
|---------------|-----------|-------------------------|
| `id`          | `uuid` PK |                         |
| `title`       | `text`    |                         |
| `content`     | `text`    | Full article body       |
| `order_index` | `int`     | Display sort order      |
| `created_at`  | `timestamptz` |                     |

#### `quizzes`
Multiple-choice questions linked to modules.

| Column           | Type      | Notes                              |
|------------------|-----------|------------------------------------|
| `id`             | `uuid` PK |                                    |
| `module_id`      | `uuid` FK | References `modules.id`            |
| `question`       | `text`    |                                    |
| `options`        | `jsonb`   | Array of option strings            |
| `correct_answer` | `text`    | Must match one element in `options`|
| `created_at`     | `timestamptz` |                                |

#### `submissions`
Records each intern's quiz attempt.

| Column        | Type      | Notes                               |
|---------------|-----------|-------------------------------------|
| `id`          | `uuid` PK |                                     |
| `user_id`     | `uuid` FK | References `auth.users.id`          |
| `module_id`   | `uuid` FK | References `modules.id`             |
| `answers`     | `jsonb`   | Map of `quiz_id → chosen answer`    |
| `score`       | `int`     | Number of correct answers           |
| `submitted_at`| `timestamptz` |                                 |

#### `progress`
Tracks module read/completion state per intern.

| Column        | Type      | Notes                               |
|---------------|-----------|-------------------------------------|
| `id`          | `uuid` PK |                                     |
| `user_id`     | `uuid` FK |                                     |
| `module_id`   | `uuid` FK |                                     |
| `completed`   | `boolean` | Set to `true` after quiz submission |
| `updated_at`  | `timestamptz` |                                 |

---

## Row-Level Security (RLS)

RLS is enabled on all tables. A `SECURITY DEFINER` function is used to avoid infinite recursion that would occur when a policy on `profiles` queries `profiles` itself.

```sql
CREATE OR REPLACE FUNCTION public.current_user_role()
RETURNS text
LANGUAGE sql
STABLE
SECURITY DEFINER
AS $$
  SELECT user_role::text FROM public.profiles WHERE id = auth.uid();
$$;
```

Policies are built on top of this function. For example:

- Interns can only `SELECT` their own profile row.
- HR can `SELECT` all profiles, `UPDATE` the `is_authorized` field.
- Admin has full access to all tables.
- The admin client (service role) bypasses RLS entirely for user creation and deletion.

Permissions are explicitly granted:

```sql
GRANT ALL ON public.profiles TO authenticated;
GRANT ALL ON public.profiles TO service_role;
-- (repeated for modules, quizzes, submissions, progress)
```

---

## Authentication & RBAC

### Login Flow

1. User submits email + password to `login()` Server Action (`app/actions/auth.ts`).
2. `signInWithPassword()` is called via the standard Supabase server client.
3. The returned `data.user` object is used directly — the admin client performs the profile lookup to avoid stale-session timing issues before cookies are fully set.
4. Based on `user_role`, the action redirects to `/dashboard`, `/hr`, or `/admin`.

### Logout

`logout()` calls `supabase.auth.signOut()` and redirects to `/login`.

### Route Protection

`proxy.ts` (Next.js 16 equivalent of `middleware.ts`) intercepts all requests. Unauthenticated users are redirected to `/login`. Authenticated users attempting to access a route outside their role are redirected to their appropriate panel.

### RBAC Permissions Matrix

| Feature                            | Intern | HR  | Admin |
|------------------------------------|--------|-----|-------|
| View & read modules                | ✅     | ✅  | ✅    |
| Take quizzes                       | ✅     | ❌  | ❌    |
| Edit own profile (`full_name`)     | ✅     | ✅  | ✅    |
| View intern progress               | ❌     | ✅  | ✅    |
| Authorize / revoke interns         | ❌     | ✅  | ✅    |
| Reset intern quiz                  | ❌     | ✅  | ✅    |
| Create / edit / delete modules     | ❌     | ❌  | ✅    |
| Add / delete quiz questions        | ❌     | ❌  | ✅    |
| Create users with role             | ❌     | ❌  | ✅    |
| Change user roles                  | ❌     | ❌  | ✅    |
| Delete user profiles               | ❌     | ❌  | ✅    |

---

## Intern Workflow

1. **Login** — Intern logs in with credentials. If `is_authorized = false`, they see a pending authorization message.
2. **Dashboard** — Lists all available modules with completion status.
3. **Module Page** — Intern reads the full module content. The quiz section is locked behind a **"Take Quiz"** button. Clicking it reveals the questions.
4. **Quiz Rules:**
   - Each quiz can only be submitted **once per intern**.
   - If the intern has already submitted, the quiz is locked and shows their previous result.
   - After submission, each question shows whether the intern's answer was correct. If incorrect, the **correct answer is revealed**.
5. **Profile Page** — Intern can update their `full_name`. Email and role are read-only.

---

## HR Panel

Accessible at `/hr`. Features:

- **Intern Progress Table** — View all intern accounts, their `is_authorized` status, and completed module count.
- **Authorize / Revoke** — Toggle `is_authorized` for any intern via `authorizeIntern()`.
- **Quiz Reset** — Reset a specific intern's quiz submission for a chosen module via `resetInternQuiz()`. This deletes the submission record and marks progress as incomplete, allowing the intern to retake the quiz.

---

## Admin Panel

Accessible at `/admin`. Tabbed interface with the following sections:

### User Management
- View all users with their role and email.
- **Change Role** — Promote or demote any user between `intern`, `hr`, and `admin`.
- **Delete Profile** — Permanently remove a user's profile from the system (Supabase Auth user record is also deleted via the admin client).

### Module Manager
- **Create Module** — Add a new module with a title, content body, and display order.
- **Edit Module** — Update any existing module's title, content, or order.
- **Delete Module** — Permanently delete a module and all associated quizzes and submissions.

### Quiz Manager
- **Add Question** — Attach a multiple-choice question to any module, specifying options and the correct answer.
- **Delete Question** — Remove an individual quiz question.

### Quiz Reset (Admin)
- Same capability as the HR panel: reset any intern's quiz for any module.

### System Settings
- **Create User with Role** — Admin can register a new user by providing an email, password, and role (`intern`, `hr`, or `admin`) in a single form. The user is created via the Supabase Admin Auth API and their profile row is inserted automatically.

---

## Seeded Data

### Modules

| # | Title                                   |
|---|-----------------------------------------|
| 1 | Corporate Culture & Communication       |
| 2 | Cybersecurity & Social Engineering Awareness |
| 3 | Time Management & Agile Methodologies   |
| 4 | Data Privacy & Professional Ethics      |

Each module has **4 multiple-choice quiz questions** (16 total). Questions are designed to test both direct recall and comprehension.

---

## Error Handling

- `app/error.tsx` — Catches runtime errors within the app layout and displays a recoverable error boundary.
- `app/global-error.tsx` — Catches errors in the root layout itself.
- `app/not-found.tsx` — Displays a 404 page for unmatched routes.
- Server Actions return a typed `ActionResponse` (`lib/action-response.ts`) with `{ success: boolean; message: string }` to surface user-facing errors without throwing unhandled exceptions.

---

## Setup Instructions

### Prerequisites

- Node.js 18+
- A Supabase project with the schema applied

### Steps

```bash
# 1. Navigate to the project
cd intern-portal

# 2. Install dependencies
npm install

# 3. Create environment file
# (populate with Supabase URL and keys as shown above)
cp .env.example .env.local

# 4. Apply database schema
# Run supabase/schema.sql in the Supabase SQL editor

# 5. Apply RLS and permissions fix
# Run supabase/fix_permissions.sql in the Supabase SQL editor

# 6. Seed test users
# Run supabase/seed_users.sql in the Supabase SQL editor

# 7. Seed modules and quizzes
# Run supabase/seed_modules.sql in the Supabase SQL editor

# 8. Start development server
npm run dev

# 9. Build for production
npm run build
npm run start
```

---

## Test Accounts

All test accounts use the password: **`Password123!`**

| Email                  | Role   | Notes                              |
|------------------------|--------|------------------------------------|
| `intern1@company.com`  | Intern | Pre-authorized                     |
| `intern2@company.com`  | Intern | Pre-authorized                     |
| `hr@company.com`       | HR     | Full HR panel access               |
| `admin@company.com`    | Admin  | Full admin panel access            |

---

## Known Implementation Notes

### Next.js 16 Compatibility

- Route middleware must be placed in `proxy.ts`, not `middleware.ts`.
- `useSearchParams()` requires a `<Suspense>` boundary wrapper or the build will fail with a prerender error.
- Experimental flags `cacheComponents` and `partialPrefetching` are removed from `next.config.ts` to prevent prerender blocking.

### Supabase Session Timing

After `signInWithPassword()`, calling `supabase.auth.getUser()` in the same Server Action can return stale session data before the response cookie is committed. The login action reads user data directly from `data.user` returned by the sign-in call and uses the service-role admin client for the follow-up profile lookup.

### RLS Infinite Recursion

Policies that query the `profiles` table from within a `profiles` policy caused PostgreSQL to recurse infinitely. This is resolved by the `current_user_role()` SECURITY DEFINER function, which runs with elevated privileges outside the RLS check cycle.

### One-Attempt Quiz Enforcement

Quiz submission is enforced server-side in `submitQuiz()` (`app/actions/quiz.ts`). Before grading, the action checks for an existing `submissions` row for the given `(user_id, module_id)` pair. If one exists, the submission is rejected. This prevents repeated attempts even if the client-side lock is bypassed.
