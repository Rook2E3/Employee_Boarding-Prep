
# CPP400 Detailed Implementation Plan: Intern Readiness Portal

**Architecture:** Monolith (Next.js Full-Stack)
**Frontend Design Reference:** `/design` folder
**Proposal Reference:** Chapter 3 (System Analysis) & Chapter 4 (System Design)

---

## Phase 1: Project Initialization & Database Architecture
**Goal:** Setup the Next.js monolith and create the database tables and relationships (ERD) exactly as designed in the proposal.

**1.1 Tech Stack Initialization**
*   Run `npx create-next-app@latest intern-portal` (Accept defaults: TypeScript, Tailwind, App Router).
*   Install Supabase: `npm install @supabase/supabase-js @supabase/ssr`.
*   Set up `.env.local` with Supabase URL and Anon Key.

**1.2 Database Implementation (Chapter 3.5 & 4.3)**
Go to Supabase SQL Editor and run the schema to create the ERD:
*   **Table `profiles`:** `id` (UUID, references auth.users), `role` (Enum: 'intern', 'hr', 'admin'), `full_name`, `is_authorized` (Boolean, default false).
*   **Table `modules`:** `id`, `title`, `content`, `order_index`.
*   **Table `quizzes`:** `id`, `module_id` (FK), `question`, `options` (JSONB), `correct_answer`.
*   **Table `submissions`:** `id`, `user_id` (FK), `module_id` (FK), `score`, `passed` (Boolean), `created_at`.
*   **Table `progress`:** `id`, `user_id` (FK), `module_id` (FK), `status` (Enum: 'locked', 'in_progress', 'completed').

**Phase Test (Database):**
*   Open Supabase Table Editor. Verify all 5 tables exist.
*   Manually insert one row into `modules` and `quizzes` to ensure the schema accepts data.

---

## Phase 2: Authentication & RBAC (Role-Based Access Control)
**Goal:** Implement the login page and protect routes based on the 3 user roles (Chapter 4.4).

**2.1 Frontend (Login Page)**
*   Create `app/login/page.tsx` matching the `/design/login` mockup.
*   Build the form to capture email and password.

**2.2 Backend (Auth & RBAC)**
*   **Server Action (`app/actions/auth.ts`):** Create `login(formData)` that calls `supabase.auth.signInWithPassword()`.
*   **Middleware (`middleware.ts`):** Create route protection. If a user is not logged in, redirect to `/login`. If an intern tries to access `/admin`, redirect to `/dashboard`.

**Phase Test (Auth):**
*   Create a test user in Supabase Auth.
*   Try logging in with wrong credentials -> Verify the red error message appears.
*   Log in with correct credentials -> Verify redirect to dashboard.
*   Manually change the URL to `/admin` -> Verify middleware blocks access if the role is 'intern'.

---

## Phase 3: Intern Workflow (Dashboard & Modules)
**Goal:** Build the Intern Dashboard and Module learning pages, including the Automated Grading Engine (Chapter 3.5.2).

**3.1 Dashboard (Frontend & Data Fetching)**
*   Create `app/dashboard/page.tsx` matching the `/design/dashboard` mockup.
*   Use a Next.js Server Component to fetch data: Join `profiles`, `progress`, and `submissions` to calculate "Modules Completed" and "Average Score".

**3.2 Module View & Quiz (Frontend)**
*   Create `app/modules/[id]/page.tsx` matching the `/design/module` mockup.
*   Display the module content and render the quiz questions.

**3.3 Automated Grading (Backend Server Action)**
*   **Server Action (`app/actions/quiz.ts`):** Create `submitQuiz(moduleId, answers)`.
*   Logic: Fetch the correct answers from the `quizzes` table. Compare them with `answers`. Calculate `score = (correct / total) * 100`.
*   If `score >= 80`, set `passed = true`, update `progress` table to 'completed', and insert into `submissions`. Return the result to the frontend.

**Phase Test (Intern Workflow):**
*   Log in as an Intern. Verify the dashboard stats match the database numbers.
*   Open a module, complete the quiz, and hit Submit.
*   Verify the UI shows the exact "Pass" or "Fail" result based on the 80% rule.
*   Verify the `submissions` table in Supabase has a new row.

---

## Phase 4: HR & Admin Workflows (Role-Based Panels)
**Goal:** Build the HR tracking/module-editing panel, Admin content/user management pages, and personal Profile settings (Chapter 3.5.3 & 3.5.4).

**Role Permissions Matrix:**
*   **Intern:** Can access modules, take quizzes, view their **own** progress only, and edit their **own** profile (`/profile`). Cannot edit modules, cannot view other interns' progress, cannot access `/hr` or `/admin` or system settings.
*   **HR:** Can view **all** interns' progress and scores, authorize interns (`is_authorized`), and create/edit modules (`/hr`). Cannot promote users to Admin or access `/admin`.
*   **Admin:** Full access — manage all modules, quizzes, and user roles (`/admin`), plus view all progress.

**4.1 Personal Profile Settings (`/profile`)**
*   Create `app/profile/page.tsx` and `app/actions/profile.ts` (`updateProfile()`).
*   Allows any authenticated user (including Interns) to update their `full_name` only; `role` and `is_authorized` remain read-only.

**4.2 HR Dashboard**
*   Create `app/hr/page.tsx`.
*   Fetch a list of all users where `role = 'intern'` along with their progress and scores.
*   Include module management (create/edit modules) for HR.
*   **Server Action (`app/actions/hr.ts`):** Create `authorizeIntern(internId)` and module editing support.

**4.3 Admin Panel**
*   Create `app/admin/page.tsx` matching the `/design/admin` mockup.
*   Display a table of modules and users.
*   **Server Action (`app/actions/admin.ts`):** Create functions to `createModule()`, `editModule()`, `deleteModule()`, and `updateUserRole()`.

**Phase Test (HR & Admin):**
*   Log in as HR. Toggle an intern's authorization. Verify the database updates `is_authorized` to true.
*   Log in as Admin. Create a new module via the UI. Verify it appears in the database and on the intern's dashboard.

---

## Phase 5: Global Error Handling
**Goal:** Implement a robust, centralized error handling system that covers every failure point — UI boundaries, Server Actions, middleware, and Supabase calls.

**5.1 Shared Error Types (`lib/errors.ts`)**
*   Define a discriminated union `AppError` type with `code`, `message`, and optional `details` fields.
*   Define error codes: `AUTH_INVALID_CREDENTIALS`, `AUTH_UNAUTHORIZED`, `AUTH_FORBIDDEN`, `DB_NOT_FOUND`, `DB_QUERY_FAILED`, `QUIZ_SUBMISSION_FAILED`, `VALIDATION_ERROR`, `UNKNOWN_ERROR`.
*   Export a helper `toAppError(err: unknown): AppError` that normalizes any caught value (Supabase `PostgrestError`, native `Error`, or unknown) into the `AppError` shape.

**5.2 Server Action Error Pattern (`lib/action-response.ts`)**
*   Define a generic `ActionResult<T>` type: `{ success: true; data: T } | { success: false; error: AppError }`.
*   Wrap **every** Server Action in a `try/catch`. On catch, call `toAppError()` and return `{ success: false, error }`. Never `throw` from a Server Action.
*   Example — update `submitQuiz()` in `app/actions/quiz.ts`:
    ```ts
    export async function submitQuiz(moduleId: string, answers: Record<string, string>): Promise<ActionResult<QuizResult>> {
      try {
        // ... grading logic
        return { success: true, data: result };
      } catch (err) {
        return { success: false, error: toAppError(err) };
      }
    }
    ```
*   Apply the same pattern to: `login()`, `authorizeIntern()`, `createModule()`, `editModule()`, `deleteModule()`, `updateUserRole()`.

**5.3 Next.js UI Error Boundaries**
*   **`app/error.tsx`** — Segment-level error boundary (catches runtime errors in Server/Client Components below the root layout). Display a styled "Something went wrong" card matching the dark theme (`bg-[#030712]`, glass-effect). Include a **"Try Again"** button that calls the Next.js `reset()` prop.
*   **`app/not-found.tsx`** — Custom 404 page. Display "Page Not Found" with a **"Back to Dashboard"** link.
*   **`app/global-error.tsx`** — Root-level fallback (catches errors inside the root `layout.tsx` itself). Must include its own `<html>` and `<body>` tags. Keep it minimal — a full-screen centered error message with a reload button.

**5.4 Middleware Error Handling (`middleware.ts`)**
*   Wrap the entire middleware body in a `try/catch`.
*   On catch, redirect to `/login` with a query param: `?error=session_error` so the login page can display the reason.
*   Log the raw error to the console (server-side only) for debugging.

**5.5 Client-Side Toast Notifications (`components/ui/Toast.tsx`)**
*   Create a lightweight `<Toast>` component (or use `sonner`: `npm install sonner`).
*   Add `<Toaster />` to `app/layout.tsx`.
*   All Client Components that call a Server Action must check `result.success`:
    ```ts
    const result = await submitQuiz(moduleId, answers);
    if (!result.success) {
      toast.error(result.error.message);
      return;
    }
    // proceed with result.data
    ```

**5.6 Supabase-Specific Error Normalization**
*   In `toAppError()`, check for `PostgrestError` (has `.code` and `.message` from Supabase):
    *   Code `'PGRST116'` (no rows found) → map to `DB_NOT_FOUND`.
    *   Code `'23505'` (unique violation) → map to `VALIDATION_ERROR` with a human-readable message.
    *   All other Supabase errors → map to `DB_QUERY_FAILED`.
*   Always log the **raw** Supabase error on the server (`console.error`) before mapping it, so the full detail is visible in deployment logs.

**Phase Test (Error Handling):**
*   **Action failure:** Temporarily break a Supabase query (bad table name). Submit the quiz → Verify the toast shows the error message, not a crash.
*   **UI boundary:** Throw an error directly inside a Server Component → Verify `app/error.tsx` renders with the "Try Again" button.
*   **404:** Navigate to `/modules/nonexistent-id` → Verify `app/not-found.tsx` renders.
*   **Middleware:** Expire the session cookie manually → Verify redirect to `/login?error=session_error` and the login page shows the reason.
*   **Type safety:** Run `npm run build` → Verify 0 TypeScript errors (all `catch (err)` blocks use `toAppError`, no unchecked `any`).

---

## Phase 6: Final Polish & Local Verification
**Goal:** Ensure the UI perfectly matches the design and all requirements are met.

**Steps:**
*   Compare every page against the `/design` folder.
*   Ensure the dark theme, colors, and typography match exactly.
*   Run `npm run build` in the terminal to ensure there are no TypeScript or build errors.

**Phase Test:**
*   Run `npm run build`. Verify it says "Compiled successfully".
*   Run `npm run start` (production build locally). Verify the entire website works perfectly from start to finish.