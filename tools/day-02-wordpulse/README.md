# Day 02: WordPulse — Free Word, Character & Script Counter

> **Live word/character counter with Google SERP pixel estimation, 2026 social media cutoff bars, readability scoring, keyword density, and Shorts/Reels speaking time (150 WPM).**

- **Live URL:** [https://rahulbbk.github.io/100-days-100-tools/tools/day-02-wordpulse/](https://rahulbbk.github.io/100-days-100-tools/tools/day-02-wordpulse/)
- **Status:** Deployed (Live on GitHub Pages; awaiting Morning 6 PM publish + Evening Demo to mark Completed)
- **Part of:** [RigelSpur — 100 Days, 100 Tools](../../README.md)

## Problem It Solves

Standard word counters give raw totals without showing where Google truncates titles in pixels, where Instagram/LinkedIn collapse opening hooks behind *"...more"*, or whether a Short/Reel script exceeds 60 seconds at natural speaking pace.

## Target Audience

- Short-form video creators timing YouTube Shorts & Instagram Reels scripts (`150 WPM`)
- SEO writers checking title tag pixel width (`~600px`), meta descriptions, and keyword density
- Social media managers validating captions, hashtags, and weighted X (Twitter) character counts

## Core Features

- **Real-Time Core Counts:** Words, characters (with/without spaces), sentences, paragraphs, lines, reading time (`200 WPM`), and speaking time (`130` / `150` / `180 WPM` with `Short Ready` indicator)
- **Live SEO & Social Cutoffs:** Google Title (`50–60` chars + `~px`), Google Meta (`120`/`160`), Instagram Caption (`125`/`2,200` + `5`-tag check), YouTube Title (`70`/`100`), LinkedIn (`140`/`3,000`), and X Weighted (`280` with URLs=`23`, emojis/CJK=`2`)
- **Readability & Keywords:** Flesch Reading Ease score and top 8 non-stop-word keywords
- **CleanPaste Integration:** Detects invisible Unicode characters (`U+200B`, `U+00A0`, BOM) and links directly to [Day 1: CleanPaste](../day-01-cleanpaste/)
- **Privacy & Export:** 100% client-side, optional word goal bar, `.txt` save, and `.json` stats export

## Tech Stack

- HTML5 + CSS3 (responsive Grid/Flexbox, light/dark zero-flash theme)
- Vanilla JavaScript (`counter.js` pure engine + `app.js` UI controller)

## Run Locally

```bash
node --test tools/day-02-wordpulse/counter.test.js
python -m http.server 8000 -d tools/day-02-wordpulse
```

## Testing Checklist

- [x] Engine unit tests pass (`6/6` in `counter.test.js`)
- [x] Desktop & mobile viewport QA verified with zero console errors
- [x] JSON-LD & SEO metadata validated
- [x] Live GitHub Pages deployment verified

## Monetization Strategy

1. **Creator/SEO Chrome Extension Bundle:** Combine WordPulse + CleanPaste as an inline browser extension for Google Docs, X, LinkedIn, and CMS editors.
2. **Custom CMS QA Integrations:** Tailored character/pixel/readability validators for editorial teams and agencies.
