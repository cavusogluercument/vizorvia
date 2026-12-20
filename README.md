# VIZORVIA

**A new perspective on photo-sharing.** · v0.1.0

An original, responsive photo-sharing community prototype. VIZORVIA features an independent forest-green identity, curated photography, and a Turkish-language interface.

[Turkish README](README.tr.md) · [Changelog](CHANGELOG.md) · [Architecture](docs/ARCHITECTURE.md) · [Test report](docs/TEST_REPORT.md) · [Name check](docs/NAME_CHECK.md)

![Feed — actual application screenshot](docs/screenshots/01-feed.jpg)

## Features

| Module | Implemented behavior |
| --- | --- |
| Feed | Seeded posts, following filter, creator suggestions |
| Moments | Story viewer, previous/next, seen state, new local story |
| Explore | Category filtering, text and creator search |
| Publishing | Original demo images or local image upload (2 MB), captions, locations, categories, delete own post |
| Post details | Like/unlike, comment, save, local deep-link sharing |
| Collection | Saved posts |
| Profiles | View/edit profile, view creators, follow/unfollow |
| Messaging | Local demo inbox and message composer |
| Notifications | Seeded activity items |
| Settings | Light/dark mode, local preferences, confirmed reset |

All data and interactions are local to the browser. This is a single-browser prototype, not a deployed multi-user social network.

## Quick start

Node.js 20+ (no third-party npm dependencies):

```bash
npm start
```

Open http://127.0.0.1:4173.

```bash
npm test   # model unit tests
npm run build # static files in dist/
```

Optional browser checks:

```bash
pip install playwright
python -m playwright install chromium
# with npm start running:
python scripts/capture_and_test.py
```

## Application screenshots

Actual screenshots from the running application (some reflect demo interactions).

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
- Browser-local persistence using localStorage
- Dependency-free Node HTTP server
- Node built-in test runner and GitHub Actions configuration

## Scope and roadmap

Production user registration and authentication, shared database, real-time multi-user chat, push notifications, moderation, 24-hour story expiry and server-side media security are **not implemented**. The privacy switch is a preference only, not access control. The optional standalone Playwright suite has not been fully run because a standalone browser binary was unavailable in the delivery environment. Desktop managed-browser checks were completed; mobile device visual validation remains pending.

Next: database and API → identity and media storage → real-time communication → moderation and mobile tests.

The six demo photo scenes were created for this project using AI. Captions and locations are illustrative, not verified photographs of those named locations. The initial local demo profile is prefilled and editable. The application does not incorporate Instagram branding or copied content.
