# Changelog

## 0.4.0 — 2026-12-20

- Added authenticated MP4 clip upload, preview, clips feed and byte-range playback (1–60 seconds, up to 10 MiB).
- Added targeted authenticated SSE signals with eight-second polling fallback, connection bounds and revoked-session handling.
- Added mutual blocking, blocked-account list, post reporting, operator-assigned moderation role and moderator review queue.
- Additive SQLite schema for videos, blocks, reports and moderators; no automatic moderator assignment.
- Added 11 real browser screenshots (44 total), three integration tests (16 total), original test clip, and updated English/Turkish documentation.
- Development only: no external storage/CDN/transcoding, automated moderation, push or production security audit.

## 0.3.0 — 2026-12-20

- Private accounts now require approval for new follow requests; cancel, approve, reject and remove followers.
- Added Connections screen, private-gallery lock and follow-approval notices.
- Added password changes, 128-bit recovery codes (hash-only storage), reset with session/code revocation.
- Added 8-second active-view inbox polling for messages, notices and connections; no WebSocket or push.
- Added ten real browser screenshots and 3 additional integration/database tests (13 total).
- Additive schema upgrade preserves previous accounts and accepted follows.
- No email verification/delivery, production security review or live hosting.

## 0.2.0 — 2026-12-20

- Added SQLite persistence, registration/login/logout, hashed sessions and scrypt passwords.
- Added authenticated API for posts, stories, interactions, follows, messages, notices, profile and settings.
- Added follower-only visibility, story expiry after 24 hours and separate demo mode.
- Added eight genuine server-mode browser screenshots, API integration tests and revised bilingual documentation.
- Development only: no real-time delivery, follow approvals, account recovery or production security audit.

## v0.1.0 — 2026-12-20

- Original photo-sharing prototype with Turkish UI and responsive layout.
- Feed, stories, explore, categories, publishing, profile, likes, comments and collections.
- Simulated inbox and notifications, local data persistence and light/dark themes.
- Original generated visual assets and 15 actual browser screenshots.
- Eight model tests, optional Playwright checks and GitHub Actions CI.
- English/Turkish READMEs, architecture, validation report and preliminary name check.

Known scope: local single-browser demo, not production multi-user software.
