# Interview preparation guide

## 30-second pitch

"I built a campus lost-and-found platform with React, Express and MongoDB. Students post lost or found items with photos, search and filter them, and recover items through a claim workflow where owners verify claimants. The interesting engineering was in the claim state machine (race-safe with atomic updates and a partial unique index), privacy (found-item details hidden until a claim is approved) and security (httpOnly cookie auth, server-side authorization on every route). It has 71 automated tests, CI, Swagger docs and is deployed live."

## Resume description

**Campus Lost & Found Management System** | React, Node.js, Express, MongoDB, Tailwind, JWT | [live demo] | [GitHub]
- Built a full-stack web app with student and admin roles, JWT authentication in httpOnly cookies, and 30+ REST endpoints documented with OpenAPI/Swagger.
- Designed a claim workflow as a state machine with guarded atomic updates and a partial unique index, preventing duplicate claims and double approvals under concurrent requests.
- Implemented indexed full-text search, combinable filters, sorting and pagination, with debounced requests and URL-synced filter state on the React client.
- Protected user privacy by hiding identifying details of found items and revealing contact information only after approval; added rate limiting, Helmet, CSRF header guard, upload validation.
- Wrote 71 automated tests (Jest/Supertest against real MongoDB, Vitest/React Testing Library) and a GitHub Actions CI pipeline; deployed on Render with MongoDB Atlas and Cloudinary.

## Architecture questions

**Why this architecture?** SPA plus REST API plus document DB. The client renders and calls the API; all rules live on the server because a client can always be bypassed. Layers: route, validate, controller, service, model. Controllers handle HTTP only; services hold business rules and are the part I test hardest.

**Why a services layer?** The claim rules are used by several routes (create, status change, item close, admin removal). Keeping them in one place avoids duplicated logic and inconsistent states.

**Why MongoDB?** Items have flexible, nested data (image arrays, status history) and the app is read-heavy with filter/search queries. Trade-off: no joins and weaker relational integrity, so I enforce relationships in code and with indexes. A relational DB would also be a valid choice; the claim uniqueness rule is natural in SQL.

**Why one deployed service instead of Vercel + Render?** Same origin means no CORS and no cross-site cookies (SameSite=None is blocked by some browsers and needs extra CSRF care). I kept the split option documented.

## React

- **State management:** local state plus two contexts (auth, toasts). No Redux because server data is fetched per page and nothing needs a global client cache. If it grew I would add TanStack Query.
- **`useFetch` hook:** runs a loader when dependencies change and ignores stale responses with a request counter, so fast typing never shows older results (race condition).
- **Debounce:** `useDebounce` delays the search text 400 ms; only the settled value reaches the URL and therefore the API. Tested: typing a word triggers one request.
- **Filters in the URL** (`useSearchParams`): shareable links, working back button, refresh keeps state.
- **Forms:** React Hook Form for performance (uncontrolled inputs) and Zod schemas for validation. The same rules exist on the server; client validation is only for UX.
- **Route guards:** `ProtectedRoute`, `AdminRoute`, `GuestRoute`. They are UX; the API enforces the real rules.
- **Accessibility:** labels bound to inputs, `aria-invalid`/`aria-describedby` on errors, `role="alert"`, focus-visible styles, dialog with Escape and focus management, reduced-motion support.
- **Possible weakness to own up to:** no code-splitting yet (one ~160 kB gzipped chunk); would use `React.lazy` per route.

## Node, Express, REST

- **Middleware order matters:** Helmet, CORS, JSON parser, cookies, rate limit and CSRF guard, then routes, then 404, then the error handler last.
- **Centralised error handling:** an `ApiError` class with status codes, plus a handler translating Mongoose validation, cast and duplicate-key errors into clean 400/409 responses. 500s never leak internals.
- **Consistent response shape** `{success, message, data}` and proper status codes (201 create, 400 validation, 401 unauthenticated, 403 forbidden, 404, 409 conflict).
- **Validation:** Zod schemas per route, parsed values placed on `req.valid`. Unknown fields are stripped, which also stops mass-assignment (a client sending `role: "admin"` is ignored; tested).
- **Express 5:** async errors propagate automatically; I still use a small wrapper for clarity.

## MongoDB and Mongoose

- **Indexes:** unique email; weighted text index on title/category/location/description; compound `{itemType, listingStatus, createdAt}` for the main listing query; `{owner, createdAt}` for "my listings"; claim indexes for each dashboard query. Explain a compound index follows equality fields first, then sort field.
- **Search:** `$text` is ranked, case-insensitive and indexed, but matches whole words/stems, not substrings. Alternatives: anchored regex (cannot use text index), Atlas Search (typo tolerance, autocomplete).
- **Pagination:** `skip/limit` plus `countDocuments`. Fine at this scale; for huge collections use keyset pagination (`createdAt < lastSeen`).
- **Partial unique index:** `{item, claimant}` unique only where `isActive: true`. A user can re-claim after a rejection, but cannot have two live claims. Because the database enforces it, two simultaneous requests cannot both succeed (tested with 5 parallel requests).
- **Population vs embedding:** owner is referenced and populated with only `name` for public views; image list and status history are embedded because they are always read with their parent.

## Authentication and security

- **Flow:** register/login verifies with bcrypt (cost 12), signs a JWT with the user id, sets it as an httpOnly cookie. Each request: middleware verifies the token, loads the user, rejects if not found or suspended.
- **Why cookies, not localStorage?** JavaScript cannot read an httpOnly cookie, so an XSS bug cannot steal the token. Cost: CSRF becomes relevant.
- **CSRF protection:** SameSite=Lax by default, plus every state-changing request must carry a custom header (`X-Requested-With`). A cross-site form cannot set it, and CORS blocks cross-origin scripts. (A token-based approach is the alternative.)
- **Suspension works immediately** because the user is loaded on each request (a pure stateless JWT would stay valid until expiry). Tradeoff: one DB read per request.
- **Authorization is layered:** role middleware for admin routes, and ownership checks inside services (`loadOwned`). Tested: students get 403 on admin routes, strangers get 403 on others' listings and claims.
- **Other measures:** rate limiting on auth, Helmet (CSP allowing only self and Cloudinary images), upload limits (5 MB, 4 files), MIME check plus magic-byte check so a renamed file is rejected, generic login error (no user enumeration), password rules, injection resistance because inputs are parsed into typed strings by Zod (tested with operator-like input).
- **Known gaps:** no email verification, no account lockout beyond rate limiting, no refresh tokens or token revocation list.

## The claim workflow (your showpiece)

Know these cold:
1. **States.** Claim: pending, approved, rejected, completed. Listing: active, claimed, returned, closed, removed. Allowed transitions are an explicit map; anything else returns 409.
2. **Consistency without transactions.** Standalone MongoDB cannot do multi-document transactions, so each write includes the expected current state in its filter (`findOneAndUpdate({_id, listingStatus:'active'}, ...)`). If someone else changed it first, the update matches nothing and we return 409.
3. **Approve flow:** move the item active to claimed (guarded) first; then move the claim pending to approved (guarded); if the second fails, roll the item back. Then reject the other pending claims and notify everyone. Two simultaneous approvals: exactly one wins (tested: statuses `[200, 409]`).
4. **Weakness to mention honestly:** a crash between the two writes could leave the states out of step. Fix: transactions on a replica set (Atlas supports them), or an outbox/repair job.
5. **Privacy design:** to claim a found item you must describe it without seeing the finder's private details; contact info only appears after approval; owner email never in public payloads (tested).
6. **Lost items:** reuse the Claim model with `kind: found_response` instead of a separate model.

## Testing

- **Backend:** Jest + Supertest against a real MongoDB, because the guarantees I care about (unique indexes, atomic updates, text search) are database behaviours that a mock would not prove. Each test file uses its own database.
- **Frontend:** Vitest + React Testing Library, querying by role/label like a user. Network is stubbed at the Axios layer so real service code runs.
- **What is not covered:** no browser end-to-end tests (would add Playwright), no load testing, no visual regression.
- **Story worth telling:** while writing the upload tests, they failed because awaiting a Supertest request sends it immediately, before `.attach()` runs. Fixing the helper to return the un-awaited request taught me how thenable test clients behave. A second one: Vitest 5 treats a rejected `vi.fn()` mock oddly, so I stub the Axios layer instead, which also exercises real service code.

## Design decisions to defend

| Decision | Why | Alternative |
|---|---|---|
| Cookie auth | Safer against XSS | Bearer token in memory + refresh token |
| Zod on client and server | One mental model, same rules | Joi / class-validator |
| Services layer | Reusable, testable rules | Fat controllers |
| Soft status instead of deleting claims | Keeps history | Hard deletes |
| URL-based filters | Shareable, back-button safe | Component state |
| Tailwind | Fast, consistent UI, no CSS bloat | CSS modules / MUI |
| Single-service deploy | Simplest, most robust cookies | Split deploy |

## Questions to expect, short answers

- *How would you scale it?* Cache hot listing queries, move images to CDN (already Cloudinary), add read replicas, keyset pagination, Atlas Search, background jobs for notifications, stateless API behind a load balancer (already stateless thanks to JWT).
- *How would you add real-time notifications?* WebSockets or Server-Sent Events from the notification service, falling back to the existing polling.
- *What if two students claim at once?* Both claims are stored (different claimants). The owner approves one; the guarded update guarantees only one approval succeeds.
- *What would you do differently?* Transactions on Atlas, code-split routes, Playwright E2E tests, email verification, audit log for admin actions.
- *How do you prevent fraudulent claims?* Private identifying details, owner-side verification, claim history, reports and admin moderation, no contact info until approval.
