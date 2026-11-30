# NivaForms

**Speak in your own language, and NivaForms tells you what every box on a form means, what to write, and where, so you can fill it yourself.**

A voice-first, mobile-first web app (PWA) that guides people through unfamiliar paper forms, starting with a bank cash deposit slip. The user picks the language they want to talk in (**Hindi or English** today); the form itself stays in English. The app explains each box in simple language, understands spoken answers, checks them, and shows exactly what to write in which box.

> **Live demo: https://nivaforms.vercel.app** (open in Chrome, allow the microphone) · **Full walkthrough video (5 min): https://youtu.be/g7LB0wcYCAI**

---

## The problem

In India, people are handed bank, school, hospital and government forms full of unfamiliar terms (*"Paid into the credit of"*, *"Denomination"*, *"For office use only"*) and are expected to know how to fill them. Nobody teaches this. First-time bank visitors, parents, senior citizens and anyone uncomfortable with English end up asking strangers or staff for help, which is embarrassing, and risky when the form needs an account number or PAN.

This is a **form-literacy** problem more than a translation problem. NivaForms doesn't just translate the form. It **teaches you how to complete it**, one box at a time, in a conversation.

## What it does

1. **Choose your language and the form.** Talk in Hindi or English, and the form's language stays separate (English for this slip). The built-in sample is a real public-sector bank pay-in-slip, with the bank's name and logo blurred.
2. **Box by box, by voice.** The app speaks each question in Hindi, highlights and zooms to the exact box on the slip, and listens to the answer.
3. **Understands natural speech.** "दो हज़ार पाँच सौ", "पच्चीस सौ", "ढाई हज़ार", "two thousand five hundred" → ₹2,500. "my name is Rahul Kumar" → RAHUL KUMAR.
4. **Confirms before saving.** Every answer is read back: "क्या यह सही है?"
5. **Does the hard parts for you.** Amount in words ("Two Thousand Five Hundred Only"), the notes table and today's date in DD/MM/YYYY.
6. **Catches mistakes.** If your notes don't add up to the amount, it tells you the exact difference.
7. **Copy sheet at the end.** The slip, filled in "handwriting", next to a numbered list of exactly what to write where. Tap any box to zoom.

### Privacy rule: private details are never asked for

The app **never asks for, hears, shows or stores** the **account number, mobile number or PAN**. It explains where to find each one ("पासबुक का पहला पन्ना"), the user writes it straight onto the paper, and the app then asks them to **check it themselves** against the passbook or card. If someone reads their number out anyway, the app stops them ("रुकिए! यह आपकी निजी जानकारी है…"), doesn't repeat it, and doesn't keep it.

NivaForms saves nothing. Answers live only in the open browser tab and disappear when it closes. There are no accounts, no database and no analytics. Speech recognition is done by the browser's speech service (in Chrome, audio is sent to Google to turn it into text), which is one more reason the app never asks for private numbers out loud.

### Voice commands (any time)

| Say (Hindi) | Say (English) | What happens |
|---|---|---|
| हाँ / सही है / हो गया | yes / correct / done | yes / done |
| नहीं / गलत | no / wrong / not yet | no, ask again |
| समझाओ / समझ नहीं आया | explain / what does it mean | explain this box in simpler words |
| दोबारा / फिर से | repeat / say again | repeat the question |
| पीछे | back | go back one box |
| छोड़ो | skip | skip (optional boxes) |

Every command also has an on-screen button. Typing works as a fallback everywhere.

### Mistakes it catches

| Situation | What the app says / does |
|---|---|
| Notes don't add up | "इनका जोड़ 2,300 रुपये होता है, पर रक़म 2,500 रुपये लिखी है। 200 रुपये का फ़र्क है।" The tap-counter is pre-filled to fix it. |
| ₹2000 notes mentioned | Explains they are still legal tender but, per RBI since Oct 2023, deposited at RBI Issue Offices or by India Post rather than bank branches; leave that row blank |
| Account number read out loud | Stops the user, discards it, asks them to write it on paper |
| Unclear answer twice | Suggests typing instead |
| Mic blocked / browser without speech | Explains how to allow the mic; typing mode |
| No Hindi voice on the phone | Shows how to add one; all spoken text is also on screen |
| PAN | Only asked for deposits of ₹50,000 and above |

---

## Run it

### With Docker (one command, no keys)

```bash
git clone https://github.com/Nikhil667/form_ai.git
cd form_ai
docker compose up --build
```

Open **http://localhost:3000** in **Chrome or Edge** and allow the microphone.

- No API keys, no `.env` file needed. Optional settings are listed in `.env.example`.
- Two containers: `frontend` (nginx, serves the app on port **3000**) and `backend` (Node, internal port 4000, reached through `/api`).
- Health check: http://localhost:3000/api/health → `{"status":"ok"}`

### Without Docker (development)

Requires Node.js 20+.

```bash
# terminal 1
cd backend
npm install
npm run dev

# terminal 2
cd frontend
npm install
npm run dev
```

Open http://localhost:3000.

### Tests

```bash
cd frontend
npm test
```

116 tests cover Hindi and English number parsing, amount in words, dates, validation, notes and full form conversations in both languages (including the privacy rule), all without a microphone.

### Trying it on a phone

Phone browsers only allow the microphone on **https** pages. Use the deployed link (Vercel), or `localhost` on a laptop. On a phone, the slip opens full screen with pinch-to-zoom.

---

## How it works

```
form_ai/
├── frontend/              React + TypeScript + Vite + Tailwind (PWA)
│   └── src/
│       ├── engine/        flow.ts: the conversation (ask → listen → check → confirm → next)
│       │                  commands.ts: हाँ / नहीं / समझाओ / दोबारा / पीछे / छोड़ो
│       ├── parsing/       Hindi numbers, amount in words, dates, notes, validators,
│       │                  Hindi→English name transliteration (no AI, fully tested)
│       ├── voice/         Browser speech-to-text + Hindi text-to-speech, phone handling
│       ├── forms/         The sample slip: image + box positions + Hindi questions
│       ├── screens/       Home, Guide (voice steps), Review (copy sheet)
│       ├── components/    Slip viewer, full-screen zoom, mic button, notes counter
│       └── i18n/          Every sentence in Hindi (hi.ts) and English (en.ts), one key each
├── backend/               Node + Express + TypeScript (health/config; room for future features)
└── docker-compose.yml
```

- **The conversation engine is pure logic.** Text goes in and "what to say next" comes out, so whole conversations are unit-tested without a mic.
- **Accuracy comes from code, not AI.** Numbers, amounts, dates and totals are parsed and checked by deterministic code, so the app never guesses.
- **Forms are data.** A form is an image plus a list of fields (question, explanation, type, box position), so new forms don't need new code.

### What it depends on

| Dependency | Used for | If it becomes costly or unavailable |
|---|---|---|
| Browser Web Speech API (Chrome / Edge) | Hindi / English speech-to-text | Swap to Bhashini (Govt. of India) or another Indian-language STT. Typing already works. |
| Browser speech synthesis | Hindi / English voice | Swap to any Indian-language TTS. All text is also shown on screen. |
| Nothing else | No paid APIs, no keys, no database | — |

Note: Chrome's speech recognition sends audio to Google to recognise it. NivaForms itself stores nothing, and it never asks for private numbers out loud.

---

## Limitations (prototype)

- **One form:** the built-in bank deposit slip. "Upload any form" is shown as *coming soon*.
- **Two conversation languages:** Hindi and English. Other Indian languages are planned (the UI already lists them); adding one means translating `i18n/en.ts` and the form's questions.
- **Voice needs Chrome or Edge** and an internet connection. Other browsers use typing.
- **Speech accuracy** depends on the browser and on noise. Every answer is confirmed before it's saved.
- The sample slip is a real bank's form with its name and logo blurred, used only for demonstration.

## Roadmap

- Upload or photograph **any** form (bank, school, hospital, government) and get the same guided experience
- More languages: Marathi, Bengali, Tamil, Kannada and others
- A library of verified common forms, so popular slips work instantly and offline
- Pilot with 30–40 first-time users, measuring completion, accuracy, time and confidence against general AI chat apps
