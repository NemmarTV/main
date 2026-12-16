/* Prime Forge v5.0 — Discord delivery config
 *
 * SECURITY: a webhook URL placed in client-side JS is PUBLIC. Anyone who opens DevTools can read it
 * and post to your channel. Recommended: deploy tools/discord-proxy-worker.js (Cloudflare Worker),
 * put the real webhooks in the worker's secrets, set proxyUrl below and blank the *Webhook fields.
 * Rotate any webhook that has ever been committed to a public repo.
 */
window.PB_DISCORD = {
  // e.g. "https://prime-forge-relay.<you>.workers.dev" — when set it is used instead of the webhooks
  proxyUrl: "",
  siteUrl: "https://nemmartv.github.io/main1",
  logoUrl: "https://nemmartv.github.io/main1/images/brand/logo-256.png",
  brandLogoUrl: "https://nemmartv.github.io/main1/images/brand/logo-256.png",
  applicationsWebhook: "",
  announcementsWebhook: "",
  supportWebhook:
    "https://discord.com/api/webhooks/1546940265422655639/CJ88vonpvWldrqxXUpnkEHJb7uLSyW7tj8VLV_TphQunuCu5Eo42HxdLGaz0oNquEOw_",
  subscribeWebhook:
    "https://discord.com/api/webhooks/1546940776129241118/7_-EH0cF927c27koe3qyBVo60iYWsLdX7An9zpEWTuzK_stRgEXI0D4SEA9_0yF6B3yL",
  username: "Prime Forge Support",
  announceUsername: "Prime Forge Announcements",
  supportUsername: "Prime Forge Support",
  subscribeUsername: "Prime Forge Subscribe",
  applicationsMention: "",
  siteStatusMessage: ""
};
