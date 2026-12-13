# Hookshot: getting started guide

Your step-by-step guide for building Hookshot in VS Code with Claude Code, understanding every step, and being
interview ready by the end. Read sections 1 to 3 fully before you type any code. Then follow section 4 one step at a time.

Files in this folder:
- `GETTING-STARTED.md` this guide
- `PLAN.md` the 7-week roadmap and checklist
- `CLAUDE.md` the briefing Claude Code reads automatically (it makes Claude teach, not just code)
- `docs/architecture.md` diagrams you must be able to redraw from memory
- `docs/design-decisions.md` the choices already made and why. Add to it as you go
- `docs/interview-notes.md` your own-words notes. This file is your interview prep
- `.claude/skills/` five slash commands: `/teach`, `/quiz`, `/review-mine`, `/wrap-step`, `/mock-interview`

---

## 1. The big picture

### What we are building
Hookshot is a webhook delivery service. Other apps register a URL and send events. Hookshot makes sure each event
reaches that URL: signed so the receiver can trust it, retried if the receiver is down, stopped when it keeps
failing, and fully inspectable afterwards.

### The one-paragraph story (your interview answer, version 0)
"Companies like Stripe and GitHub notify other systems with webhooks, but delivering them reliably is hard:
receivers go down, requests time out, messages can arrive twice, and you must prove who sent them. I built a
service that accepts events through an API, stores them in Postgres, delivers them with a worker that retries with
exponential backoff and jitter, signs every request with HMAC, blocks SSRF, and exposes every attempt for
debugging. I deployed it on Cloud Run with monitoring and load-tested it."

You will make this true step by step. Never say a sentence of it that is not yet built.

### Architecture

```mermaid
flowchart LR
  S[Sender app] -->|POST /v1/events with API key| API[Express API]
  API -->|insert event and deliveries in one transaction| DB[(PostgreSQL)]
  W[Worker process] -->|claim due deliveries, SKIP LOCKED| DB
  W -->|signed POST| R[Customer endpoint]
  W -->|record attempt, schedule retry or mark dead| DB
  D[Developer or demo page] -->|GET event status| API
```

Read it left to right:
1. A sender app calls our API with an API key to say "this happened".
2. The API checks the key, validates the data, and saves the event plus one "delivery" per registered endpoint.
   It answers immediately (202 Accepted). It does not make the sender wait for delivery.
3. A separate worker process repeatedly asks Postgres "which deliveries are due?", claims them, sends the signed
   HTTP request, and records what happened.
4. Failures are rescheduled with a longer and longer delay. After too many failures the delivery is marked dead.
5. Anyone with the key can ask the API for an event's status and every attempt.

Why two processes? The API must stay fast and responsive; delivery is slow and unpredictable (other people's
servers). Splitting them lets you scale and fail independently. They share only the database.

### Data model (full diagram in docs/architecture.md)
- `tenants`: who is allowed in (API key stored only as a hash)
- `endpoints`: URLs a tenant wants events delivered to, each with its own signing secret
- `events`: what happened (type + JSON payload + optional idempotency key)
- `deliveries`: one row per (event, endpoint) pair with a status and the next time to try
- `delivery_attempts`: one row per try with status code, latency and error

Why is `deliveries` separate from `events`? One event can go to many endpoints, and each endpoint succeeds or fails
on its own. That is called fan-out. If you merged them, one slow endpoint would block the rest.

### Decisions already made (details and trade-offs in docs/design-decisions.md)
| Decision | Choice | One-line reason |
|---|---|---|
| Framework | Express 5 + TypeScript | You know it, it is common in job posts, async errors are handled natively in v5 |
| Queue | Postgres `SKIP LOCKED` | One less system, free to host, real production pattern |
| Data access | Plain SQL with `pg` | Shows SQL skill; the queue queries need hand-written SQL |
| Guarantee | At-least-once | Exactly-once is not achievable over a network; receivers deduplicate |
| API keys | Random, stored as SHA-256 hash | High-entropy keys do not need slow hashes; a DB leak is not a key leak |
| Signing | HMAC-SHA256 over timestamp + body | Proves origin and blocks replays |
| Structure | One repo, API + worker | Independent scaling without microservice overhead |

You will be asked "why did you choose X over Y?" in every interview. This table is the start of your answers.

---

## 2. Setup (Week 0)

### 2.1 Install the tools
- Node.js: install the current LTS from nodejs.org. Node 22 is now in maintenance, so prefer the newest LTS.
  Check with `node -v`.
- Git, Docker Desktop (for Postgres), VS Code, a GitHub account.
- Claude Code CLI. Mac or Linux: `curl -fsSL https://claude.ai/install.sh | bash`. Windows PowerShell:
  `irm https://claude.ai/install.ps1 | iex`. Then run `claude` once and sign in with your Claude account.
- VS Code extensions: Claude Code (by Anthropic), ESLint, Prettier, TypeScript Error Translator, Docker.
  Optional: Thunder Client or REST Client for sending test requests.

Verify everything:
```
node -v && npm -v && git --version && docker --version && docker compose version && claude --version
```

### 2.2 Create the project
```
mkdir hookshot && cd hookshot
git init
```
Copy the starter files from this pack into the folder (including the hidden `.claude` folder). Then:
```
code .
git add . && git commit -m "chore: add project guide, plan and Claude Code setup"
```
Create an empty public repo named `hookshot` on GitHub (no README), then push:
```
git branch -M main
git remote add origin https://github.com/<you>/hookshot.git
git push -u origin main
```
Public matters: recruiters need to see it.

### 2.3 Start Claude Code the right way
Open the VS Code terminal (Ctrl+`) in the project folder and run `claude`. You can also use the Claude Code panel
from the extension. Both read `CLAUDE.md`.

Use plan mode for anything new. In the CLI press Shift+Tab until the status bar says plan mode, or start a prompt
with `/plan`. In plan mode Claude explores and proposes a plan, and it does not edit files until you approve.
This is your main learning tool: you read and question the plan before any code exists.

### 2.4 First conversation (no code yet)
Paste this:

> Read CLAUDE.md, PLAN.md, GETTING-STARTED.md and docs/. Do not write any code. Explain back to me in your own
> words: the architecture, the working method we agreed, and which pieces I must write myself. Then ask me any
> clarifying questions and quiz me with three questions to check I understood the architecture.

If you cannot answer those three questions, re-read section 1. Do not move on.

### 2.5 SQL refresher (one hour)
Make sure you can explain: primary key, foreign key, index, unique constraint, transaction, and what a row lock is.
Ask `/teach row locks and SKIP LOCKED` if unsure.

---

## 3. The working method: Plan, Build, Verify, Understand, Record

Every step in section 4 follows the same loop. The loop is what makes you interview ready.

| Stage | What you do | Tool |
|---|---|---|
| Plan | Read the "Why it matters" paragraph. Ask Claude for a plan in plan mode. Question anything you do not get | Shift+Tab (plan mode), `/teach` |
| Build | Approve the plan. Claude writes the code, except the hands-on pieces which YOU write | Claude Code, `/review-mine` |
| Verify | Run the commands in "Verify" yourself. Do not trust "it should work" | Terminal |
| Understand | Answer the "Check yourself" questions out loud without looking. Then `/quiz` | `/quiz` |
| Record | Write 3-5 lines in your own words in `docs/interview-notes.md`. Log any real decision in `docs/design-decisions.md` | `/wrap-step` |

Rules that protect you:
1. Never accept code you cannot explain. Say "explain this like I am a beginner" until you can.
2. Hands-on pieces (marked HANDS-ON) are written by you first. Claude reviews. Interviewers ask about exactly
   these parts, and writing them is how they stick.
3. Read every diff before approving. Look for surprises: new dependencies, deleted tests, changed config.
4. Commit after every step, small and clear (`feat: add API key authentication`).
5. Break things on purpose once per step (the guide tells you how). Seeing the failure is how you learn what the
   code is protecting you from.
6. Never write a number on your resume that you did not measure.

The five slash commands:
- `/teach <topic>` plain-language explanation, alternatives, 30-second interview version
- `/quiz <topic>` five questions, one at a time, honestly graded
- `/review-mine <file>` reviews code you wrote, with hints rather than rewrites
- `/wrap-step <n.n>` runs checks, updates docs, proposes the commit message, reminds you to write your notes
- `/mock-interview <area minutes>` a mock interview grounded in your actual code

---

## 4. Week 1: the core API, step by step

Goal of the week: `docker compose up` gives you an API where a tenant can register endpoints and send events,
and the events are stored safely and idempotently, ready for the worker next week.

For each step: copy the prompt into Claude Code (in plan mode first), and follow the loop from section 3.

### Step 1.1: Project skeleton

**Goal:** a TypeScript project that runs, lints, tests and has a `/health` endpoint.

**Why it matters:** this is the foundation everything sits on. Strict TypeScript catches mistakes early. Separating
"build the app" from "start listening on a port" is what makes the app testable.

**Prompt:**
> Plan step 1.1 from GETTING-STARTED.md. Set up the Node + TypeScript (strict, ES modules, NodeNext) project with
> Express 5, Vitest, supertest, ESLint and Prettier, with scripts for dev (tsx watch), build, start, test, lint and
> typecheck. Create a `createApp()` function in `src/app.ts` that returns the Express app without listening,
> a `src/server.ts` that listens, and `GET /health`. Add one supertest test for /health. Explain each config file
> briefly, especially tsconfig.

**Verify:**
```
npm run typecheck && npm run lint && npm test
npm run dev        # then in another terminal: curl localhost:3000/health
```

**Check yourself:**
1. Why is `createApp()` separate from `server.ts`?
2. What does `"strict": true` change in practice? Give one example of a mistake it catches.
3. Why do imports end in `.js` in an ES-module TypeScript project even though the files are `.ts`?

**Interview angle:**
- "Why separate app creation from listening?" The app can be imported in tests with supertest without opening a
  port, which makes tests fast and parallel-safe.
- "Why TypeScript?" Types catch whole classes of bugs before running; with `strict` null handling is explicit;
  great editor support. Be honest that types are erased at runtime, so external input still needs validation.

**Break it:** remove a required field from a function call and read the TypeScript error. Then run the app with
the type error ignored and see how much later (and worse) the failure would have been.

**Record:** notes for 1.1; commit `chore: project skeleton with health endpoint`.

### Step 1.2: App structure, config, logging, errors

**Goal:** a clean base: validated configuration, structured logs with request ids, one consistent error format.

**Why it matters:** production services fail in boring ways: missing env vars, unreadable logs, inconsistent
errors. Doing this once, early, makes every later step cleaner.

**Prompt:**
> Plan step 1.2. Add `src/config.ts` that reads and validates environment variables with Zod and fails fast on
> startup with a clear message. Add pino and pino-http for JSON logs with a request id per request. Add a 404
> handler and a central error-handling middleware that returns a consistent JSON error shape
> `{ error: { code, message, requestId } }`. Create an `AppError` class for expected errors (400, 401, 404, 409).
> Explain Express middleware order and how Express 5 handles errors thrown in async handlers. Add tests.

**Verify:** `npm test`; hit a missing route and a route that throws; read the log lines.

**Check yourself:**
1. Why does Express error middleware take four arguments, and why must it be registered last?
2. What changed in Express 5 regarding async errors, and what did people do in Express 4?
3. Why validate environment variables at startup instead of when first used?

**Interview angle:**
- "Walk me through a request in Express." Middleware chain in order: logging, security headers, body parsing,
  auth, route handler, then error handler. Each middleware can end the request or call next.
- "How do you handle errors?" Expected errors (validation, not found) are an `AppError` with a status; unexpected
  ones become a generic 500 with the details logged but not returned.

**Break it:** remove the `requestId` from the error response, then try to trace a failing request from the logs.
You will feel why it is there.

**Record:** notes; design decision for the error format if you changed anything.

### Step 1.3: Docker Compose, Postgres, migrations, schema

**Goal:** Postgres running locally, a migration system, and the five tables from the data model.

**Why it matters:** the database is the heart of Hookshot: it holds the data and the queue. Migrations make schema
changes repeatable and reviewable instead of manual.

**Prompt:**
> Plan step 1.3. Add docker-compose.yml with Postgres (and a separate test database). Create a `migrations/`
> folder with numbered SQL files and a small `npm run migrate` script that applies unapplied migrations in order
> and records them in a `schema_migrations` table. Write the first migration for tenants, endpoints, events,
> deliveries and delivery_attempts per docs/architecture.md, with primary keys, foreign keys, a unique constraint on
> (tenant_id, idempotency_key), and indexes (including deliveries on status and next_attempt_at). Add a `pg` pool in
> `src/db/pool.ts` and a `/health/ready` endpoint that checks the database. Explain every index and constraint.

**Verify:**
```
docker compose up -d
npm run migrate
npm run migrate        # second run should do nothing
```
Then look at the tables with `docker compose exec db psql -U postgres -c "\dt"` (adjust names to your compose file).

**Check yourself:**
1. Why is there a unique constraint on (tenant_id, idempotency_key) and what would break without it?
2. Why an index on deliveries (status, next_attempt_at)? What query does it speed up?
3. What is a connection pool and why not open a new connection per request?
4. Difference between liveness (`/health`) and readiness (`/health/ready`)?

**Interview angle:**
- "Why migrations?" Versioned, repeatable, reviewable schema changes; the same process in dev, CI and production.
- "How do you choose indexes?" From real queries: the worker's "due deliveries" query and lookups by foreign key.
  Verify with EXPLAIN later in Week 5. Indexes speed reads and slow writes, so do not add them blindly.
- "UUID or serial ids?" UUIDs are unguessable and safe to expose; serials are smaller and ordered. We expose ids in
  URLs, so UUIDs.

**Break it:** run `EXPLAIN` on the due-deliveries query with and without the index (once you have a few thousand
rows; ask Claude for a seed script).

**Record:** notes; entries for D3 (plain SQL) in your own words.

### Step 1.4: Tenants and API key authentication (HANDS-ON)

**Goal:** a tenant can be created, receives an API key once, and every `/v1` route requires a valid key.

**Why it matters:** this is Hookshot's front door. It is the most common security question in interviews: how do you
store credentials?

**You write first** (in `src/auth/apiKey.ts`), then run `/review-mine src/auth/apiKey.ts`:
- `generateApiKey()` returns `{ key, prefix, hash }`: 32 random bytes from `crypto.randomBytes`, encoded
  (for example `hk_live_<prefix>_<secret>`), plus a SHA-256 hash of the full key.
- `verifyApiKey(presented, storedHash)` compares hashes with `crypto.timingSafeEqual`.

**Prompt (after your version exists):**
> Plan step 1.4. I have written generateApiKey and verifyApiKey in src/auth/apiKey.ts. Review them with
> /review-mine first. Then plan: a `npm run tenant:create -- "Name"` script that inserts a tenant and prints the key
> once, and an Express auth middleware that reads `Authorization: Bearer <key>`, looks the tenant up by prefix,
> verifies the hash, and attaches the tenant to the request (typed). Add tests including a missing key, a wrong key
> and a valid key.

**Verify:**
```
npm run tenant:create -- "Test Co"      # copy the key
curl -i localhost:3000/v1/endpoints                          # 401
curl -i -H "Authorization: Bearer <key>" localhost:3000/v1/endpoints   # not 401
```
Look in the database: you should see only a prefix and a hash, never the key.

**Check yourself:**
1. Why do we store a hash and not the key? What happens if the database leaks?
2. Why is SHA-256 acceptable here when it would be wrong for user passwords?
3. What is a timing attack and how does `timingSafeEqual` help?
4. Why store a prefix?

**Interview angle:**
- "How do you store API keys?" Generated randomly, shown once, stored as a hash with a prefix for lookup, compared in
  constant time, rotatable. Passwords are different: low entropy, so use a slow, salted hash like bcrypt or argon2.
- "What would you add next?" Key rotation, scopes, last-used timestamps, revoking keys.

**Break it:** change the comparison to `===` on the strings and read why `/review-mine` objects. Log the key by
accident and see how easily secrets leak into logs; then add a test that logs never contain the key.

**Record:** notes; D5 in your own words.

### Step 1.5: Endpoints API

**Goal:** `POST /v1/endpoints`, `GET /v1/endpoints`, `DELETE /v1/endpoints/:id`, scoped to the authenticated tenant.

**Why it matters:** this is a complete, typical CRUD slice: validation, auth, ownership, database, tests. It also
introduces the per-endpoint signing secret used in Week 2.

**Prompt:**
> Plan step 1.5. Add Zod schemas and routes for creating, listing and deactivating endpoints. Generate a signing
> secret on creation (random, `whsec_` prefix) and return it only in the create response. Require https URLs in
> production config (allow http://localhost in development). Every query must filter by tenant_id. Keep route
> handlers thin: routes parse and respond, a service/repository layer does the work. Add tests for validation,
> auth, and that tenant B cannot see or delete tenant A's endpoints.

**Verify:** create two tenants; create an endpoint for one; confirm the other gets 404 for it.

**Check yourself:**
1. Why return 404 instead of 403 when another tenant's id is requested?
2. Why validate with Zod when TypeScript already has types?
3. Why keep route handlers thin?
4. Why must the signing secret be stored in a form we can read back (unlike API keys)?

**Interview angle:**
- "How do you validate input?" At the edge with a schema (Zod); types are erased at runtime so the compiler cannot
  protect you from a malformed request body. Reject unknown fields and oversized input.
- "How do you prevent one customer reading another's data?" Every query filters by tenant, enforced in one place
  and covered by tests that try to cross the boundary.

**Break it:** remove the tenant filter from one query and watch your cross-tenant test fail. That test is your safety net.

**Record:** notes; D6 limitation (secret storage) in your own words.

### Step 1.6: Events API with idempotency and fan-out (HANDS-ON)

**Goal:** `POST /v1/events` stores an event and one pending delivery per active endpoint, atomically and idempotently.
`GET /v1/events/:id` returns the event with its deliveries and their status.

**Why it matters:** this is the core write path and where reliability begins. Interviewers love idempotency.

**You write first** (the SQL and the function in `src/events/createEvent.ts`), then `/review-mine`:
- In one transaction: insert the event; on conflict of (tenant_id, idempotency_key) return the existing event and
  insert nothing; otherwise insert one delivery per active endpoint with `status = 'pending'` and
  `next_attempt_at = now()`.
- Think about this before coding: what if two identical requests arrive at the same instant?

**Prompt (after your version exists):**
> Plan step 1.6. I wrote createEvent in src/events/createEvent.ts. Run /review-mine on it. Then plan the route
> `POST /v1/events` (Zod body: type, payload object, optional Idempotency-Key header) returning 202 with the event
> id, and `GET /v1/events/:id` including deliveries. Add tests: new event creates N deliveries, repeated key returns the
> same event and creates no duplicates, two concurrent identical requests produce one event, tenant isolation.

**Verify:** send the same request twice with the same key; check the database has one event. Run the concurrent test.

**Check yourself:**
1. What is idempotency and why does an event API need it? (Think about a sender whose request times out and retries.)
2. Why use a database constraint rather than "check if exists, then insert" in code?
3. Why a transaction for the event plus deliveries? What would go wrong without one?
4. Why return 202 Accepted instead of 201 Created or 200?
5. Why is fan-out a separate `deliveries` table?

**Interview angle:**
- "Explain idempotency and how you implemented it." Same request repeated has the same effect as once. A unique
  constraint on (tenant, key) makes the database the arbiter, so races between concurrent requests are safe;
  the loser reads the existing row.
- "Why not check first, then insert?" A race: both checks pass, both inserts happen. Constraints are atomic.
- "What guarantee does your service give?" Accepted events are durably stored in the same transaction as their
  deliveries; delivery is at-least-once.

**Break it:** remove the unique constraint and rerun the concurrency test. Watch duplicates appear.

**Record:** notes; D4 in your own words. This step is the heart of your 30-second pitch.

### Step 1.7: Hardening and isolation tests

**Goal:** consistent protection on every route, proven by tests.

**Prompt:**
> Plan step 1.7. Add helmet, a JSON body size limit, and unknown-field rejection. Make sure logs never contain
> API keys, signing secrets or full payloads (add a test). Review the whole `/v1` surface for tenant isolation and
> list any route that does not filter by tenant. Add a short `docs/api.md` describing every endpoint with example
> requests and responses.

**Check yourself:** list the security controls so far from memory and what attack each stops.

**Interview angle:** "How would you secure this API?" Authentication (hashed keys), authorization (tenant
isolation), validation, size limits, safe logging, security headers, and later rate limiting and SSRF protection.

**Record:** notes; commit `feat: harden API and document endpoints`.

### Step 1.8: Wrap up Week 1

- Write the README v1: what it is, the architecture diagram, how to run locally, how to run the tests, and the list
  of endpoints. A stranger should be able to run it in 5 minutes.
- Run `/wrap-step 1.8`, then `/quiz Week 1`.
- Run `/mock-interview "week 1 project walkthrough 15"`. Add weak spots to your notes.
- Redraw `docs/architecture.md` from memory on paper. Compare. Fix gaps.
- Tag the release: `git tag v0.1.0 && git push --tags`.
- Fill in your first 30-second pitch in `docs/interview-notes.md`.

You are ready for Week 2 when you can answer every "Check yourself" question without looking.

---

## 5. Weeks 2 to 7: what you must be able to explain

Use the same loop each week: plan with Claude, build (hands-on pieces yourself), verify, quiz, record notes.

| Week | Focus | You must be able to explain | Typical interview question |
|---|---|---|---|
| 2 | Delivery engine | `SKIP LOCKED` and why two workers never take the same row; exponential backoff and jitter; HMAC signing and replay protection; delivery states; at-least-once | "What happens if the worker crashes mid-delivery?" (locked_until expires, the row becomes claimable again, so delivery may repeat) |
| 3 | Security and CI | SSRF and DNS rebinding; rate limiting; dependency and image scanning; what each CI stage catches | "What is SSRF and how did you stop it?" |
| 4 | Live deploy | Container image, non-root user, env config, Cloud Run scale-to-zero and cold starts, managed Postgres, secrets handling, cost limits | "How is it deployed and how would you roll back?" |
| 5 | Observability and load | Metrics vs logs vs traces; p95 vs average; queue depth; alerts; how you found and fixed a bottleneck; EXPLAIN | "How do you know your system is healthy?" |
| 6 | Kubernetes and AWS | Deployment, Service, ConfigMap, Secret, HPA; Terraform state and plan/apply; SQS and dead-letter queues; why Postgres vs SQS | "Why didn't you use SQS or Kafka?" |
| 7 | GenAI and polish | What the LLM sees and does not see (redact secrets), rate limits and cost, fallbacks when the model fails; the README and demo | "How did you use AI and what are the risks?" |

---

## 6. Interview readiness system

### 6.1 What interview-ready means
You can: draw the architecture from memory, explain every decision with alternatives, describe how each part fails,
walk through any file in the repo, and point to real numbers. Interviewers will probe the parts you wrote with an AI
assistant. The only defence is understanding.

### 6.2 Habits
- After every step: write your notes in your own words (3-5 lines).
- After every week: `/quiz`, then a `/mock-interview`, then update your weak spots list.
- Keep the 30-second pitch and the 2-minute deep-dive pitch current.
- Keep three STAR stories from real events in the project (a bug you found, a decision you reversed, something you
  measured and improved).

### 6.3 The two pitches
- 30 seconds: what it is, the hardest part, what you measured, where it is deployed.
- 2 minutes: the architecture in order of a request, two design decisions with alternatives, one failure scenario
  and how the system handles it, one result with a number.

### 6.4 Question bank (answer each in your own words; /quiz and /mock-interview draw from this)

API and design
- Why 202 Accepted for event creation?
- How do you version and evolve the API without breaking senders?
- How would you paginate the list endpoints and why not use offset for large tables?

Database
- Why a unique constraint instead of an application check?
- What does `FOR UPDATE SKIP LOCKED` do and what are its limits?
- How would you stop the events table growing forever?

Reliability and distributed systems
- At-most-once, at-least-once, exactly-once: which one is yours and why?
- Why exponential backoff, and why add jitter?
- What happens if the worker dies after sending the request but before recording the result?
- What is a dead-letter state and how does a customer recover from it?

Security
- How do you store API keys and why is that different from passwords?
- How does HMAC signing work and why include a timestamp?
- What is SSRF and what are its subtle cases (redirects, DNS rebinding, IPv6, internal metadata addresses)?
- How do you prevent cross-tenant data access?

Cloud and DevOps
- Walk me through your pipeline from commit to production.
- Why Cloud Run and Neon for the demo, and what would change on AWS?
- What are your cost controls and what happens if traffic spikes?

Testing
- What do you unit test and what do you integration test? Why a real Postgres in tests?
- How do you test concurrency?

Observability
- Which metrics matter for this service and what alerts would you set?
- Average vs p95 latency?

Behavioural
- What was the hardest bug? What would you do differently? How did you use an AI assistant, and how did you make sure
  you understood the code?

### 6.5 Resume bullet rules
- One line per achievement: what you built, with what, and a real measured result.
- Use numbers only from your own load tests and records (put them in `docs/results.md` when you measure them).
- Every technical word on the resume must be something you can explain for two minutes.

---

## 7. Working well with Claude Code

- Use plan mode for anything new, and read the plan critically. Ask "what are the alternatives?"
- Give it small, specific tasks. "Do step 1.5" is too big; "add the create-endpoint route with Zod validation" is right.
- If it makes a change you did not expect, ask why and revert if you cannot justify it (`git diff`, `git restore`).
- If you are stuck, paste the exact error and ask for the cause before the fix.
- When context gets long and responses drift, start a fresh session. CLAUDE.md and the docs keep the project memory.
- It can be wrong. Verify by running the commands. Treat every claim about library behaviour as something to check
  in the official docs.
- Do not paste real secrets into any prompt.

## 8. Troubleshooting

| Problem | Try |
|---|---|
| Import errors ending in `.js` | Normal for ES-module TypeScript. Imports use `.js` even though files are `.ts`. Ask `/teach NodeNext imports` |
| `docker compose` cannot connect | Docker Desktop must be running. Check `docker ps` |
| Port already in use | Another server is running. Stop it or change the port in `.env` |
| Tests interfere with each other | Use the separate test database and clean tables between tests |
| Claude edits too much | Go back to plan mode and say "smaller step, only these files" |
| You feel lost | Stop coding. Run `/teach` on the last thing built, then write your note. Slow is fine; understanding is the goal |
