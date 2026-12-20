# VIZORVIA

**A new perspective on photo-sharing.** · v0.4.0

An original, responsive photo and short-video sharing community prototype. VIZORVIA features an independent forest-green identity, curated photography, and a Turkish-language interface.

[Turkish README](README.tr.md) · [Changelog](CHANGELOG.md) · [Architecture](docs/ARCHITECTURE.md) · [Test report](docs/TEST_REPORT.md) · [Name check](docs/NAME_CHECK.md)

![Authenticated feed — actual application screenshot](docs/screenshots/18-server-feed.jpg)

## Features

| Module | Implemented behavior |
| --- | --- |
| Feed | Seeded posts, following filter, creator suggestions |
| Moments | Story viewer, previous/next, seen state, new story, 24-hour expiry |
| Explore | Category filtering, text and creator search |
| Publishing | Original demo images or local image upload (2 MB), captions, locations, categories, delete own post |
| Short videos | MP4 upload, preview, clips feed, protected playback and byte-range seeking |
| Post details | Like/unlike, comment, save, authenticated deep-link sharing |
| Collection | Saved posts |
| Profiles | View/edit profile, private galleries, approved follower access |
| Connections | Incoming/outgoing follow requests, approve/decline/cancel, remove followers |
| Messaging | Persistent account-to-account inbox, targeted SSE updates with polling fallback |
| Notifications | Database-backed interaction and follow-approval notifications; live refresh |
| Safety | Two-way blocking, blocked-account list, post reporting |
| Moderation | Operator-granted role, report queue, dismiss/remove reported content |
| Settings | Light/dark mode, persisted preferences, follower approval, password change, recovery codes, logout, demo reset |

Registration, login and logout are backed by SQLite and a same-origin JSON API. The demo mode remains available without an account and stores its separate data in the browser. This is a development-stage multi-user application, not a deployed production service.

## Quick start

Node.js 22.13+ (24 recommended) (no third-party npm dependencies):

```bash
npm start
```

Open http://127.0.0.1:4173.

```bash
npm test   # model and API integration tests
npm run build # static demo files in dist/ (no database/API)
```

Optional browser checks:

```bash
pip install playwright
python -m playwright install chromium
# with npm start running:
python scripts/capture_and_test.py
```

## Account security and privacy (v0.3.0)

- Private accounts approve new follow requests from Connections. Existing followers remain approved; remove them individually if needed.
- In Settings, generate six high-entropy recovery codes after confirming the current password. Codes appear once; keep them offline. Regeneration invalidates earlier codes. Successful recovery or password change invalidates all earlier recovery codes and sessions; a new session is issued.
- Login by username or email; email ownership verification and mail-based recovery are not implemented.
- Authenticated Server-Sent Events (SSE) signal relevant account changes. Messages, Notifications and Connections fall back to an eight-second active-view inbox check if the stream disconnects. Refresh pauses during form editing, dialogs, media playback and hidden tabs. No WebSocket or push delivery.

## Short videos, blocking and moderation (v0.4.0)

- Registered accounts can upload MP4 clips of 1–60 seconds, at most 10 MiB. The preview runs locally before upload. SQLite stores the video as a BLOB; protected playback supports HTTP byte ranges and enforces post visibility on each request. MP4 structural checks are not full decoding, scanning or transcoding.
- Blocking prevents mutual content access, follows and messages and removes both directions of follows and pending requests. Existing messages are hidden while blocked and become visible after unblocking; old follows are not automatically restored.
- Report another account's post and select a reason. Moderators see the report and a caption snapshot. Duplicate reports are prevented. A moderator can dismiss the report or remove the post. The role is not automatically granted.

Local operator role assignment (only for an existing registered account, using the same database as the server):

```bash
node scripts/grant-moderator.mjs <existing-username>
```

There is no public role-assignment endpoint. Seed accounts cannot become moderators. The included test clip is an original illustrative pan/zoom of a project-generated photo.

## Application screenshots

v0.4.0 — 11 new actual browser screenshots from fictional test accounts (44 total across releases).

| Clip upload | Video preview |
| --- | --- |
| ![Clip upload](docs/screenshots/34-clip-upload.jpg) | ![Video preview](docs/screenshots/35-clip-preview.jpg) |
| **Published clip** | **Live messaging** |
| ![Published clip](docs/screenshots/36-clips-feed.jpg) | ![Live messaging](docs/screenshots/37-live-messaging.jpg) |
| **Message sent** | **Received message** |
| ![Message sent](docs/screenshots/38-message-sent.jpg) | ![Received message](docs/screenshots/44-received-message.jpg) |
| **Report form** | **Block confirmation** |
| ![Report form](docs/screenshots/39-report-form.jpg) | ![Block confirmation](docs/screenshots/40-block-confirm.jpg) |
| **Blocked accounts** | **Moderation queue** |
| ![Blocked accounts](docs/screenshots/41-blocked-list.jpg) | ![Moderation queue](docs/screenshots/42-moderation-queue.jpg) |
| **Reviewed report** |  |
| ![Reviewed report](docs/screenshots/43-moderation-reviewed.jpg) |  |

v0.3.0 — actual browser screenshots from two fictional test accounts (no passwords or recovery codes are included):

| Security settings | Password change |
| --- | --- |
| ![Security](docs/screenshots/24-account-security.jpg) | ![Password](docs/screenshots/25-password-change.jpg) |
| **Recovery code setup** | **Recovery form** |
| ![Setup](docs/screenshots/26-recovery-setup.jpg) | ![Recovery](docs/screenshots/27-account-recovery.jpg) |
| **Locked private profile** | **Outgoing request** |
| ![Private](docs/screenshots/28-private-profile.jpg) | ![Outgoing](docs/screenshots/29-outgoing-request.jpg) |
| **Incoming request** | **Approved follower** |
| ![Incoming](docs/screenshots/30-incoming-request.jpg) | ![Follower](docs/screenshots/31-approved-follower.jpg) |
| **Approval notification** | **Unlocked gallery** |
| ![Notification](docs/screenshots/32-follow-notification.jpg) | ![Gallery](docs/screenshots/33-approved-private-gallery.jpg) |

v0.2.0 server-mode screenshots: 

| Login | Registration |
| --- | --- |
| ![Login](docs/screenshots/16-auth-login.jpg) | ![Registration](docs/screenshots/17-auth-register.jpg) |
| **Authenticated feed** | **Create post** |
| ![Feed](docs/screenshots/18-server-feed.jpg) | ![Create](docs/screenshots/19-server-create.jpg) |
| **Persisted profile** | **Messages** |
| ![Profile](docs/screenshots/20-server-profile.jpg) | ![Messages](docs/screenshots/21-server-messages.jpg) |
| **Settings** | **Notifications** |
| ![Settings](docs/screenshots/22-server-settings.jpg) | ![Notifications](docs/screenshots/23-server-notifications.jpg) |

Previous v0.1 demo-mode screenshots (retained for module coverage):

| Feed | Explore |
| --- | --- |
| ![Feed](docs/screenshots/01-feed.jpg) | ![Explore](docs/screenshots/02-explore.jpg) |
| **Category** | **Moments** |
| ![Category](docs/screenshots/03-category.jpg) | ![Moments](docs/screenshots/04-story.jpg) |
| **Create post** | **Profile** |
| ![Create](docs/screenshots/05-create.jpg) | ![Profile](docs/screenshots/06-profile.jpg) |
| **Edit profile** | **Messages** |
| ![Edit](docs/screenshots/07-edit-profile.jpg) | ![Messages](docs/screenshots/08-messages.jpg) |
| **Notifications** | **Settings** |
| ![Notifications](docs/screenshots/09-notifications.jpg) | ![Settings](docs/screenshots/10-settings.jpg) |
| **Dark theme** | **Post details and comments** |
| ![Dark](docs/screenshots/11-dark-mode.jpg) | ![Comments](docs/screenshots/12-post-comments.jpg) |
| **Collection** | **Search** |
| ![Collection](docs/screenshots/13-collection.jpg) | ![Search](docs/screenshots/14-search.jpg) |
| **Creator profile** | |
| ![Creator](docs/screenshots/15-other-profile.jpg) | |

## Project architecture

- Native JavaScript ES modules, responsive HTML and CSS
- SQLite persistence for registered accounts; separate localStorage demo state
- Scrypt password hashing and hashed, expiring HttpOnly session tokens
- JSON API with same-origin POST checks, account-scoped actions and media format/size validation
- Dependency-free Node HTTP server
- Node built-in test runner and GitHub Actions configuration

## Scope and roadmap

The API and database have been integration-tested with two accounts, including session persistence across server restarts, interaction isolation, and story expiry. Node server defaults to loopback; development storage is `data/vizorvia.sqlite`. Set `VIZORVIA_DB`, `HOST`, `PORT`, `PUBLIC_ORIGIN` and `SECURE_COOKIE=1` as appropriate for deployment. Do not expose the dev server to the internet without a production review and HTTPS.

Limitations: no email verification or mail-based password recovery, WebSocket/push delivery, pagination, external object storage, CDN/transcoding, automated moderation or direct-message/profile reporting, or end-to-end encrypted messages. Code-based recovery requires generating and retaining recovery codes before losing account access. Existing followers remain approved after switching to private. Public profile metadata and direct messages are not restricted by private-gallery approval. Seeded accounts are fictional, cannot sign in, and do not reply. Recent-post/story/message windows are bounded. The static build supports demo mode only. Desktop browser smoke checks were performed; mobile, cross-browser, load and external security audits remain pending.

Next: pagination and dedicated media storage → CDN/transcoding and additional moderation safeguards → mobile/production validation and push notifications. The 16-test local suite and static build pass; see the test report for browser verification boundaries. A public GitHub repository is not a public hosted service.

The six demo photo scenes were created for this project using AI. Captions and locations are illustrative, not verified photographs of those named locations. The initial local demo profile is prefilled and editable. The application does not incorporate Instagram branding or copied content.
