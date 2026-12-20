# Architecture — v0.3.0

```text
Browser: HTML/CSS/ES modules
  ├── app.js: rendering, authentication, navigation, async actions
  ├── model.js: fixture data and offline demo operations
  └── server mode: same-origin fetch + HttpOnly session cookie
                      ↓
Node HTTP server (server.mjs)
  ├── GET  /api/health, /api/state, /api/inbox
  ├── POST /api/register, /api/login, /api/logout, /api/recover
  ├── POST /api/recovery-codes, /api/change-password
  └── POST /api/action (allowlisted actions)
                      ↓
src/database.mjs → SQLite (local file, WAL)
  users, sessions, posts, likes, saved, follows, comments,
  stories, seen, messages, notices, meta, follow_requests, recovery_codes
```

Scrypt password hashing with per-user salts; random expiring tokens stored as SHA-256 digests. POST requires same origin, JSON and a bounded request size. Login/registration/recovery/change-password rate limit is process-local. API uses prepared statements, transactional mutations, per-account authorization and follower visibility checks. Upload validation checks allowed data-URI type, base64, size and file signature; this is not full content inspection. Text is escaped in the UI.

Seeded fictional creator fixtures are imported once. They cannot authenticate. User-created content is persisted in SQLite; the static demo stores its own state in localStorage. Session and application database files are gitignored.

Story visibility expires after 24 hours. Messages and notifications are stored (not WebSocket/push); the active inbox, notifications and connections pages poll /api/inbox every eight seconds, refreshing the full state only after a change. Poll pauses while editing, modal is open or tab hidden. Private profiles require owner-approved requests before new followers can read posts/stories. Existing accepted followers remain approved. Direct messages and public profile metadata are not restricted by private-gallery approval. State windows are bounded (100 posts/stories/notices, 200 messages and 500 people). Media stored as base64 in SQLite is appropriate only for a low-volume development prototype.

Run `npm start` on loopback by default. For HTTPS reverse proxy deployments configure PUBLIC_ORIGIN and SECURE_COOKIE=1. Production still requires rate-limit persistence, abuse controls, media scanning/storage, verified email delivery/account recovery, monitoring, backups, pagination and independent security review.

Recovery codes are generated from 128-bit random values; only SHA-256 digests are stored. Generating new codes replaces prior ones. A successful recovery or password change invalidates all old sessions and recovery codes and issues a fresh session. No mail provider is configured.

Upgrade from v0.2.0: idempotent SQLite CREATE TABLE/INDEX IF NOT EXISTS adds follow_requests and recovery_codes without deleting prior records. Existing follows retain accepted status.
