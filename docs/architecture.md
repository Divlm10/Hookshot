# Architecture

Keep this file up to date. If you cannot redraw it from memory, you are not interview ready yet.

## Components

```mermaid
flowchart LR
  S[Sender app] -->|POST /v1/events with API key| API[Express API]
  API -->|insert event and deliveries in one transaction| DB[(PostgreSQL)]
  W[Worker process] -->|claim due deliveries, SKIP LOCKED| DB
  W -->|signed POST| R[Customer endpoint]
  W -->|record attempt, schedule retry or mark dead| DB
  D[Developer or demo page] -->|GET event status| API
```

One codebase, two processes: the API (accepts and reports) and the worker (delivers). They share only the database.
That lets you scale workers separately from the API.

## Data model

```mermaid
erDiagram
  TENANTS ||--o{ ENDPOINTS : owns
  TENANTS ||--o{ EVENTS : sends
  EVENTS ||--o{ DELIVERIES : fans_out_to
  ENDPOINTS ||--o{ DELIVERIES : receives
  DELIVERIES ||--o{ DELIVERY_ATTEMPTS : has
  TENANTS {
    uuid id PK
    text name
    text api_key_prefix
    text api_key_hash
    timestamptz created_at
  }
  ENDPOINTS {
    uuid id PK
    uuid tenant_id FK
    text url
    text signing_secret
    boolean is_active
    timestamptz created_at
  }
  EVENTS {
    uuid id PK
    uuid tenant_id FK
    text type
    jsonb payload
    text idempotency_key
    timestamptz created_at
  }
  DELIVERIES {
    uuid id PK
    uuid event_id FK
    uuid endpoint_id FK
    text status
    int attempt_count
    timestamptz next_attempt_at
    timestamptz locked_until
    text last_error
  }
  DELIVERY_ATTEMPTS {
    uuid id PK
    uuid delivery_id FK
    timestamptz attempted_at
    int http_status
    int latency_ms
    text error
  }
```

Key constraints: unique (tenant_id, idempotency_key) on events; index on deliveries (status, next_attempt_at)
for the worker's claim query; foreign keys indexed.

## Delivery states

pending -> in_progress -> succeeded
pending -> in_progress -> pending (retry with later next_attempt_at)
pending -> in_progress -> dead (after max attempts)

## Request lifecycle: sending an event

1. Sender calls POST /v1/events with an API key and a JSON body.
2. API authenticates (hash lookup), validates the body (Zod), inserts the event and one delivery per active
   endpoint inside one transaction. A repeated idempotency key returns the original event.
3. API answers 202 Accepted. Delivery is asynchronous, so we do not make the sender wait.
4. Worker claims due deliveries, signs the payload, POSTs to the customer's URL with a timeout, records the attempt.
5. Success marks the delivery succeeded. Failure schedules a retry with exponential backoff and jitter, or marks it
   dead after the maximum attempts.
