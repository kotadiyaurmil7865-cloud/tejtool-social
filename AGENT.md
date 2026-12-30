# TEJ TOOL — daily social agent runbook

This repo is run by a **daily cloud agent** (a scheduled Claude session). TEJ TOOL is a Chrome extension that
auto-processes marketplace seller orders (Myntra/MDirect, Ajio, Meesho, Snapdeal, LimeRoad; Flipkart soon):
one click → picklist + packed labels + invoice merged into tidy PDFs. Marketing is in **Hindi**, brand = navy + orange.

## Hard rules
- **Nothing is posted anywhere automatically.** The agent only DRAFTS and sends options to URMIL's Telegram for approval.
- Content in **Hindi** (Devanagari). No song / trending audio in reels (voice only).
- Keep it on-brand: honest, simple, seller-focused. Read `brand.json` for colors, pillars, tone.

## What a run does
1. Read `brand.json` and `gen/used-ideas.json` (so you don't repeat past angles/headlines).
2. Decide the slot from the current time: **post** slot (image) or **reel** slot.
3. **Posts:** write **2–3 FRESH Hindi options**, each a spec `{ id, eyebrow, headline, sub, chips[], caption, hashtags }`
   (headline may use `{orange ...}` to highlight a phrase). Render each: `node gen/make_post.js --spec <spec.json> gen/out/<id>.png`.
   Send each to Telegram (option 1/2/3) via the worker `/notify-photo`. The caption ends with "haa/na — koi pasand?".
4. **Reels:** write a fresh ~16s Hindi voiceover into `reels/voice-script.txt`, run `node reels/gen-voice.js`
   (Sarvam voice via the worker — fits the ~17.5s reel), then `cd reels && npx remotion render src/index.ts TejReel out/reel.mp4`,
   send via `/notify-video`. (Reel visuals: `reels/src/`.)
5. Append each idea you sent to `gen/used-ideas.json` and commit+push (best-effort; sending still counts if push fails).

## Sending to Telegram (approval channel)
Worker base: `https://tejtool-alerts.kotadiyaurmil7865.workers.dev`. The **pairId** (which messages URMIL's chat) is
NOT stored in this public repo — the daily agent receives it from the trigger prompt / `TG_PAIRID` env.
Always send a browser `user-agent` header
(Cloudflare 403s the default python/urllib UA). Routes: `/notify-photo`, `/notify-video`, `/notify` {pairId,b64/text,caption}.
Voice: `/tts` {pairId,text,speaker?,pace?} — the Sarvam key stays a Cloudflare secret; never put any key in this repo.

## Tools in this repo
- `gen/make_post.js` — branded 1080×1350 post image (headless Chrome; Hindi font embedded). `--spec` for fresh ideas.
- `reels/` — Remotion reel project + `gen-voice.js` (Sarvam Hindi voiceover). `npm install` in `reels/` on a fresh clone.
- `daily.js` — simple single-post runner (legacy Stage-A helper).
