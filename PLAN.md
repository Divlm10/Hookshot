# Hookshot roadmap (about 7 weeks)

Tick items off as you go. Each week ends with something that runs, is committed, and is explained in your
interview notes. Step numbers match GETTING-STARTED.md.

## Week 0: Setup and warm-up (2-3 days)
- [ done ] Tools installed, repo created and pushed to GitHub, Claude Code working in VS Code
- [ ] Read GETTING-STARTED.md sections 1-3 and the architecture doc
- [ ] Refresh SQL: indexes, transactions, row locks, unique constraints

## Week 1: Core API
- [ ] 1.1 Project skeleton (TypeScript strict, ESLint, Vitest, Express, /health)
- [ ] 1.2 App structure: config, logging, error handling, request ids
- [ ] 1.3 Docker Compose, Postgres, migrations, schema
- [ ] 1.4 Tenants and API key auth (hands-on piece)
- [ ] 1.5 Endpoints API (register, list, delete)
- [ ] 1.6 Events API with idempotency and fan-out (hands-on piece)
- [ ] 1.7 Hardening and tenant isolation tests
- [ ] 1.8 README v1, docs updated, quiz, mock interview, tag v0.1.0

## Week 2: Delivery engine
- [ ] Worker process claims due deliveries with `FOR UPDATE SKIP LOCKED`
- [ ] HMAC-SHA256 signing with timestamp header (hands-on piece)
- [ ] Retries with exponential backoff and jitter, max attempts, dead state (hands-on piece)
- [ ] Attempt records: status code, latency, error
- [ ] Tests: success, fail then succeed, permanent failure, duplicate event, two workers at once

## Week 3: Security and CI
- [ ] SSRF protection with tests (hands-on piece)
- [ ] Rate limiting per tenant, size limits, timeouts
- [ ] GitHub Actions: typecheck, lint, test, dependency audit, container scan
- [ ] Dependabot enabled

## Week 4: Live demo
- [ ] Small production Dockerfile (non-root)
- [ ] Neon database, Cloud Run service, secrets, max instances capped, budget alert
- [ ] Demo page: send a test event, watch attempts and retries
- [ ] CI deploys on merge to main; end-to-end check against the live URL

## Week 5: Observability and performance
- [ ] Prometheus metrics, Grafana dashboard, two or three alerts
- [ ] k6 load test, one real bottleneck found and fixed, before/after numbers recorded in docs/results.md
- [ ] Indexes reviewed with EXPLAIN, cleanup of old events

## Week 6: Kubernetes and AWS (bonus, can slip)
- [ ] Kubernetes manifests tested on kind in CI
- [ ] Terraform for AWS (ECS Fargate, RDS, SQS + dead-letter queue): apply once, screenshot, destroy

## Week 7: GenAI and polish
- [ ] "Explain this failure" using the Claude API, rate-limited and optional
- [ ] README with architecture diagram, live link, how to run, design decisions, measured results
- [ ] 2-minute demo video, one write-up of a real problem solved, resume bullets from measured numbers
