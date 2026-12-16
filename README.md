# Prime Forge — v5.0

Static community site (HTML/CSS/vanilla JS, no build step). Hosted on GitHub Pages at
`https://nemmartv.github.io/main1/`.

## Structure

| Path | What |
|---|---|
| `*.html` | Pages. Shared head/header/footer/scripts live between `<!-- pf:… -->` markers |
| `partials/` | Source of the shared layout (`head`, `header`, `footer`, `scripts`, `sprite`) |
| `tools/sync-layout.mjs` | Stamps partials into every page (`--check` = CI check) |
| `site.config.json` | Site URL, Discord invite, social links |
| `version.json` | Version shown on the site + Android update prompt |
| `css/prime-forge.css` | Design tokens (`--pf-*`) + core components |
| `css/pf-pages.css` | Page-specific components |
| `js/` | `main.js`, `player.js`, `intro.js`, `update-checker.js`, `anti-spam.js`, Discord helpers |
| `js/optional/` | Firebase feedback code — not loaded anywhere, kept for reference |
| `files/package/` | Gated downloads page (client-side gate, see Security) |
| `404.html` / `maintenance.html` | Error and maintenance pages (opt out of the maintenance redirect with `<html data-no-maintenance>`) |

## Editing the shared layout

Edit `partials/*.html` (or `site.config.json`), then:

```bash
node tools/sync-layout.mjs          # rewrite all pages
node tools/sync-layout.mjs --check  # verify nothing is stale
```

Never edit the content between `pf:` markers inside a page — it is overwritten.
Set the active nav item with `<body data-page="home|blog|events|games|downloads|about|reels|roblox|pubg|donate|contact">`.

## Releasing a new version

1. `version.json` → bump `version` (e.g. `5.1.0`) **and** `versionCode` (integer, must keep increasing; currently 500).
2. `js/update-checker.js` → set `CURRENT_VERSION_CODE` to the same number.
3. Upload the new APK, then set `apkUrl` in `version.json` and the Download button in `download.html`.
4. Add a changelog entry to `CHANGELOG.md` and a post in `blog.html`.
5. `node tools/sync-layout.mjs` and commit.

The Android app compares `versionCode` against `version.json`; pushing a higher code before the APK exists
will prompt users to download a file that is not there.

## Discord forms (support, subscribe, announce, applications)

`js/discord-config.js` ships with webhook URLs. **A webhook in client JS is public** — anyone can post to it.
Recommended setup:

1. Deploy `tools/discord-proxy-worker.js` as a Cloudflare Worker (instructions in its header).
2. Set `proxyUrl` in `js/discord-config.js` and blank the `*Webhook` fields.
3. Rotate the old webhooks in Discord (Channel settings → Integrations → Webhooks).

The announcements form needs the staff key (`STAFF_KEY` secret) when used through the relay.
`applications` has no target configured by default, so `prohit.html` shows "Applications closed" until you add one.

## Security notes

- `files/package/` login and file passwords are checked in the browser. They are visible in the page source —
  treat the gate as a speed bump, not protection. Put private files behind real authentication if they matter.
- `js/anti-spam.js` is a client-side courtesy limiter (cooldowns, honeypots); the server-side relay is what actually protects Discord.

## Local preview

```bash
python3 -m http.server 8765   # then open http://localhost:8765/
```
