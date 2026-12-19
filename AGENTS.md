<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `get_connector_setup_url` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->


## DENTBRIDGE architecture
- Keep the scaffold's pinned TanStack stack; all clinical data lives in Lovable Cloud tables with RLS. Why: student records and hidden answers must be enforced by the database, not the screen.
- The browser only reads its own rows; every write to cases, encounters, messages, examinations, submissions, assessments, roles and invitations goes through an authenticated server function (`src/lib/dentbridge.functions.ts`) backed by `*.server.ts` helpers. Why: students must not be able to forge scores, messages or approvals.
- Patient facts, answer keys, examination results and rubrics are read only in `*.server.ts` with the admin client after an ownership or role check, and never returned to a student before the attempt is assessed. Why: hidden clinical data must not reach the browser.
- AI calls use the Lovable AI Gateway SDK in `src/lib/clinical-ai.server.ts` only. The patient reply is built from doctor-approved facts, then checked by a term guard and a grounding audit; on any doubt the approved wording is shown instead. Why: the patient must never invent or reveal clinical content.
- Guided-mode hints come from a separate tutor call (`guideHint`) that receives only progress counts and examination names, never the diagnosis, answer key or unseen results, and its text passes the same term guard. Why: guidance must not leak the answer.
- The teaching report is copied from the approved answer key into the stored assessment report at assessment time. Why: the debrief must match the case version the student practised on and stay hidden until then.
- Scores are computed in `src/lib/clinical.ts` from the case rubric (fact coverage, indicated examinations, checklist verdicts); the model only returns per-item verdicts and feedback text, never numbers. Why: no arbitrary AI scoring.
- Sign-in uses Lovable Cloud's built-in accounts (email and password with confirmed email, plus Google) through the generated browser client; the hosted Lovable Auth service is not used. `loadAccount` (`account.server.ts`) reads the confirmed email from the account system on the server and runs `provisionAccount` (`provision.server.ts`): it creates the profile, gives new accounts the student role and applies open invitations for that confirmed email. Why: the hosted service does not travel with the code, and roles must never depend on anything the browser sends.
- Suspending an account sets `profiles.status` and blocks its sign-in and session renewal in the account system; reactivating lifts both. Invitation emails are account invitations whose link opens `/reset-password` to choose a password. Why: a suspended person must lose access, and an invitation must prove ownership of the invited address.
- Roles (`student`, `doctor`, `admin`, `super_admin`) live only in `user_roles` and change only through `grantRole`/`revokeRole`, which also write `role_history`; every privileged server helper first checks the caller's role with the caller's own client (`requireSuperAdmin`, `requireClinician`). Why: prevents self-escalation and keeps a trail.
- Every sensitive action calls `audit()`; `audit_logs` is readable by the Super Admin only and has no write grant for users. Why: the log must be trustworthy.
- Which students a doctor may see is decided in the database by `visible_student_ids()` (direct assignment, shared group, or the view-all permission); doctor queries read through the caller's client. Why: data isolation must hold even if a screen is wrong.
- Server functions use the `requireAccount` middleware (signed in and not suspended); only `syncAccount` uses `requireSupabaseAuth` directly. Why: a suspended account keeps its records but cannot act.
- Ending a doctor–student assignment sets `ended_at` instead of deleting. Why: reassignment must not erase clinical history.
- Case content is changed only through the `save_clinical_case` and `transition_clinical_case` database functions, which re-open review when clinical content changes. Why: approval must always match the published content.
- Case reads and transitions require the caller's university for every role, including `super_admin`. Why: no role may cross university boundaries.
- Interface text is bilingual through `useI18n().tr(en, ar)` and layouts use logical (start/end) spacing. Why: Arabic runs right-to-left.
- Custom CSS classes in `src/styles.css` are unlayered and beat Tailwind utilities for the same property; put a conflicting utility on a wrapper or use the `!` form. Why: avoids silently ignored classes.
- Handover summaries (`handover.server.ts`) require `requireClinician`, screen notes and output with `findIdentifiers` before saving, keep AI drafts separate from clinician-confirmed versions, and preserve every generation and confirmation in `handover_summary_revisions`; reads use the caller's client so RLS scopes them to the author. Why: identifiers must not reach the model, another user, or an unconfirmed clinical record.
- Case images are resolved only through `mediaUrl(path, universityId)` and checked on save with `mediaPathAllowed`: a private image must sit in the owning university's folder. Why: a doctor must not reach another university's clinical images by pointing a case at them.
- Records every installation must have (universities, the demonstration cases) are inserted by migrations with fixed IDs and `ON CONFLICT DO NOTHING`. Why: rows added by hand were lost each time the project moved.
- Database changes go through the Lovable migration tool; the original SQL in `.lovable/migrate-external-project/sql/` was applied byte-for-byte and is kept as the record. Why: schema and access rules must match the source project exactly.

- App images are real files in `src/assets/` imported directly; do not turn them into CDN asset pointers. Why: the owner requires images to travel with the project ZIP, and pointers from another project stop loading after a move.
