# Threat Model

## Project Overview

OceanGuard is a public-facing ocean monitoring and cleanup platform with a React + TypeScript + Vite frontend and an Express backend backed by PostgreSQL via Drizzle, with MongoDB mirroring and multiple external AI/voice/data providers. Users can browse environmental data, submit community actions, view cleanup operations, generate AI reports and briefings, and trigger operational workflows such as outreach calls and job generation.

For production scanning, the authoritative entry points are `server/index.ts`, `server/routes.ts`, `server/chatbot.ts`, `server/reports.ts`, `server/liveops.ts`, `server/voice.ts`, `server/trust.ts`, `server/forecast.ts`, and `server/drone.ts`. The mockup sandbox is not production, and unregistered routes under `server/replit_integrations/*` should be treated as out of scope unless later proven reachable. Assume `NODE_ENV=production` in production and TLS is handled by the platform.

## Assets

- **Operational data and integrity** -- cleanup operations, alerts, donations, school scoreboard actions, job listings, and application workflows. Unauthorized changes can manipulate public metrics, trigger real-world actions, or corrupt the platform's operational state.
- **Personal and contact data** -- donor names, wallet addresses, applicant names/emails/phones/experience, cleanup call phone numbers, and call transcripts. Exposure would create privacy, harassment, and compliance risk.
- **Third-party service budgets and credentials** -- OpenAI, Groq, Gemini, ElevenLabs, Snowflake, Twilio, MongoDB, and Solana integrations. Public abuse of server-side callers can turn the application into a spend-amplifying proxy even when secrets are not directly disclosed.
- **Server-side network reachability** -- backend-originated fetches and outbound provider calls can reach internal or privileged destinations that browsers cannot. This matters for SSRF and webhook trust decisions.
- **Audit and operational logs** -- API response logs and provider logs may contain sensitive response bodies, phone numbers, transcripts, or application records. These logs are security-relevant because they aggregate data across requests.

## Trust Boundaries

- **Browser to Express API** -- all frontend requests cross from an untrusted client into the backend. The client is fully public and cannot be trusted to enforce permissions.
- **Public to privileged operations** -- some routes are informational, while others change application state, review submissions, trigger calls, or invoke paid AI services. This boundary must be enforced server-side.
- **Express API to PostgreSQL / MongoDB** -- the server can read and mutate all stored operational and personal data. Missing authorization or overbroad responses at the API layer directly expose the backing data stores.
- **Express API to external providers** -- the backend calls OpenAI, Groq, Gemini, Snowflake Cortex, ElevenLabs, Twilio, Solana devnet, and arbitrary URLs from settings. These calls spend money, act with server trust, and may reach destinations unavailable to clients.
- **External webhook/provider callbacks to Express** -- Twilio callback routes rely on provider identity. Signature validation and endpoint exposure matter because those callbacks can affect call state and transcript handling.
- **Production vs dev/demo-only code** -- demo features and unregistered integration routes should not consume scan time unless production reachability is shown. Production-registered demo endpoints are still in scope if they can be exercised in production.

## Scan Anchors

- **Production entry points:** `server/index.ts`, `server/routes.ts`, `server/chatbot.ts`, `server/reports.ts`, `server/liveops.ts`, `server/voice.ts`, `server/trust.ts`, `server/forecast.ts`, `server/drone.ts`.
- **Highest-risk code areas:** `server/routes.ts` for sensitive CRUD and operational endpoints; `server/chatbot.ts`, `server/reports.ts`, `server/liveops.ts`, `server/voice.ts` for public AI/voice spend; `server/index.ts` and `server/calling.ts` for logging of sensitive outputs.
- **Public vs privileged surfaces:** frontend routes are public, including `/scoreboard/admin`; there is currently no shared authentication or role-enforcement layer on the production API surface.
- **Usually ignore unless proven reachable:** `server/replit_integrations/*` and other mock/demo-only paths not registered from `server/index.ts` / `server/routes.ts`.

## Threat Categories

### Spoofing

OceanGuard exposes a broad set of production API routes without a shared authentication mechanism. In this project, spoofing primarily means an arbitrary internet user being treated as an operator, reviewer, or privileged workflow initiator simply by sending HTTP requests. All endpoints that expose non-public records, review submissions, mutate operational settings, or trigger provider-backed actions MUST require server-enforced authentication and, where relevant, role checks. Provider callbacks such as Twilio webhooks MUST verify provider identity before accepting state changes.

### Tampering

The platform stores high-value operational state: cleanup records, donations, scoreboard reviews, job listings, and applications. Because the browser is untrusted, any state transition that affects public metrics, staffing, funding, or outreach MUST be authorized on the server and derived from validated inputs. Settings that influence downstream network behavior, such as externally fetched URLs, MUST be constrained to an allowlist or equivalent safe policy rather than accepting arbitrary user-controlled destinations.

### Information Disclosure

The API serves records that include applicant PII, donor identifiers, call metadata, and live transcripts. This project also logs JSON API responses in `server/index.ts`, which means overly broad responses can become persistent log disclosure as well as direct API disclosure. Endpoints returning personal or operationally sensitive data MUST be scoped to authorized users, MUST minimize fields to what the caller actually needs, and MUST NOT emit sensitive response bodies or phone numbers into logs. Errors and diagnostics MUST avoid exposing internal details beyond what an external caller needs.

### Denial of Service

Several public routes invoke expensive external services or generate large streamed responses, including AI chat, AI reports, Snowflake analysis, job generation, and voice synthesis. In this application, DoS includes both traditional resource exhaustion and third-party billing exhaustion. Public endpoints that trigger provider calls or high-cost computation MUST enforce authentication or strict rate limiting, request-size controls, and conservative output limits. Server-side fetches and external calls MUST use bounded timeouts and avoid attacker-controlled fan-out.

### Elevation of Privilege

The highest-risk privilege boundary in OceanGuard is between ordinary public visitors and admin-like functions such as reviewing scoreboard actions, inspecting applicant/call records, changing settings, and initiating outreach calls. Frontend labels like “admin” do not provide real protection; privilege separation MUST be enforced on the server for every sensitive route. Any route that exposes records by identifier or query parameter MUST verify the caller is allowed to access that specific object, not merely that the object exists.

### Repudiation

Sensitive workflow actions such as approving school actions, updating job applications, changing settings, and initiating calls currently rely on request handling without an authenticated actor context. For this project, those operations MUST produce audit trails that identify who performed the action, when it occurred, and what changed. Logs should support accountability without storing raw sensitive payloads that create secondary disclosure risk.
