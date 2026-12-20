# Test report — v0.4.0 (release history)

Date: 20 December 2026

## Executed model tests

`npm test`: **8 passed, 0 failed**. Includes independent seed state, toggles, filtering and Turkish search, comments, posting, local messaging, invalid storage recovery and preference restoration.

## Executed managed Chromium browser validation

Observed: feed loads; Nature filter returns two cards; story next changes Ada to Deniz; new post increases count to seven; post appears on own profile; like counter increases; submitted comment is shown; saved collection grows to two items; Istanbul search returns two posts; local chat composer appends a bubble; following count grows from three to four and creator profile reflects the new follow; notifications/settings render; dark theme persists after reload.

15 actual JPEG screenshots are committed in docs/screenshots. Screenshots reflect demo-state interactions. Actual application media was subsequently compressed to WebP without changing scene content.

## Verification boundaries

Standalone Playwright suite is provided for reproduction but did not complete in the environment due to a missing standalone Chromium executable. The managed browser was used for manual smoke checks instead. Full upload, profile editing submission, story creation, reset, mobile viewport, cross-browser, load, security, accessibility and production multi-user tests are not claimed.

## v0.2.0 — 20 December 2026

- `npm test`: **10 passed, 0 failed** (8 model tests + 2 integration/database tests).
- Tested API health/authentication, cross-origin rejection, validation, duplicate accounts, two-account persistence, posting, likes/comments/saves/follows, messaging/notices, ownership checks, follower visibility, story expiry, session revocation, password hashing, restart persistence, and theme persistence.
- `npm run build`: successful static demo export.
- Managed browser: actual registration, authenticated feed, post creation, profile gallery, page reload persistence, messages and settings rendering, logout/login and notification screen checked. Eight additional actual screenshots (16–23).
- API integration tests verify cross-account interaction; live browser messaging and notification delivery between two accounts were not separately tested. No full mobile/cross-browser, production load or external security validation.

## v0.3.0 — 20 December 2026

- `npm test`: **13 passed, 0 failed**. Three additional test cases cover private follow-request cancellation/decline/approval, owner-only approval, visibility before/after approval and follower removal; password change, code generation/hash-only storage, reset and session revocation; lightweight inbox and session expiry.
- `npm run build`: successful static demo build.
- Browser validation: settings, password-change and recovery-code-generation dialogs, recovery form, two fictional accounts, private gallery locked before approval, outgoing request, owner's incoming approval, follower list, approval notification and gallery visible to approved account. Ten new actual JPEGs, totaling 33. No credentials or recovery codes are in the screenshots.
- Password change/recovery end-to-end behavior verified by API integration, not submitted in browser. Browser timer-based arrival was not independently tested with simultaneously active sessions; inbox API delivery is tested. Mobile/cross-browser and production security/load validation remains pending.

## v0.4.0 — 20 December 2026

- `npm test`: **16 passed, 0 failed**. Three added integration tests cover real MP4 upload and protected full/partial playback, malformed/unsatisfiable ranges, private/post/block visibility and deletion; block enforcement, duplicate reports, moderator authorization and review/removal; authenticated SSE delivery and revoked sessions.
- `npm run build`: successful static demo build. The prior v0.3.0 GitHub Actions run was verified successful; v0.4.0 CI runs after publishing.
- Managed Chromium browser: selected a real 4-second original MP4, observed local preview, published it, verified media duration/ready state and playback initiation from authenticated server URL. Observed the live connection indicator and sent a message from the fictional Mert account; the Vera account subsequently displayed the same message. Submitted a test report, verified its queue receipt, blocked a fictional seed account and observed the blocked list, switched to the moderator account, saw the pending report and dismissed it to the reviewed status.
- Eleven new actual browser JPEGs (34–44), 44 total across releases. No real account credentials, recovery codes or database contents are published. The report examples use fictional fixtures only and do not represent real allegations.
- SSE delivery and session revocation tested via API; simultaneous independent browser sessions were not used for latency measurement. Actual removal of a reported post was tested via API, while dismissal was tested in the browser. No exhaustive codec, mobile/cross-browser, load, accessibility or independent production security audit. Local SQLite storage is not a CDN or production streaming service.
