# Hookshot

A reliable webhook delivery service. Apps register endpoint URLs and send events. Hookshot stores each event,
delivers it with a signed HTTP POST, retries failures with exponential backoff and jitter, and moves events that
keep failing to a dead state. An API (and later a demo page) shows delivery status and every attempt.

This is a portfolio project for a fresher software engineer with a DevOps background. The developer must be able
to explain every file in an interview. Understanding matters more than speed or feature count.

Read GETTING-STARTED.md for the step-by-step guide, PLAN.md for the roadmap, docs/design-decisions.md for
decisions already made, and docs/architecture.md for the diagrams.

## Stack
- Node.js (current LTS), TypeScript in strict mode, ES modules (`"module": "NodeNext"`, imports end in `.js`)
- Express 5 (async handlers are supported; rejected promises reach the error handler)
- Zod for validation and config. Types come from `z.infer`
- PostgreSQL via the `pg` driver with plain SQL migrations in `migrations/`. No ORM (on purpose: SQL skill is
  part of the point, and the job queue needs hand-written queries)
- Postgres is also the job queue (`FOR UPDATE SKIP LOCKED`)
- Vitest + supertest for tests. k6 for load tests later
- pino / pino-http for logs, prom-client for metrics, helmet, express-rate-limit
- tsx for development, tsc for builds, ESLint + Prettier
- Docker + docker-compose locally. Production: Cloud Run + Neon. IaC later: Terraform (AWS), Kubernetes on kind

## Working agreement (learning mode: follow strictly)
1. Plan first. For every new step, propose a short plan (files, approach, what will be tested) and wait for my
   approval before editing anything.
2. Teach as you go. Before or after each change, explain the why in plain language: what it is, why it is here,
   the alternatives, and what could go wrong. Point to the exact file.
3. Small steps. One concern at a time. After each step say exactly what command to run to verify it.
4. Hands-on pieces are mine. Do NOT write these unless I explicitly ask: API key generation and hashing,
   HMAC signing/verification, backoff calculation, the idempotent insert, the SSRF check. Describe what the
   function must do, wait for my version, then review it honestly (use /review-mine).
5. Never invent numbers, benchmarks, test results or screenshots. Resume claims come only from real runs.
6. Prefer boring, readable code. No clever abstractions I could not explain to an interviewer.
7. Commit in small steps with clear messages (conventional commits). Do not commit or push unless I ask.
8. When a real choice is made, add an entry to docs/design-decisions.md. When something I should be able to explain
   is built, remind me to write it in my own words in docs/interview-notes.md. Do not write my notes for me.
9. If I seem to be accepting something I do not understand, slow down and ask me to explain it back.

## Security rules (non-negotiable)
- Validate all input with Zod at the edge. Reject unknown or oversized input.
- API keys are random, shown once, and stored only as a hash. Never log keys, secrets or full payloads.
- Outgoing deliveries are signed with HMAC-SHA256 over timestamp + body. Block SSRF: resolve DNS, then reject
  private, loopback and link-local addresses, and do not follow redirects blindly.
- Always filter by tenant_id. Cross-tenant access must be covered by tests and return 404, not 403.
- Timeouts on every outbound call. Rate limit per tenant.
- Secrets come from environment variables or a secrets manager. Never commit `.env`.

## Cost rules
- Everything must run on free tiers. Cap Cloud Run max instances and set a budget alert.
- Nothing may be left running on AWS after a demo. Always provide a `terraform destroy` path.

## Commands (update as the project grows)
- `npm run dev` start the API with reload
- `npm test` unit and integration tests
- `npm run lint`, `npm run typecheck`
- `docker compose up -d` start local Postgres (and later API and worker)
- `npm run migrate` apply SQL migrations

## Definition of done for any step
Typechecks, lint clean, tests pass, verified by me running the command, explained to me, logged in
docs/design-decisions.md if a real choice was made, and my own-words note added to docs/interview-notes.md.

## Slash commands in this project
/teach, /quiz, /review-mine, /wrap-step, /mock-interview (see .claude/skills/)
