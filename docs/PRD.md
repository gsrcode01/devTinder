# DevTinder Product Requirements Document

**Status** · Draft for review  
**Date** · 2026-12-10

## Problem and audience

Developers looking for a collaborator need a quick way to assess whether someone has relevant skills and is interested in working together. The proposed first audience is software developers seeking a coding partner for a side project, open-source contribution, or hackathon. Designers, other tech creators, and dedicated co-founder matching remain possible extensions. This audience priority is a proposal based on the existing skill-focused discovery experience.

## Product goal

Help a developer find a relevant profile, receive an accepted connection, and start a conversation about working together. DevTinder is a professional collaboration product. The existing React/Vite interface and Express/MongoDB application are the implementation baseline.

## Current repository baseline

These observations come from static inspection of the Desktop checkout. Runtime behavior and deployments were not verified.

| Area | Observed in source | Product gap |
| --- | --- | --- |
| Accounts and profiles | Signup, login, logout, profile view and edit, and password change routes | Confirm which profile details are required and which are visible to other members |
| Discovery | Paginated feed excludes the viewer and prior interactions. The UI filters loaded profiles by search, role, and skills | Define filter coverage across all eligible pages |
| Connections | Interest creates a pending request. The recipient reviews it. Accepted requests appear as connections for both users | Document the state transitions, duplicate handling, and retry behavior |
| Messaging | Messages loads accepted connections from the API. Conversation content lives in React state and includes simulated replies. The inspected backend has no messaging route | Persist and deliver messages under participant-only access |
| Verification | The README advertises badges but the review found no defined verification criteria | Define and verify the claim before exposing a badge |

## Proposed MVP requirements

| Area | Requirement | Acceptance criteria |
| --- | --- | --- |
| Accounts | Members can register, sign in, and sign out. Member-only pages and actions require an authenticated session. | Invalid input and failed sign-in show recoverable feedback. Signed-out requests cannot access member profiles, feeds, requests, connections, or messages. |
| Profiles | Members can edit their own display name, bio, photo, and skills and inspect the discovery fields of other members. | Valid edits remain after reload. A member can update only their own profile. Discovery responses exclude password data, session credentials, and private email addresses. |
| Discovery | Members can browse profiles and narrow results by role and skills. Each candidate supports explicit Interested and Pass actions. | Filters apply across the eligible candidate pool and remain applied on subsequent pages. Loading, no results, and retryable errors have distinct states. Core discovery and actions work by keyboard and touch. |
| Requests | Interested creates one pending request. Pass removes that candidate from discovery. The recipient can accept or decline. Acceptance creates one connection visible to both participants. | The sender cannot review their own request. Unrelated members cannot review it. Repeated or concurrent actions cannot create duplicate active requests or connections. Declined and passed pairs do not reappear in the MVP. |
| Messaging | Accepted connections can exchange plain-text messages in a private conversation. | Both participants can retrieve sent messages after reload. Pending, declined, and unrelated users cannot access a conversation. Empty messages are rejected. A failed send preserves the draft and offers a retry without duplicate delivery. |
| Member safety | Members can block another account and report a profile or message. | A block removes the pair from discovery and prevents new requests and messages. A report records the item and reason for an authorized reviewer. The reporting member receives confirmation. |

### Connection states

- A first Interested action creates a pending request.
- The recipient's acceptance creates a connection and enables messaging. A decline closes the request without enabling messaging.
- Pass is a discovery decision that does not produce an inbound request.
- A block overrides discovery, request, and messaging eligibility. Existing message visibility after blocking requires a product decision.

### Deferred scope

Premium plans, payments, dedicated co-founder matching, identity-verification badges, file attachments, typing indicators, and read receipts are outside the proposed MVP. Messaging delivery latency and transport are implementation decisions once the basic conversation contract is agreed.

## Success measures

- **Activation** · Share of new members who save a profile with a bio and at least one skill, then send their first request within seven days.
- **Request acceptance** · Share of requests accepted within seven days of sending. Report on requests old enough to observe the full window.
- **Conversation start** · Share of accepted connections that receive a first human-sent message within seven days of acceptance.
- **Guardrails** · Monitor request and message error rates, reports per 100 accepted connections, and time to first report review. Collect event metadata without message contents.

Set targets after a pilot establishes baseline rates and cohort size. Conversation start is the proposed primary measure because it captures whether an introduction led to contact.

## Open decisions

- Confirm the first audience and whether project intent should be required on profiles.
- Define the role taxonomy, where role data comes from, and how skill filters combine.
- Define blocking history visibility, report review ownership, and message retention.
- Confirm whether the first release needs notification delivery or profile verification.

## Review and delivery sequence

1. Approve the audience, MVP boundaries, and success measure.
2. Confirm the discovery, request, and profile visibility contracts against the existing source.
3. Specify messaging persistence and authorization, then define blocking and report review.
4. Validate the end-to-end flow with two participant accounts and a third nonparticipant account before release.

## References

- [Repository README](../README.md)
- [Initial product documentation review](./daily-work/2026-12-10.md)
- [Feed and connection queries](../Backend/src/routes/user.js)
- [Request transitions](../Backend/src/routes/requests.js)
- [Feed UI and client filters](../frontend/devTinderUI/src/pages/Feed.jsx)
- [Messages UI](../frontend/devTinderUI/src/pages/Messages.jsx)
\n\n