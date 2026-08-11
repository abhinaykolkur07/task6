# AI Quiz & Test Generator

A full-stack AI-powered quiz/exam app.

- **Frontend:** React + TypeScript + Tailwind CSS (Vite)
- **Backend:** Node.js + Express + TypeScript + SQLite (better-sqlite3)
- **AI:** Groq API (free tier) — `llama-3.3-70b-versatile` for question generation,
  `llama-3.1-8b-instant` for grading & summaries, both called in JSON mode.

## How it works

1. **Generate** — you pick a topic, difficulty, and question mix. The backend prompts
   Groq to return strict JSON (validated with `zod`), stores the full quiz (with answer
   keys) in SQLite, and sends the client a stripped version with no answers.
2. **Take the quiz** — Practice mode gives instant "check answer" explanations.
   Exam mode has a countdown timer, grid navigation, flag-for-review, and auto-submits
   when time runs out.
3. **Grade** — MCQ/True-False are graded deterministically (exact match) on the server.
   Short-answer questions are sent to Groq along with a rubric, and the AI returns a
   0-100% partial-credit score + feedback.
4. **Dashboard** — score cards, topic-wise accuracy bars, and an AI-generated summary
   of strengths/weaknesses/recommendations.

## Setup

### 1. Get a free Groq API key
Go to https://console.groq.com/keys and create a key (no cost, generous free tier).

### 2. Backend
```bash
cd backend
cp .env.example .env
# paste your key into .env → GROQ_API_KEY=...
npm install
npm run dev
```
Runs on http://localhost:4000. SQLite file (`quiz.db`) is created automatically on first run.

### 3. Frontend
```bash
cd frontend
npm install
npm run dev
```
Runs on http://localhost:5173 and proxies `/api/*` requests to the backend.

Open http://localhost:5173, pick a topic, and generate a quiz.

## Project structure

```
backend/
  src/
    index.ts          # Express app entrypoint
    db.ts              # SQLite schema + queries
    groq.ts             # Groq client + JSON-mode helper
    types.ts            # Shared server-side types
    routes/
      quiz.ts            # POST /api/quiz/generate — AI question generation
      grade.ts           # POST /api/grade/submit — deterministic + AI semantic grading
      analytics.ts       # GET  /api/analytics/history — past attempts by topic

frontend/
  src/
    App.tsx              # screen state machine (setup → quiz → results)
    types.ts             # shared client-side types
    lib/api.ts           # fetch wrapper for backend endpoints
    components/
      SetupScreen.tsx     # topic/difficulty/mode form
      QuizRunner.tsx       # test controller: timer, navigation, answers, flags
      ResultsDashboard.tsx # score cards, topic breakdown, AI summary, review
```

## Notes on the design (kept intentionally simple)

- Answer keys and grading rubrics **never leave the server** until after submission —
  the client only ever gets `ClientQuestion` (no `correctAnswer`/`rubric` fields).
- All AI calls use Groq's `response_format: { type: "json_object" }` (JSON mode) and are
  double-checked with `zod` schemas — if the model returns malformed JSON, the request
  fails safely with a clear error instead of crashing.
- Grading is a hybrid: cheap/instant deterministic checks for objective questions, LLM
  calls only for the short-answer questions that actually need semantic judgment.
- Everything is single-file-per-concern so it's easy to follow — no state management
  library, just React `useState`/`useEffect` and one Express router per feature.
