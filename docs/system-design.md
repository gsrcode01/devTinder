# DevTinder Architecture and System Design

**Status** · Proposed for review  
**Date** · 2026-12-10  
**Inputs** · [PRD](./PRD.md) and [feature roadmap](./feature-roadmap.md)

## Architecture

Keep the React/Vite frontend and a single Express API with explicit modules for accounts, profiles, discovery, connections, messaging, and moderation. MongoDB through Mongoose remains the system of record. The README lists Vercel, Render, and MongoDB Atlas. Verify the actual environments and configuration before rollout.

```mermaid
flowchart LR
    Web["React / Vite browser client"] -->|HTTPS JSON| API["Express API"]
    Reviewer["Authorized reviewer"] -->|HTTPS JSON| API
    API --> DB[("MongoDB")]
    API --> Metrics["Operational metrics and product events"]
```

The browser uses Redux for UI and fetched data. The API owns authorization, validation, state transitions, and response projections. Keep existing route contracts compatible during migration. New endpoints use opaque cursor tokens, bounded page sizes, and consistent error codes. Reuse existing session middleware and confirm production credential handling, origin policy, and logout semantics before rollout.

## Data model and indexes

| Data | Proposed storage and guarantees |
| --- | --- |
| Profiles | Keep User documents. Use a public field allowlist and normalized roles and skills. Evaluate separate role and skill indexes against representative filter and sort queries. |
| Relationships | Extend the current connection record with a canonical unordered pair key and a unique index. Preserve sender, recipient, and status. Index received requests by recipient and status, and participant-scoped reads by participant and status. Store directional block flags on the same pair record so blocks and interactions can be serialized. |
| Messages | Store individual messages in a separate collection keyed by relationship ID. Index relationship ID and descending message ID for history. Add a unique key on relationship ID, sender ID, and client message ID to deduplicate retries. |
| Reports | Store reporter, target type and ID, reason, status, timestamps, and restricted review history. Index status and creation time for the review queue. Restrict access to report evidence and define retention before launch. |

## Core flows

### Discovery

Add server-side role and skill filters. Include filters and sort position in the cursor and reject cursors reused with different filters. Use a deterministic sort with a unique tie-breaker. Evaluate candidate records in bounded batches and check each batch against interactions and blocks for the viewer. Advance the cursor to the last evaluated candidate, including when a bounded scan returns an empty page with more candidates available. Apply the public profile projection on the server. Keep the existing offset endpoint behavior during client migration.

### Connections and blocking

An atomic upsert by canonical pair key handles Interested or Pass. A recipient-only conditional update transitions Interested to Accepted or Declined. Retry of an identical action returns the prior outcome. Incompatible transitions return a conflict. Read accepted relationships from the same canonical records so acceptance does not rely on a second write to create a connection. Blocking sets the caller's directional flag and prevents interactions in either direction. Enforce it in discovery and on server actions, including when a browser has stale state.

### Messages and moderation

Proposed endpoints are GET /conversations, GET /conversations/:relationshipId/messages, and POST /conversations/:relationshipId/messages. The API checks membership and relationship eligibility. Within a database transaction, sending a new message conditionally updates the accepted and unblocked relationship record and inserts the message. A block writes the same record, serializing it with concurrent sends. Retry transient transaction errors and resolve a duplicate client message ID to the committed message when authorized. Poll only the visible active conversation for newer messages, back off after errors, and fetch missed messages after reconnecting. History visibility after blocking needs approval. The initial release should deny normal history reads on a blocked pair until that policy is agreed.

Proposed moderation endpoints include POST /blocks and POST /reports, with a restricted queue and review action. Validate that a reporter can reference the target, capture the review outcome, and keep reviewer actions auditable. Keep evidence and message contents out of operational logs and product events.

## Capacity and scaling

Use the following as planning inputs only. A pilot with 1,000 daily active users, 10 feed fetches per user, and 5 messages per user would generate roughly 10,000 feed reads and 5,000 message writes per day. At 100 simultaneously open conversations and one poll every 10 seconds, active polling adds about 10 reads per second. These illustrative counts omit history, reconnect bursts, and connection actions.

Track endpoint p95 latency, error rate, database query time, documents scanned per returned profile, database pool pressure, and write-to-read message freshness. Use a provisional pilot objective of p95 below 500 ms for API feed reads and message writes, measured separately from message freshness. Recalibrate these targets after observing pilot traffic. Inspect query plans before adding indexes. Add app replicas when application resources remain the bottleneck. Consider a search service, a worker for deferred notifications, or push delivery only when observed load or feature requirements justify each. Validate data recovery through a restore exercise before broader rollout.

## Migration and verification plan

1. Audit existing relationship records for reverse-direction duplicates and conflicts. Record and review the reconciliation rule before backfilling canonical keys. Coordinate write cutover with unique-index enforcement so legacy writes cannot reintroduce duplicates.
2. Add indexed discovery and connection behavior first. Exercise pagination with filtering, deletions, and interactions between page requests. Check old clients during the transition.
3. Add conversation storage and participant checks, followed by blocking, reporting, and a reviewer workflow. Roll out the messaging UI behind a release flag when its backing API is available. Keep simulated conversations out of persistent storage.
4. Before pilot release, verify duplicate retries, concurrent acceptance, blocking versus message sends, outsider denial, recovery after reload, and representative load. Monitor the funnel and operational signals before expanding access.

## Open decisions

Confirm role taxonomy, message and report retention, block history visibility, reviewer permissions and ownership, pilot latency goals, and production deployment configuration. The repository has not been changed to implement this design.

## Source references

- [API entry point](../Backend/src/app.js)
- [Connection model](../Backend/src/models/connectionRequest.js)
- [Request routes](../Backend/src/routes/requests.js)
- [Feed and connection queries](../Backend/src/routes/user.js)
- [Messages page](../frontend/devTinderUI/src/pages/Messages.jsx)
\n\n