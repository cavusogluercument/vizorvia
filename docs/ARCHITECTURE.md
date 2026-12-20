# Architecture

```text
Browser UI
  ├── public/app.js: render, navigation and interaction
  ├── public/model.js: state, sample data and pure operations
  ├── public/style.css: original visual system, responsive layout
  └── localStorage: vizorvia.v1
Local Node server (server.mjs) -> public/
Static build (npm run build) -> dist/
```

State: profile, posts, liked and saved identifiers, follows, stories, seen markers, theme, chat messages and notification read flag. Local interactions re-render the UI and persist to the browser.

Local server binds on 127.0.0.1 and applies path and header checks. User text is escaped; image uploads are client-side restricted to PNG/JPEG/WEBP/GIF and 2 MB. Storage failures display a warning. These controls do not replace server authentication, authorization, upload inspection, moderation or encryption.

User-created content and messages remain local. A demo deep link can reference a post in the same browser; it does not transfer that post to other users.
