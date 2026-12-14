# Design decisions

One entry per real choice. Format: Problem, Options, Choice, Why, Trade-offs. Rewrite the "why" in your own words
once you understand it. Interviewers love "what I considered and why I chose this".

---

## D1. Express 5 instead of Fastify or NestJS
- Problem: which web framework?
- Options: Express 5, Fastify, NestJS.
- Choice: Express 5 with TypeScript.
- Why: I already know Express. It is the most common in job posts, so it is the easiest to defend. Express 5
  forwards rejected promises from async handlers to the error handler, which removes the old try/catch boilerplate.
- Trade-offs: Fastify is faster and has built-in schema validation. NestJS gives structure but has a steeper
  learning curve. For this project, depth matters more than framework speed.

## D2. PostgreSQL as the job queue
- Problem: how do we hold work for the delivery worker?
- Options: Redis (BullMQ), a cloud queue (SQS), Postgres with `FOR UPDATE SKIP LOCKED`.
- Choice: Postgres.
- Why: One less moving part, free to host (Neon), the queue and the data live in one transaction, and it is a
  real production pattern. Rows claimed by one worker are skipped by others.
- Trade-offs: Polling adds some latency and database load. At very high volume a dedicated queue wins. We document
  an AWS version with SQS later to show we understand the alternative.

## D3. Plain SQL with `pg`, no ORM
- Problem: how do we talk to the database?
- Options: Prisma, Drizzle, plain SQL.
- Choice: plain SQL and numbered migration files.
- Why: Shows real SQL skill. The queue claim query and the idempotent insert are easier to reason about as SQL.
- Trade-offs: More typing and no automatic types from the schema. We type rows with Zod or hand-written types.

## D4. At-least-once delivery
- Problem: what delivery guarantee do we offer?
- Options: at-most-once, at-least-once, exactly-once.
- Choice: at-least-once, with a stable event id and signature so receivers can deduplicate.
- Why: Exactly-once over a network is not achievable in general. A retry after a lost response may deliver twice.
- Trade-offs: Receivers must be idempotent. We document that clearly.

## D5. API keys: random token, stored as SHA-256 hash
- Problem: how do tenants authenticate and how do we protect keys if the database leaks?
- Choice: generate 32 random bytes, show the key once, store only a hash plus a short prefix for lookup, compare
  with a timing-safe function.
- Why: The key is high-entropy, so a fast hash is fine. Slow hashes like bcrypt exist for low-entropy human
  passwords. A leaked database does not leak usable keys.
- Trade-offs: Keys cannot be recovered. Lost keys must be rotated.

## D6. HMAC-SHA256 signatures over timestamp + body
- Problem: how can a receiver verify the request is really from us and not replayed?
- Choice: sign `timestamp.body` with a per-endpoint secret and send both in headers. Receivers check the
  signature and reject old timestamps.
- Trade-offs: We must store the signing secret in a recoverable form (we need it to sign). Mitigation: encrypt at
  rest with an application key later. Documented as a known limitation.

## D7. One codebase, two processes (API and worker)
- Problem: how do we structure the system?
- Choice: the same repo builds two entry points: `server` and `worker`, sharing the database.
- Why: Independent scaling and failure isolation without the overhead of microservices.

## D8. TypeScript pinned to 6.0, not 7.0
- Problem: TypeScript 7.0 (the new native compiler) is the latest release, but the current typescript-eslint
  (8.x) only supports TypeScript below 6.1. Installing 7.0 would break linting.
- Options: TypeScript 7.0 without typescript-eslint; TypeScript 7.0 with a pre-release typescript-eslint;
  TypeScript 6.0 with the stable typescript-eslint.
- Choice: TypeScript `~6.0.3` (patch updates only) with stable typescript-eslint.
- Why: Linting is part of our definition of done, and stable tooling beats the newest compiler for a learning
  project. The language features we use are the same in 6.0 and 7.0.
- Trade-offs: Slower type-checking than 7.0's native compiler (irrelevant at this project size). Revisit when
  typescript-eslint supports TypeScript 7.
