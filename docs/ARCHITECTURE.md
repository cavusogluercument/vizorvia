# Architecture — v0.2.0

```text
Browser: HTML/CSS/ES modules
  ├── app.js: rendering, authentication, navigation, async actions
  ├── model.js: fixture data and offline demo operations
  └── server mode: same-origin fetch + HttpOnly session cookie
                      ↓
Node HTTP server (server.mjs)
  ├── GET  /api/health, /api/state
  ├── POST /api/register, /api/login, /api/logout
  └── POST /api/action (allowlisted actions)
                      ↓
src/database.mjs → SQLite (local file, WAL)
  users, sessions, posts, likes, saved, follows, comments,
  stories, seen, messages, notices, meta
```

Scrypt password hashing with per-user salts; random expiring tokens stored as SHA-256 digests. POST requires same origin, JSON and a bounded request size. Login/registration rate limit is process-local. API uses prepared statements, transactional mutations, per-account authorization and follower visibility checks. Upload validation checks allowed data-URI type, base64, size and file signature; this is not full content inspection. Text is escaped in the UI.

Seeded fictional creator fixtures are imported once. They cannot authenticate. User-created content is persisted in SQLite; the static demo stores its own state in localStorage. Session and application database files are gitignored.

Story visibility expires after 24 hours. Messages and notifications are stored (not WebSocket/push); reload or settings refresh to see changes. Privacy is follower-only without request approval. State windows are bounded (100 posts/stories/notices, 200 messages and 500 people). Media stored as base64 in SQLite is appropriate only for a low-volume development prototype.

Run `npm start` on loopback by default. For HTTPS reverse proxy deployments configure PUBLIC_ORIGIN and SECURE_COOKIE=1. Production still requires rate-limit persistence, abuse controls, media scanning/storage, account recovery, monitoring, backups, pagination and independent security review.
