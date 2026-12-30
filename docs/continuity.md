# Guest backups and optional private sync

## Data ownership

The local draft remains independent of sign-in. A file contains a version 1 envelope with format vision64, year 2027 and the draft. It includes answers, confirmed or unfinished pillars, notes, commitment schedules, approvals, editor position and theme. Session cookies, recovery codes and transient undo history are excluded. Files are plain JSON up to 256 KiB. Browser and server share validation. Existing supported browser drafts load without a file conversion step.

Local restore compares the stored value to the last value read by the page and stops on a detected change. This check is best effort across tabs. A preview and explicit confirmation precede replacement. Download the current copy first if both versions matter. There is no automatic merge or revision archive.

## Account flow

Use a dedicated server and an absolute VISION64_DB_PATH on a private persistent volume outside the app tree. The parent directory must exist. Leave unset for guest-only operation. The in-memory option is for isolated tests only. One SQLite file serves one deployment instance. Keep it off public and ephemeral filesystems. Use HTTPS with a same-origin API or reverse proxy. Do not expose the database via the frontend. Use restricted volume access, disk encryption and a documented snapshot expiry policy before inviting live users. The server can read uploaded plans.

Requests under /api/v1/cloud require X-Vision64 and same-origin browser access. Authentication uses a username and password, salted scrypt verifiers, request limits and two-hour server sessions. Session identifiers are stored as digests and sent in a Secure, HttpOnly, SameSite=Strict host cookie. Use a trusted proxy configuration before scaling IP limits. Password recovery requires a one-time random code. Store it offline when first shown. Using it rotates the code and invalidates prior sessions. If both password and code are lost, restore from a local file into a new account.

GET /plan reads only the session owner's plan. PUT /plan requires consent, an owner match, the expected revision and a validated backup. DELETE /plan increments the revision even when removing the stored document. A stale write receives 409. Reopen sync and compare the two copies before trying again. A pull rechecks the account and revision before local replacement. Sign-in alone never uploads. No automatic background transfers.

## Retention and deletion

One current plan per account is retained until replaced, explicitly deleted or the account is deleted. Account removal requires the password and current revision and removes active sessions. Expired sessions are rejected and cleaned on subsequent requests. Local storage and downloaded files remain separate and must be removed separately. Deleted data may remain in infrastructure snapshots until those expire. Never log bodies or cookie values.

## Verification

Use npm test for file validation, SQLite persistence across reopens, credential recovery, account isolation, consent, concurrent writes and deletion. Use npm run test:backup with a built frontend for two Chromium contexts, file transfer, explicit restoration, cloud conflicts and sign-out. Test the deployed HTTPS origin and durable volume separately before public release.
