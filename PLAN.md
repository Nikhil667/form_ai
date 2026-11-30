# NivaForms — Build Plan

Voice-first form assistant: photograph a form, talk to the app in Hindi, and it tells you
exactly what to write (in English) and where to write it. First target: a bank cash deposit slip.

Deadline: submission by 30 Nov, 11:59 pm (aim for ~8 pm).

## Architecture

```
form_ai/
├── frontend/          ← React app (UI + all voice + validation logic)
├── backend/           ← Node API (only AI features: reading uploaded forms)
├── docker-compose.yml ← starts both with one command
└── README.md
```

**Thin backend.** Everything the bank-slip demo needs (voice loop, number parsing, amount in
words, validation, copy sheet) runs in the browser. The backend is only needed for AI features.

- Demo works without an API key, and even without the backend.
- Privacy: in the demo flow, account numbers never reach our server.
- Frontend and backend deploy independently.

## Frontend — `frontend/`

Vite + React + TypeScript, Tailwind, simple PWA manifest.

```
frontend/src/
├── screens/      Home, Guide (field-by-field voice), Review (copy sheet), Upload (AI mode)
├── components/   SlipViewer, MicButton, FieldCard, ConfirmBar, CopyCard
├── voice/        listen.ts (speech-to-text, hi-IN / en-IN), speak.ts (Hindi text-to-speech)
├── engine/       flow.ts (ask → listen → check → confirm → next), commands.ts
├── parsing/      hindiNumbers, amountToWords, dates, validators, transliterate, cleanup  (no AI)
├── forms/sample-slip/   slip image + fields.json (question, explanation, type, box position)
├── api/          client.ts
├── i18n/         hi.ts (all Hindi strings)
└── types.ts
```

### Per-field flow

```
ask (speak Hindi) → listen → command? (दोबारा/समझाओ/पीछे/छोड़ो) → parse → valid?
   ├─ no  → say exactly what's wrong, ask again (after 2 failures: offer typing)
   └─ yes → read back → user confirms?
              ├─ नहीं → ask again
              └─ हाँ  → critical? ask a 2nd time and compare → next field
```

## Backend — `backend/`

Node + Express + TypeScript, Google Gemini SDK, zod for validating AI output.

| Route | Purpose |
|---|---|
| `GET /api/health` | health check |
| `GET /api/config` | `{ aiEnabled }` — false when no key is set |
| `POST /api/forms/extract` | photo → fields + box positions (AI) |
| `POST /api/answers/normalize` | messy spoken answer → clean value (AI fallback) |

- Starts without a key; AI routes return a clear "key not set" error.
- Rate limit on AI routes (protects free quota). Images kept in memory only, never saved.

## Docker

`docker compose up` → frontend (nginx) on **localhost:3000**, backend internal on 4000.
nginx forwards `/api/*` to the backend. Key is optional: `GEMINI_API_KEY: ${GEMINI_API_KEY:-}`.

## Deployment (live link)

| Part | Host | Env |
|---|---|---|
| Frontend | Vercel | `VITE_API_URL` = backend URL |
| Backend | Render | `GEMINI_API_KEY`, `ALLOWED_ORIGIN` |

## Negative flows

Shown in demo: misheard account number (read back + asked twice), cash notes don't add up,
"समझाओ"/"दोबारा" when confused.
Built, not shown: wrong length (mobile/PAN), silence/noise → typing fallback, mic blocked /
unsupported browser, edit from copy sheet, no key / quota used, blurry upload.

## Milestones

| # | Milestone | Done when |
|---|---|---|
| 1 ✅ | Scaffold both folders, Docker, health check | `docker compose up` shows a page on :3000 (Docker not yet tested — not installed) |
| 2 ✅ | `parsing/` modules + tests | "दो हज़ार पाँच सौ" → 2500 → "Two Thousand Five Hundred Only" |
| 3 ✅ | Voice wrappers + flow engine + Guide screen | full slip completed by voice (99 tests; needs real-mic test on phone) |
| 4 ✅ | Negative flows | all 3 demo error cases work (+ ₹2000 notes, pieces, typing fallback) |
| 5 ✅ | Real slip image + mapped boxes + copy sheet | highlight lands on the right box (real public-sector bank slip, name blurred) |
| 6 ✖ | ~~Backend AI: extract + normalize~~ | dropped for this build (no Gemini); "upload any form" shown as coming soon |
| 7 ✅ | Phone voice polish (tap-unlock, permission-aware mic, wake lock); deploy frontend on Vercel (owner) | works on phone via https link |
| 8 ✅ | Clean-clone Docker test without key | passed 30 Nov: fresh clone → `docker compose up --build` (46 s) → app on :3000, /api/health ok, full flow works |

## Submission checklist

- [ ] GitHub repo public, starts with `docker compose up`, shows app on :3000 without keys
- [ ] `.env.example` files present; app starts without `.env`
- [ ] Demo video ≤ 3 min on YouTube (public/unlisted)
- [ ] Pitch deck PDF: problem/solution, users & size, dependencies & fallbacks, launch plan
- [ ] Live link (optional)
