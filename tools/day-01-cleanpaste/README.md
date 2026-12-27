# Day 01: CleanPaste — Free Online Text Cleaner

> **Strip ChatGPT Markdown, fix broken PDF line wraps, purge invisible Unicode characters, and remove HTML formatting in one click—100% locally in your browser.**

- **Live URL:** [https://rahulbbk.github.io/100-days-100-tools/tools/day-01-cleanpaste/](https://rahulbbk.github.io/100-days-100-tools/tools/day-01-cleanpaste/)
- **Status:** Completed (Live on GitHub Pages, Google Search Console indexed, Morning + Evening Reels published on Instagram)
- **Part of:** [RigelSpur — 100 Days, 100 Tools](../../README.md)

## Problem It Solves

Copying text from AI assistants (ChatGPT, Claude, Gemini), multi-column PDFs, Google Docs, and websites introduces invisible and visual formatting clutter:
- Markdown syntax (`###`, `**bold**`, backticks, blockquote `>`, AI citation tags like `【12†source】`)
- Invisible Unicode characters (`U+200B` Zero-Width Space, `U+00A0` Non-Breaking Space, `U+FEFF` BOM, `U+00AD` Soft Hyphen) that break code, JSON, CSVs, and SEO matching
- Jagged mid-sentence line wraps and split hyphenated words from PDFs
- Smart quotes/em-dashes (`“ ”`, `—`) and HTML markup/entities

## Target Audience

- Content writers, marketers, and SEO editors pasting AI drafts into CMS platforms, Google Docs, LinkedIn, or email
- Researchers and students extracting clean paragraphs from PDFs
- Developers and operations teams sanitizing text before pasting into JSON, SQL, CSVs, or forms

## Core Features

- **5 One-Click Smart Presets:** `AI / ChatGPT Clean`, `PDF Line Fixer`, `Strict Plain Text`, `Hidden Unicode Purge`, and `List & Data Clean` (with `?preset=...` URL support)
- **Live Hidden Unicode Inspector:** Detects and lists exact invisible code points (`U+200B`, `U+00A0`, `U+FEFF`, `U+00AD`, etc.) found and purged
- **Auto-Clean on Paste:** Instant real-time cleaning with live before/after char, word, line, and fix counters
- **Granular Custom Rules:** 10 toggleable cleaning rules synced with presets
- **Safe Client-Side Processing:** Pure pattern-based processing (zero `innerHTML` execution, zero server uploads)
- **SEO & Accessibility Ready:** Semantic HTML5, `@graph` JSON-LD (`WebApplication`, `HowTo`, `FAQPage`, `WebSite`, `Organization`), `robots.txt`, `sitemap.xml`, `manifest.webmanifest`, keyboard shortcuts (`Ctrl/Cmd+Enter`), light/dark theme

## Tech Stack

- HTML5 + CSS3 (responsive Grid/Flexbox, light/dark theme variables, zero external frameworks)
- Vanilla JavaScript (`cleaner.js` pure engine + `app.js` UI controller)

## Run Locally

```bash
# Run automated engine unit tests (requires Node.js)
node --test tools/day-01-cleanpaste/cleaner.test.js

# Serve locally in your browser
python -m http.server 8000 -d tools/day-01-cleanpaste
```

## Deployment & Search Indexing

- Hosted live on **GitHub Pages** from `main` at `https://rahulbbk.github.io/100-days-100-tools/tools/day-01-cleanpaste/`.
- Canonical URL, `robots.txt`, `sitemap.xml`, and JSON-LD `@graph` all point to the live GitHub Pages URL (can be updated anytime if moved to a custom `.com` domain or Cloudflare Pages).
- Submit `https://rahulbbk.github.io/100-days-100-tools/tools/day-01-cleanpaste/sitemap.xml` in **Google Search Console** to trigger indexing.

## Testing Checklist

- [x] Engine unit tests pass (`6/6` in `cleaner.test.js`)
- [x] Desktop viewport tested (`1065x908`) with zero console errors
- [x] Mobile viewport tested (`390x844`) with zero horizontal overflow
- [x] JSON-LD and meta tag lengths validated
- [x] Public URL deployed and live smoke test verified

## Monetization Strategy

1. **Top-of-funnel distribution:** Capture repeat daily users for `RigelSpur` and cross-link into upcoming tools (Days 2–30).
2. **Pro browser extension / desktop utility (\$5–\$9 one-time):** Validate demand for instant system-wide clipboard sanitization via hotkey.
3. **B2B / Agency custom sanitization scripts:** Offer custom bulk cleaning pipelines and CMS/CRM formatting integrations.
