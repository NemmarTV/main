# Changelog

## 5.0.0 — 2026-12-13

### Brand & design
- Rebranded to **Prime Forge** (was "4∆4 Not Found"): new mark, favicon set, OG image, web manifest.
- New design system: graphite background, ember→gold accent, self-hosted Chakra Petch / Manrope / JetBrains Mono, inline SVG icons (no emoji UI).
- All pages rebuilt on shared partials stamped by `tools/sync-layout.mjs`; version label comes from `version.json`.
- Redesigned home, About, News, Events, Games, Downloads, Highlights, Roblox, Donate, Support, legal pages, clan page, maintenance; new 404 page.
- Music player is now a floating dock (collapsed by default, audio loads on first play, state kept across pages).
- Intro splash shows once per session, is skippable and respects reduced motion.
- Mobile navigation drawer, `aria-current` nav highlighting, skip link, focus styles.

### Fixes
- `update-checker.js` had a syntax error (`window.404NotFoundUpdate`) that stopped it loading — fixed; Android detection tightened (no more prompts for ordinary Android browsers); server text is escaped; https-only APK links.
- Support form: removed the permanent one-message-per-browser lockout (now a 5-minute cooldown); subscribe stays one-time.
- Anti-spam bans now expire (24 h); neutral message instead of insults.
- Global Space-bar hijack and `beforeunload` prompt removed from the player.
- Visitor text can no longer trigger `@everyone` / role pings through webhooks.
- DevTools / right-click blocking removed from the package gate; countdown timer leak fixed.
- Maintenance mode no longer ships a stale end date; internal names renamed (`PF_MAINT`).
- Broken/duplicated links, stray inline styles and unreferenced assets cleaned up; two Discord invites unified.
- Removed fake "anti-cheat scan"/"permanent ban" copy on the package page and two placeholder resource cards.

### Added
- `pubgsteam.html` — copy-ready PUBG Steam launch options with a per-option breakdown (linked under Community and in the footer).
- `tools/discord-proxy-worker.js` Cloudflare relay template; `proxyUrl` option in `js/discord-config.js`.
- Staff-key field on the announcement page; public link to it removed from the clan page.
- `README.md`, this changelog, `tools/sync-layout.mjs`.

### Removed
- Firebase scripts from pages (code kept in `js/optional/`).
- Old-brand logos, spam-wall images, dead `files/post` CSS/JS (included a hard-coded admin password), zero-byte junk files.

### Versioning
- Displayed version restarts at **5.0**; `versionCode` is **500** (> old 217) so existing Android installs still detect updates.
