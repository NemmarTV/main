#!/usr/bin/env node
/**
 * Prime Forge — layout sync
 * Stamps the shared <head> tags, header, footer and script block (from /partials)
 * into every page between its  <!-- pf:NAME --> ... <!-- /pf:NAME -->  markers.
 *
 *   node tools/sync-layout.mjs          rewrite pages in place
 *   node tools/sync-layout.mjs --check  exit 1 if any page is out of date
 *
 * No dependencies. Reads site.config.json + version.json.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const CHECK = process.argv.includes("--check");
const read = (p) => fs.readFileSync(path.join(ROOT, p), "utf8");
const cfg = JSON.parse(read("site.config.json"));
const ver = JSON.parse(read("version.json"));

const SHORT = String(ver.version).replace(/\.0$/, "") || "5";           // "5.0.0" -> "5.0"
const VERSION_SHORT = String(ver.version).split(".").slice(0, 2).join("."); // "5.0"
const VERSION = String(ver.version);
const YEAR = new Date().getFullYear();

const partial = (n) => read(`partials/${n}.html`).trimEnd();
const sprite = partial("sprite");
const symbols = [...sprite.matchAll(/<symbol id="([^"]+)"[\s\S]*?<\/symbol>/g)].map((m) => ({ id: m[1], xml: m[0] }));

// Per-page navigation key (data-page on <body>) -> which header link is "current"
function pruneSprite(html) {
  const used = new Set([...html.matchAll(/href="#((?:i|b)-[a-z0-9-]+|pf-mark)"/g)].map((m) => m[1]));
  const kept = symbols.filter((s) => used.has(s.id)).map((s) => s.xml).join("");
  return sprite.replace(/(<svg[^>]*>)[\s\S]*(<\/svg>)\s*$/, `$1${kept}$2`);
}

const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");

function walk(dir, out = []) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (["node_modules", "partials", "tools", ".git"].includes(e.name)) continue;
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p, out);
    else if (e.name.endsWith(".html")) out.push(p);
  }
  return out;
}

function fill(tpl, ctx) {
  return tpl
    .replaceAll("{{ROOT}}", ctx.root)
    .replaceAll("{{VERSION_SHORT}}", VERSION_SHORT)
    .replaceAll("{{VERSION}}", VERSION)
    .replaceAll("{{YEAR}}", String(YEAR))
    .replaceAll("{{DISCORD}}", cfg.discordInvite)
    .replaceAll("{{YOUTUBE}}", cfg.socials.youtube)
    .replaceAll("{{TIKTOK}}", cfg.socials.tiktok)
    .replaceAll("{{FACEBOOK}}", cfg.socials.facebook)
    .replaceAll("{{GITHUB}}", cfg.socials.github);
}

function block(html, name, body) {
  const re = new RegExp(`(<!-- pf:${name} -->)[\\s\\S]*?(<!-- /pf:${name} -->)`);
  if (!re.test(html)) return { html, found: false };
  return { html: html.replace(re, (_, a, b) => `${a}\n${body}\n${b}`), found: true };
}

function markCurrent(header, key) {
  if (!key) return header;
  let out = header.replace(new RegExp(`(<a [^>]*data-nav="${key}")`), `$1 aria-current="page"`);
  // highlight the dropdown trigger when the current page lives inside it
  if (/class="nav-mega"[\s\S]*aria-current="page"[\s\S]*<\/div>\s*<\/div>/.test(out)) {
    const inMega = new RegExp(`<div class="nav-mega"[\\s\\S]*?data-nav="${key}" aria-current="page"`).test(out);
    if (inMega) out = out.replace('class="nav-trigger"', 'class="nav-trigger has-active"');
  }
  return out;
}

let changed = 0;
for (const file of walk(ROOT)) {
  const rel = path.relative(ROOT, file);
  const src = fs.readFileSync(file, "utf8");
  if (!/<!-- pf:/.test(src)) continue;
  const depth = rel.split(path.sep).length - 1;
  const ctx = { root: "../".repeat(depth) };
  const key = (src.match(/<body[^>]*\sdata-page="([^"]+)"/) || [])[1];

  let html = src;
  const title = (src.match(/<title>([\s\S]*?)<\/title>/) || [])[1]?.trim() || cfg.name;
  const desc = (src.match(/<meta\s+name="description"\s+content="([^"]*)"/) || [])[1] || "";
  const url = new URL(rel.replace(/index\.html$/, ""), cfg.siteUrl).href;
  const og = [
    `<link rel="canonical" href="${esc(url)}" />`,
    `<meta property="og:type" content="website" />`,
    `<meta property="og:site_name" content="${esc(cfg.name)}" />`,
    `<meta property="og:title" content="${title}" />`,
    `<meta property="og:description" content="${desc}" />`,
    `<meta property="og:url" content="${esc(url)}" />`,
    `<meta property="og:image" content="${esc(new URL(cfg.ogImage, cfg.siteUrl).href)}" />`,
    `<meta name="twitter:card" content="summary_large_image" />`,
  ].join("\n");

  html = block(html, "head", fill(partial("head"), ctx) + "\n" + og).html;
  // header must be filled before sprite pruning so its icons are counted
  const headerBody = markCurrent(fill(partial("header"), ctx), key);
  html = block(html, "header", headerBody).html;
  html = block(html, "footer", fill(partial("footer"), ctx)).html;
  html = block(html, "scripts", fill(partial("scripts"), ctx)).html;
  html = html.replace("{{SPRITE}}", "@@SPRITE@@");
  html = html.replace(/<svg[^>]*class="pf-sprite"[\s\S]*?<\/svg>/, "@@SPRITE@@");
  html = html.replace("@@SPRITE@@", () => pruneSprite(html.replace("@@SPRITE@@", "")));

  if (html !== src) {
    changed++;
    if (CHECK) console.log("out of date:", rel);
    else fs.writeFileSync(file, html);
  }
}
if (CHECK) process.exit(changed ? 1 : 0);
console.log(changed ? `synced ${changed} page(s)` : "all pages up to date");
