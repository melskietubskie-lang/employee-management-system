# Qualitative Risk Assessment Plan

**System:** Employee Management System (EMS)
**Stack:** React 19 + TypeScript + Vite (SPA) · Chakra UI v3 · Supabase (PostgREST + PostgreSQL) · deployed as a static site
**Document owner:** Development team
**Version:** 1.0

---

## 1. Purpose & Scope

This plan identifies the assets that matter in the EMS, pairs them with realistic threats and
vulnerabilities, scores each risk on a **5×5 Likelihood × Impact** matrix, prioritises remediation, and
explains the controls that were implemented. It covers the whole request path: the React client, the
login/session flow, the Supabase REST API and its Row Level Security (RLS) policies, and the
`ems-employees` / `ems-users` tables.

**In scope**

- The `ems-employees` table: names, `email`, `phone`.
- The `ems-users` table: account records, `is_admin`, password salt/hash.
- Login, logout, session handling and role-based access.
- The Supabase REST API, the public anon key and RLS.
- The client bundle and the values injected from `.env`.
- Employee Add/Update form input and the data pipeline around it.

**Out of scope (stated for honesty)**

- Supabase platform internals, network provider security and physical security.
- Any backend/server the team does not operate.
- No custom employee columns (e.g. department, salary) were added, so none are assessed here.

---

## 2. Methodology

Risks are scored qualitatively:

```
Risk Score = Likelihood (1-5) x Impact (1-5)          range 1-25
```

| Rating | Score | Action threshold |
| --- | --- | --- |
| **Low** | 1–4 | Accept; monitor. Review annually. |
| **Medium** | 5–9 | Mitigate where cheap; review quarterly. |
| **High** | 10–15 | Fix within 30 days; compensating controls until then. |
| **Critical** | 16–25 | Immediate action; do not ship to production without a decision. |

**Likelihood**

| Value | Meaning |
| --- | --- |
| 1 | Rare – would require unusual circumstances |
| 2 | Unlikely – plausible but not expected |
| 3 | Possible – could happen in a normal year |
| 4 | Likely – expected to happen |
| 5 | Almost certain – inherent to the current design |

**Impact**

| Value | Meaning |
| --- | --- |
| 1 | Negligible – cosmetic |
| 2 | Minor – limited internal inconvenience |
| 3 | Moderate – operational disruption, reputational hit |
| 4 | Major – privacy breach of SPI, data corruption, regulatory exposure |
| 5 | Severe – mass PII breach, full data loss, legal action |

**Sensitive Personal Information (SPI)** here means `phone` (a privacy-sensitive contact identifier) and
`email` when paired with a named employee. `ems-users` password material is treated as a credential asset.

---

## 3. Asset Identification

| ID | Asset | What it is | Classification | Why it matters |
| --- | --- | --- | --- | --- |
| A1 | `ems-employees` records | Name, email, phone of every employee | Confidential / PII | Aggregated, it is a target list for phishing and identity theft |
| A2 | `email` field | Work email address per employee | SPI / PII | Enables phishing and account enumeration |
| A3 | `phone` field | Mobile number per employee | SPI / PII | Direct channel for smishing, doxxing, SIM-swap attempts |
| A4 | `ems-users` accounts | `full_name`, `email`, `is_admin`, `password_salt`, `password_hash` | Confidential / credential | Compromise grants application access and privilege |
| A5 | Authentication & session flow | Login form, PBKDF2 verification, `localStorage` session | Critical function | The only gate between anonymous visitors and employee data |
| A6 | Supabase REST API + anon key + RLS | Public endpoint protected by the anon key and RLS policies | Critical function | Every read/write flows through it; misconfigured RLS exposes everything |
| A7 | Client bundle & `.env` values | `VITE_SUPABASE_*`, `VITE_PHONE_KEY` | Public by design | Anything in the bundle is readable by users, so it cannot be trusted as a secret |
| A8 | Employee Add/Update form | Free-text inputs bound to database columns | Integrity boundary | Untrusted input reaches storage |
| A9 | Data integrity & availability | Consistency and reachability of employee data | Operational | Loss or corruption blocks normal HR work |

---

## 4. Threat & Vulnerability Analysis

| # | Asset | Threat | Vulnerability (current design) | Existing / planned control |
| --- | --- | --- | --- | --- |
| T1 | A1/A2/A3 | Anonymous bulk exfiltration of employee data | `ems-employees` RLS policies grant `anon` `select` on all rows | Documented as residual; roadmap: Supabase Auth + JWT-based RLS |
| T2 | A1 | Anonymous tampering / deletion | RLS grants `anon` `insert`/`update`/`delete` | Same as T1; restricted app UI but the API is open |
| T3 | A3 | Phone numbers exposed at rest | Phone stored in plaintext | AES-GCM encryption before insert/update |
| T4 | A3 | Decrypting stolen ciphertext | Encryption key ships in the client bundle | Defense-in-depth only; roadmap: pgcrypto / Vault / server-side key |
| T5 | A4 | Offline cracking of exposed hashes | Hashes reachable if `select=*` is used against the open API | Never select hash columns in lists; PBKDF2 (210k) slows cracking; roadmap: separate credentials table + login RPC |
| T6 | A5 | Brute force / credential stuffing | No server-side rate limiting or lockout | Strong-ish PBKDF2 + generic error messages; roadmap: rate limits, MFA |
| T7 | A5 | Bypass of login and role checks | Auth and RBAC are enforced in the browser; `localStorage` is editable | Route guards + role checks; roadmap: server-enforced RBAC |
| T8 | A5 | Session theft via XSS | Session token in `localStorage` is readable by injected script | React auto-escaping, no `dangerouslySetInnerHTML`, input validation; roadmap: CSP + httpOnly cookies |
| T9 | A8 | Stored XSS through employee fields | No validation; fields rendered in the table | Shared validators + React escaping; no raw HTML rendering |
| T10 | A8 | Bad or oversized data, broken records | No validation, only browser hints | Full client-side validation with inline feedback |
| T11 | A5 | Weak, reused admin passwords | Human-chosen passwords | Policy (≥8, letter + number) on creation; PBKDF2; roadmap: MFA |
| T12 | A1/A5 | Direct-URL access to protected screens | No guards in the starter app | `RequireAuth` / `RequireAdmin` route guards |
| T13 | A2/A3 | Non-admin sees email/phone | Table always rendered every column | Role-aware columns and role-aware `select=` |
| T14 | A5/A6 | Man-in-the-middle | App must be served over HTTPS | Render provides HTTPS; Web Crypto refuses insecure contexts |
| T15 | A4 | Insider / over-privileged admin abuse | Admins can read and change everything | Least-privilege roles; roadmap: audit logging, separation of duties |
| T16 | A1 | Data loss from failed writes hidden by UI | Optimistic state updates and fake fallback IDs | Mutations only update state on success; errors surfaced |
| T17 | A5 | Credential phishing | Users can be tricked into entering credentials on a fake page | Generic errors, user awareness; roadmap: MFA |
| T18 | A6 | API abuse / denial of service | Public anon endpoint | Supabase platform limits; roadmap: rate limiting, WAF |
| T19 | A1/A3 | PII in logs/backups | Database and platform backups | Encryption at rest, restricted DB access; document retention |
| T20 | A7 | Secrets committed to the repo | Developers may commit `.env` | `.gitignore` covers `.env`; `.env.example` provided |

---

## 5. Risk Register (5×5 Scoring)

| ID | Asset & Threat Scenario | L | I | Score | Rating & Action | Justification / Rationale |
| --- | --- | --- | --- | --- | --- | --- |
| R1 | A1/A2/A3 – Public RLS allows anonymous read of all employee PII | 5 | 5 | **25** | **Critical** – immediate decision | The anon key is public by design and the starter policies allow `select` to anyone, so exposure is not hypothetical. A full employee list with emails and phones is a mass-PII event (legal and reputational). This is the top residual risk. |
| R2 | A1 – Public RLS allows anonymous insert/update/delete | 4 | 5 | **20** | **Critical** – immediate decision | Same open policies; one malicious request can corrupt or wipe the dataset. Likelihood is one step below R1 only because it needs intent, not just a key. |
| R3 | A3 – Phone numbers stored in plaintext | 3 | 4 | **12** | **High** – fixed | Plaintext SPI in any dump or backup is directly readable. Possible in a normal year given DB access/backup exposure; major because phone is SPI. **Control:** AES-GCM on insert and update. |
| R4 | A3 – Stolen ciphertext decrypted with the bundled key | 4 | 4 | **16** | **Critical** – residual, mitigate | `VITE_*` values are shipped to every browser, so an attacker who obtains ciphertexts can also obtain the key. High likelihood, major impact. Accepted for this assignment; roadmap: server-side encryption. |
| R5 | A4 – Password hashes readable through the REST API | 4 | 4 | **16** | **Critical** – residual, mitigate | The open `ems-users` read policy exposes hashes if queried directly. Offline cracking is major. **Controls:** hashes never selected by the UI, PBKDF2, per-user salts. |
| R6 | A5 – Brute force / credential stuffing | 4 | 3 | **12** | **High** – partial | Internet-facing login with no lockout is routinely probed. Impact is moderate: one account, still gated by a hash, but admin accounts are high value. Roadmap: rate limiting + MFA. |
| R7 | A5 – Client-side auth/RBAC bypass | 4 | 3 | **12** | **High** – residual | Anyone can edit `localStorage` or call the API directly. The UI controls are not a security boundary. Roadmap: JWT + RLS. |
| R8 | A5 – Session theft via XSS | 3 | 4 | **12** | **High** – partial | A single XSS flaw would leak the stored session. Possible; major because it grants the victim's role until logout. **Controls:** React escaping, validation, no raw HTML. Roadmap: CSP. |
| R9 | A8 – Stored XSS through employee input | 3 | 4 | **12** | **High** – fixed | Free-text fields rendered in the UI are the classic vector. **Control:** strict validation on names/email/phone plus React's default escaping. |
| R10 | A8 – Invalid or oversized input corrupts data | 4 | 3 | **12** | **High** – fixed | Without validation, malformed records and oversized payloads are expected. **Control:** required fields, character sets, length caps, email/phone formats. |
| R11 | A5 – Weak or reused admin password | 3 | 4 | **12** | **High** – partial | Humans reuse passwords; admins are the highest-value accounts. **Control:** password policy + PBKDF2. Roadmap: MFA. |
| R12 | A1/A5 – Protected screens reachable by direct URL | 4 | 3 | **12** | **High** – fixed | The starter app mounts every route unconditionally. **Control:** `RequireAuth` and `RequireAdmin`. |
| R13 | A2/A3 – Non-admin sees email/phone columns | 3 | 3 | **9** | **Medium** – fixed | UI-only exposure to staff who should not see SPI. **Control:** role-aware columns and `select=`. |
| R14 | A5/A6 – Man-in-the-middle | 2 | 5 | **10** | **High** – controlled | Severe if it happened (credential + PII interception) but unlikely on a managed HTTPS host. **Control:** HTTPS-only deployment; Web Crypto requires a secure context. |
| R15 | A4 – Insider / over-privileged admin | 2 | 5 | **10** | **High** – partial | A legitimate admin can misuse access; impact is severe but likelihood is lower. **Control:** least privilege. Roadmap: audit trails. |
| R16 | A1 – Silent write failures cause data loss/duplication | 3 | 3 | **9** | **Medium** – fixed | Optimistic UI hid API failures and inserted fake IDs. **Control:** update only on success, surface errors, delete confirmation. |
| R17 | A5 – Phishing for credentials | 3 | 3 | **9** | **Medium** – partial | Generic login errors reduce enumeration but do not stop phishing. Roadmap: MFA and user training. |
| R18 | A6 – API abuse / denial of service | 2 | 3 | **6** | **Medium** – partial | Public endpoint can be hammered. Platform limits help. Roadmap: rate limiting/WAF. |
| R19 | A1/A3 – PII in logs or backups | 2 | 4 | **8** | **Medium** – partial | Backups are necessary; exposure is accidental but major. **Control:** encryption at rest, restricted access, retention policy. |
| R20 | A7 – Secrets committed to the repository | 2 | 4 | **8** | **Medium** – controlled | A committed `.env` would leak the anon key and phone key. **Control:** `.gitignore` plus `.env.example`. |

### 5×5 Heat Map (scenario counts)

| Impact ↓ / Likelihood → | 1 Rare | 2 Unlikely | 3 Possible | 4 Likely | 5 Almost certain |
| --- | --- | --- | --- | --- | --- |
| **5 Severe** | – | R14, R15 | – | R2 | R1 |
| **4 Major** | – | R19, R20 | R3, R8, R9, R11 | R4, R5, R10, R12 | – |
| **3 Moderate** | – | R18 | R13, R16, R17 | R6, R7 | – |
| **2 Minor** | – | – | – | – | – |
| **1 Negligible** | – | – | – | – | – |

**Distribution:** 4 Critical · 10 High · 6 Medium · 0 Low (20 scenarios).

---

## 6. Justification & Defense

### 6.1 Why this plan exists

The EMS stores SPI and credentials for a whole workforce while being a **static SPA**. There is no
trusted server of our own to enforce rules, so the security posture is defined almost entirely by
(a) what the client does and (b) what Supabase enforces. Without a written assessment it is easy to
assume that hiding a button equals access control. This document makes the boundary explicit, ranks
what actually hurts, and records which risks were closed versus accepted.

### 6.2 Why these Likelihood/Impact values

- **R1/R2 scored 5×5 and 4×5** because the anon key is shipped to every browser and the starter RLS
  policies literally say `using (true)`. This is not a theoretical threat: `GET /rest/v1/ems-employees`
  with the public key returns everything. Impact 5 because the dataset combines identity + contact
  data, the textbook recipe for phishing and fraud.
- **R3 (plaintext phone) scored 3×4** because exposure requires a dump/backup/API path, not a one-click
  exploit, but phone numbers are SPI under privacy law, so the impact is major. It is fixed, which is
  why it drops out of the residual set.
- **R4 and R5 scored 4×4** because both keys and (potentially) hashes are reachable by anyone who can
  read the client/API, and the consequence is decryption or cracking of production data. We mitigate
  but cannot eliminate them without changing the architecture, so they are **residual Critical**.
- **R6–R12 cluster at High (10–15)** — internet-facing login, browser-enforced RBAC and free-text input
  are all *likely* (4) but individually moderate (3). The controls reduce exposure; they do not make
  the design server-authoritative.
- **R14/R15 landed at 2×5** — severe but comparatively unlikely. A managed HTTPS host and least
  privilege make them High, not Critical.
- **R13/R16 at 3×3 Medium** — real privacy and integrity issues, fixed with cheap controls, so they are
  handled in the same sprint rather than deferred.
- **R17–R20 at Medium** — platform/people/process risks outside the code's control; tracked, not
  blocking.

### 6.3 Prioritisation logic

1. **Critical (16–25):** R1, R2, R4, R5. Two are architectural residuals that need Supabase Auth/RLS or
   server-side encryption; two are mitigated as far as the assignment allows. A production rollout must
   not proceed until R1/R2 are addressed.
2. **High (10–15):** authentication, RBAC, encryption, validation and XSS. These map directly to the
   four technical tasks and are the bulk of the work delivered here.
3. **Medium (5–9):** UX integrity, secrets hygiene, phishing/Availability. Cheap to fix; done or
   documented.

### 6.4 Implemented controls (mapped to tasks)

| Task | Control | Risks addressed |
| --- | --- | --- |
| 1. Authentication | PBKDF2-SHA256 login against `ems-users`, `AuthProvider` session, logout, `RequireAuth` | R7, R12, partially R6/R11 |
| 2. Role-based access | `RequireAdmin`, hidden Users nav/route, role-aware employee columns and `select=` | R12, R13 |
| 3. Phone encryption | AES-GCM-256 on **insert and update**, decrypt for admin display, legacy plaintext tolerated | R3 |
| 4. Form validation | Required/charset/length/email/phone checks with inline feedback; no native-only validation | R9, R10 |
| Password management | Admin reset from **Users → Edit** (blank password keeps the current one) plus self-service **Change password** in the header, which verifies the current password first; self-demotion is blocked | R7, R11, partially R5 |
| Hardening | Failures no longer mutate state, delete confirmation, real loading/error states, no hash columns in list queries, `.env.example`, strict TypeScript, clean lint | R16, R19, R20, partially R5 |

### 6.5 Why these controls were chosen

- **PBKDF2 via Web Crypto** instead of storing or comparing plaintext: available in every modern
  browser, no extra dependency, and 210,000 iterations makes offline guessing expensive relative to a
  single SHA-256 hash.
- **AES-GCM** because it is authenticated encryption: it detects tampering as well as hiding content,
  and it is built into the browser.
- **Route guards plus role-aware queries** because hiding UI alone fails the rubric and the threat
  model: a non-admin must not even request SPI columns.
- **Client-side validation** to stop malformed data and XSS payloads at the boundary; React's escaping
  remains the second layer.
- **Honest residual register** because a plan that claims client-side auth is "secure against a
  determined attacker" would be indefensible in review.

> **Password-change caveat.** The "current password" check in the self-service dialog is a usability
> guard, not a security boundary: while RLS grants `anon` write access, anyone can PATCH a password
> column directly. Changing a password also does not revoke existing sessions, because the session is
> a client-side snapshot in `localStorage`. Both points are carried by R7 and R8.

---

## 7. Residual Risk & Recommendations

These are consciously accepted for the academic deliverable and must be closed before real use:

| Residual | Risk | Recommendation |
| --- | --- | --- |
| Open RLS on both tables | R1, R2 | Move to Supabase Auth, enable JWT-based RLS (`auth.uid()`, `is_admin` claim), remove `anon` write policies |
| Auth/RBAC enforced in browser | R7 | Enforce roles server-side via RLS and database functions; treat the UI as convenience only |
| Encryption key in bundle | R4 | Encrypt/decrypt via a Postgres `pgcrypto` function or Supabase Vault; never ship the key |
| Hashes in the same anon-readable table | R5 | Store credentials in a separate table with no anon policies, or use Supabase Auth; expose login through a `security definer` RPC |
| No rate limiting / MFA | R6, R11, R17 | Add login throttling, account lockout and MFA; monitor failed logins |
| Session in `localStorage` | R8 | Move to httpOnly, Secure, SameSite cookies issued by a backend; add CSP |
| Password change does not revoke sessions | R7, R8 | Track a credential version/`updated_at` and force re-login when it changes; server-side session store |
| Self-service "current password" check is client-side | R7 | Verify the old password inside a `security definer` RPC before updating the hash |
| No audit trail | R15 | Log privileged actions (create/update/delete users and employees) |
| No retention/backup policy | R19 | Define retention, encrypt backups, restrict restore access |

---

## 8. Conclusion

The delivered implementation closes the four technical requirements and the cheap Medium/High issues:
phone numbers are encrypted on write, forms are validated, routes and Users access are role-gated, and
list queries avoid credential columns while surfacing failures instead of hiding them. The remaining
Critical risks are structural to a static SPA that talks to Supabase with a public anon key. They are
documented, scored and paired with a concrete migration path (Supabase Auth + RLS + server-side
encryption + rate limiting). No custom employee columns were added; if any are introduced later they
must be added to the asset inventory, threat analysis and register before release.
