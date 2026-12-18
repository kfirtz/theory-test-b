# Israeli Driving Theory Test (License B) – Study App

## Goal
Small static web app to study for the Israeli theory test, class B, **English only**.

## Hard rules
- Data source: official Ministry of Transport question bank
  https://www.gov.il/en/departments/dynamiccollectors/theoryexamhe_data
- Reference repo (same data): https://github.com/haibrenner/theory-exam
- **Never invent, rewrite, translate or "fix" questions or answers.** Use the data as-is.
  Data problems are reported to the user, not silently patched.

## Stack
- Static HTML/CSS/JS only. No backend, no build step unless needed.
- Mobile first. Data in localStorage. Deploy to GitHub Pages.

## Screens
1. Home
2. Learn – by topic, instant feedback after each answer
3. Exam – 30 questions, 40 minutes, pass at 26 correct
4. My mistakes – a question leaves the list after 3 correct answers in a row
5. Words – key terms (built last)

## Profiles
- No passwords. Each profile has separate progress (own localStorage namespace).

## Steps (do ONE at a time, stop after each)
1. Get + validate English data (questions, correct answers, license class, images). Report.
2. Learn screen with 10 questions only.
3. All class B questions by topic.
4. My mistakes + profiles.
5. Exam.
6. Words + deploy.

## Current state (steps 1-6 done; live at https://kfirtz.github.io/theory-test-b/)
- Data: `data/source/*.txt` (copied from the reference repo) -> `python3 tools/build_data.py`
  -> `data/questions.js` (1273 class-B questions, verbatim). Only normalisation: Cyrillic `В` license
  tag -> Latin B, image URL -> local `images/TQ_PIC_*.jpg` (419 files, downloaded from gov.il).
- `tools/validate.py <dir>`: checks the raw text files (ids, 4 options, answer text matches option).
- Known data oddities (reported, NOT patched): id 713 missing; #1801/#1802 options are Hebrew sign
  codes; #483 answer says "winding" but picture doesn't; #519 picture vs answer unclear;
  #550 and #553 share one picture with different answers.
- Explanations: `data/explanations.js`, built by `python3 tools/build_explanations.py` from the dict in that
  script (136 sign questions) + `tools/explanations/<topic>.json` ({"id": ["why", "tip"]}).
  Add a batch with `python3 tools/add_expl.py <topic> < batch.json`; list unexplained questions with
  `python3 tools/dump_topic.py <topic> [start] [count]`. AI-written, labelled "not official" in the UI.
  Rule: "why" rests on the official answer (+ what the picture visibly shows); no new numbers/legal facts.
  Coverage: vehicle 106/106, safety 305/305, laws 500/501 (#719 skipped: picture unclear),
  signs 170/361 (the rest are mostly "which numbered sign in the picture" questions).
- App: `index.html`, `style.css`, `app.js` (hash router: #home #learn #learn/<topic> #mistakes #profiles).
  Learn: topic -> choose mode (instant feedback / only at the end) -> shuffled questions
  (answer options keep official order).
- Storage keys: `tt.profiles` [{id,name}], `tt.current` id, `tt.p.<id>` {mistakes:{qid:streak}}.
  Wrong answer -> streak 0; correct answer on a listed question -> +1; at 3 it is removed.
  Instant mode saves on tap; end mode saves on Next / End session.
- Exam (#exam): 30 random class-B questions (all topics), 40 min, pass >= 26, no feedback until the end,
  Back/Next + numbered grid to jump. In-progress exam is stored in `tt.p.<id>`.exam {ids, picks, start}
  so it survives reload; the clock is wall-clock (keeps running while away); time-up auto-submits.
  On submit: answered questions go through the mistakes logic; unanswered count as wrong;
  result added to `examHistory` (last 50).
- Words (#words, #words/<slug>): `data/words.js` from `python3 tools/build_words.py` (66 terms, each with a
  regex; kept only if found in >= 5 class-B questions). Definitions are AI-written, labelled "not official".
  Word page: definition, up to 5 official questions with the term highlighted, and a practice session
  (instant feedback, goes through the mistakes logic).
- Deploy: GitHub Pages from branch main, root (`.nojekyll`). Push to main -> live in 1-2 minutes.
- Git: pushed to GitHub repo theory-test-b, branch main. Tests were ad-hoc Playwright scripts (not kept in the project).

## Project documentation (Google Drive)
- Projects are documented in the user's Google Drive, folder "KYC Online Projects"
  (the account is in Claude's memory, not written here). Index doc: "00 ראשי".
  This project's status doc: "מצב - אפליקציית תיאוריה".
1. At the start: read "00 ראשי" and this project's status doc.
2. Compare with what was actually done; show the user what is missing or out of date BEFORE writing.
3. After approval: create an updated status doc (goal, what was decided, where we stopped, next step)
   and move the old one to "99 ארכיון".
4. When starting something new, ask the user whether to document it there.
5. Never write passwords, keys or account details in Drive.

## Working style
- Explain to the user in Hebrew, in small steps. Code/comments in English.
- Stop after each step and wait for approval.
