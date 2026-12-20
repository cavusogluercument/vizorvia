# VIZORVIA

**A new perspective on photo-sharing.** · v0.2.0

An original, responsive photo-sharing community prototype. VIZORVIA features an independent forest-green identity, curated photography, and a Turkish-language interface.

[Turkish README](README.tr.md) · [Changelog](CHANGELOG.md) · [Architecture](docs/ARCHITECTURE.md) · [Test report](docs/TEST_REPORT.md) · [Name check](docs/NAME_CHECK.md)

![Authenticated feed — actual application screenshot](docs/screenshots/18-server-feed.jpg)

## Features

| Module | Implemented behavior |
| --- | --- |
| Feed | Seeded posts, following filter, creator suggestions |
| Moments | Story viewer, previous/next, seen state, new story, 24-hour expiry |
| Explore | Category filtering, text and creator search |
| Publishing | Original demo images or local image upload (2 MB), captions, locations, categories, delete own post |
| Post details | Like/unlike, comment, save, authenticated deep-link sharing |
| Collection | Saved posts |
| Profiles | View/edit profile, view creators, follow/unfollow |
| Messaging | Persistent account-to-account inbox and message composer |
| Notifications | Database-backed interaction notifications |
| Settings | Light/dark mode, Persisted preferences, follower visibility, logout, optional demo reset |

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

## Application screenshots

New server-mode screenshots captured during browser verification: 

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

Limitations: no email verification/password reset, follow-request approval, moderation, push or real-time updates, pagination, object storage, or end-to-end encrypted messages. Follower-only visibility is implemented, but following does not require approval. Seeded accounts are fictional, cannot sign in, and do not reply. Recent-post/story/message windows are bounded. The static build supports demo mode only. Desktop browser smoke checks were performed; mobile, cross-browser, load and external security audits remain pending.

Next: approved follow requests and account recovery → dedicated media storage and pagination → real-time communication → moderation and production/mobility testing.

The six demo photo scenes were created for this project using AI. Captions and locations are illustrative, not verified photographs of those named locations. The initial local demo profile is prefilled and editable. The application does not incorporate Instagram branding or copied content.
