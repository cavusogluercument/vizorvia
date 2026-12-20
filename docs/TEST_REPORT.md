# Test report — v0.1.0

Date: 20 December 2026

## Executed model tests

`npm test`: **8 passed, 0 failed**. Includes independent seed state, toggles, filtering and Turkish search, comments, posting, local messaging, invalid storage recovery and preference restoration.

## Executed managed Chromium browser validation

Observed: feed loads; Nature filter returns two cards; story next changes Ada to Deniz; new post increases count to seven; post appears on own profile; like counter increases; submitted comment is shown; saved collection grows to two items; Istanbul search returns two posts; local chat composer appends a bubble; following count grows from three to four and creator profile reflects the new follow; notifications/settings render; dark theme persists after reload.

15 actual JPEG screenshots are committed in docs/screenshots. Screenshots reflect demo-state interactions. Actual application media was subsequently compressed to WebP without changing scene content.

## Verification boundaries

Standalone Playwright suite is provided for reproduction but did not complete in the environment due to a missing standalone Chromium executable. The managed browser was used for manual smoke checks instead. Full upload, profile editing submission, story creation, reset, mobile viewport, cross-browser, load, security, accessibility and production multi-user tests are not claimed.
