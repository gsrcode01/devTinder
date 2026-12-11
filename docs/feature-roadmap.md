# DevTinder Feature Roadmap and Scaling

**Status** · Proposed for review  
**Date** · 2026-12-10  
**Product baseline** · [DevTinder PRD](./PRD.md)

## Release sequence

| Phase | Features, in delivery order | Exit criteria |
| --- | --- | --- |
| 1A · Discovery and connections | Keep existing account, profile, and swipe interfaces. Confirm public profile fields and the role taxonomy. Move skill and role filters to the API with stable pagination. Make Interested, Pass, Accept, and Decline consistent under retries. | A pilot member can find eligible profiles across pages and form one connection. Duplicate actions leave one consistent relationship. Empty, loading, and error states are distinct. |
| 1B · Complete the MVP | Persist plain-text conversations for accepted connections. Add block, profile and message reporting, and a restricted review workflow. Capture activation, acceptance, and conversation-start events. | Two connected members can exchange messages across reloads. A third account is denied access. Blocking prevents new interaction. An authorized reviewer can process a report. Measure the complete funnel without storing message text in analytics. |
| 2 · Improve activation and conversation | Consider opt-in connection notifications, lightweight collaboration intent, and more responsive message delivery. Prioritize using pilot data. | Each change addresses a measured drop-off or repeated pilot feedback. Monitor notification opt-outs and reports alongside conversion. |
| 3 · Expand discovery | Consider better ranking, project listings, and a dedicated co-founder flow after demand is established. | Each expansion has an identified audience, a workflow distinct enough to justify the work, and a measurable outcome. |

Phases 1A and 1B together deliver the PRD MVP. Existing design and navigation are the starting point. Premium, payments, badges, attachments, typing indicators, and read receipts remain deferred.

## What to measure as usage grows

| Signal | First response | When to consider more infrastructure |
| --- | --- | --- |
| Candidates disappear prematurely or users struggle to find matches | Measure eligible results, zero-result filters, and deduplication. Check pagination and filter correctness before changing ranking. | Consider a search index when indexed MongoDB queries cannot meet measured relevance or latency requirements. |
| Request or message failures rise | Inspect error rates, duplicate attempts, retry rates, and database query time. Fix state transitions and inefficient queries first. | Add API replicas if application resources remain saturated after query and connection-pool tuning. |
| Message delivery feels slow | Measure time from committed send to visibility for the recipient, plus active polling load. | Evaluate push delivery when polling exceeds its resource budget or misses the agreed freshness target. |
| Reports wait too long | Track reports per 100 accepted connections and age of the oldest open report. | Increase review capacity or improve review tooling before broadening the pilot. |

## Decisions before release

Approve the initial audience, role taxonomy and filter semantics, block history visibility, message retention, and report review ownership. Establish pilot baselines before committing to growth targets. See the [architecture and system design](./system-design.md) for proposed capacity assumptions and technical release gates.
\n\n