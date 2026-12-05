# Project memory

## Product intent & audience

- D’Karyawans: career assessment platform with three modules — Career Check, Salary Check, Workplace Check.
- Audience: Indonesian workers/candidates doing self-reflection; experience should feel like a friendly interview, not an admin form.
- Each module has its own instrument, questions, response options, logic, data structure, and result interpretation — not interchangeable.

## Brand personality & voice

- “Bestie Energy × Career Intelligence”: premium, warm, modern, friendly, reflective.
- Sarah is interviewer/reflection companion, not a judge; expressions must never hint correct/incorrect/good/bad/high/low score.
- Reassuring, safe tone; short affirming messages during flow.

## Visual design & UX direction

- Colors: navy dominant, warm white, gold accents.
- One question per screen; conversational bubble for questions; interactive card-style answer choices.
- Show module identity, question progress, Sarah visual, previous + next controls, brief safety message.
- Avoid: long forms, 24-question lists, excessive decoration/animation, technical info.
- Responsive desktop + mobile; clean reusable components; consistency across three modules without forcing identical instruments.
- Sarah character: taupe/beige hijab, beige knit top, realistic photographic style, varied expressions; do not replace with generic AI.

## Decisions, constraints & rationale

- Career Check instrument V1.4 is locked: 24 statements, exact wording, order, 6 dimensions, 4 response options, internal mapping, decision engine — all unchanged.
- Career Check response wording fixed: (1) Sangat menggambarkan kondisi saya, (2) Cukup menggambarkan kondisi saya, (3) Kurang menggambarkan kondisi saya, (4) Tidak menggambarkan kondisi saya.
- Internal numeric values 4/3/2/1 never shown to users; dimension names hidden until Career Check questions completed.
- No situational questions in Career Check (mockup situational style is visual reference only). No combined scores across modules.
- No unauthorized changes to DB, API, data schema, scoring engine, submit flow, or auth system.
- Auth architecture: custom Express backend (`server/app.ts`) with file-based dev storage adapter; routes for register/login/guest/logout/upgrade/delete account under `/api/auth/*`; server API errors are Indonesian-language JSON; client shows "Permintaan gagal (404)." as generic fallback when 404 doesn't come from Express.
- `server.ts` / `start-replit.sh` deliberately block `NODE_ENV=production` (file storage only); `vercel.json` build:vercel script is broken (missing `api-src/handler.ts`) — registration 404 in public deployments traced to this missing production backend, not app code. Registration flow itself verified working end-to-end (account creation, session token, redirect to homepage, duplicate-email rejection, wrong-password rejection, guest session).
- User must choose deployment fix: Replit hosting with `SESSION_SECRET` (≥32 chars, dev-grade storage) vs. Vercel serverless handler or Supabase migration (needs user approval first — Supabase exists in project).
- Auth feature set preserved: Masuk, Daftar Baru, Buat Sesi Lokal Baru; no duplicate endpoints; no deletion of existing user data.
- Typecheck and build pass; no automated tests exist in project.

## Open questions & assumptions

- Deployment strategy unresolved: user must pick Replit (Option A) vs. fixing Vercel builder or migrating to Supabase (Option B, requires approval). Until then, registration will 404 on public deployments while working locally.
- Whether file-based dev storage is acceptable for real user data long-term.
- Salary Check and Workplace Check instruments/wording not yet detailed — apply visual pattern only, preserve existing text/logic.
- Result pages visual redesign pending; keep interpretation rules and product constraints.
- Sarah expression asset availability beyond character sheet unconfirmed; desktop/mobile testing (TAHAP F) not yet executed.