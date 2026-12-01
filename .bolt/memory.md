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
- Internal numeric values 4/3/2/1 never shown to users.
- Dimension names hidden from users until Career Check questions completed; progress bar may show but not dimension labels.
- No situational questions added to Career Check (mockup situational style is visual reference only).
- Salary Check and Workplace Check keep their own engines/logic; visual consistency only.
- No combined scores or unsupported conclusions across modules.
- No unauthorized changes to DB, API, data schema, scoring engine, or submit flow.
- Audit done: conversational components already reusable across modules; engine/API/storage separated; Career Check now hides dimension labels via a “no dimension label” visual mode; V1.4 wording/options/order/scoring intact.
- Typecheck and build pass; no automated tests exist in project.

## Open questions & assumptions

- Salary Check and Workplace Check specific instruments and response wording not yet detailed in context — apply visual pattern only, preserve each module’s existing text/logic.
- Result pages visual redesign pending; keep interpretation rules and product constraints.
- Sarah expression assets/variations availability not confirmed beyond character sheet.
- Desktop/mobile testing stage (TAHAP F) not yet executed.