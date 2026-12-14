# Stage C — Post-Presentation Engineering Roadmap

Team 113 · Campus Early Support

All items below are explicitly **unimplemented** in the Stage A/B demonstration prototype and are kept disabled until engineered and independently verified.

## 1. Institutional Authentication & Server-Side Access Control

- Integrate institutional SSO (SAML / OIDC) with separate environments and databases for synthetic vs real student records.
- Enforce every `canAccess` and `projectForRole` rule on the server (API/RLS/object-field ACLs) rather than browser state.
- For any local fallback credentials, use Argon2id hashing, HttpOnly SameSite cookies, CSRF tokens, rate throttling, and lockout recovery.

## 2. Protected Note Storage & Governance

- Encrypt sensitive student notes and check-in records using approved institutional key management.
- Store redacted audit trails with monitored access and defined institutional retention/deletion schedules (without inventing legal retention periods).
- Support automated scheduled deletion jobs and verified withdrawal workflows.

## 3. Authorised LMS Webhooks & Production Integration

- Replace `lmsAdapter.ts` simulation with authorised read-only LMS scopes, signed webhook verification, timestamp validation, replay protection, exponential retry limits, and dead-letter review.
- Build Canvas and Moodle connectors only after the canonical observation contract and consent verification are frozen.
- Map `DemoWorkflowAdapter` to a verified ServiceNow sandbox:
  - Support request -> Case or approved custom record
  - Selected desk -> Assignment group
  - Owner -> Assigned agent
  - Due date -> Configured follow-up workflow
  - Outcome & feedback -> Configured resolution and feedback records
  - Reopened -> Approved state transition in target instance
  - Submission token -> Integration correlation reference

## 4. Service Ownership, Safeguarding & Accessibility Audit

- Establish real desk ownership, on-call rotas, verified campus helpline numbers, and official ICC / Anti-Ragging Committee links.
- Complete institutional accessibility (WCAG 2.1 AA) and safeguarding reviews prior to any student pilot.

## 5. Offline Evaluation & Consented Pilot Measurement

- Evaluate the attendance change rule on scripted synthetic histories against a configurable fixed threshold and a no-prompt control (retaining manual and urgent access), tracking false prompts, missed scripted shifts, and time to first prompt.
- In a future consented pilot, measure real response time, confirmed help rate, feedback response rate, and reopen rate — never presenting Stage A/B synthetic numbers as real impact.
