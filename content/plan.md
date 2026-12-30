# TEJ TOOL — Social media content agent (plan + research)

Goal: ek AI agent jo roz TEJ TOOL ke liye **Hindi** content banaye —
script → idea → photo → video (AI voice, koi gaana nahi) → **Telegram par URMIL ko approval ke liye bheje** →
URMIL ✅ kare → tab Instagram (aur baad me baaki social) par post.

**Approval rule:** URMIL ki permission ke BINA kuch upload nahi hoga. Agent sirf draft banata hai.

---

## Architecture (decided)

```
Daily trigger (cron)
  -> Cloud agent (Claude) : script + Hindi caption + hashtags   [free-ish, cloud session]
  -> edge-tts            : Hindi voiceover (hi-IN-SwaraNeural)   [FREE, commercial OK]
  -> HTML/CSS -> PNG     : brand photo/graphic (Playwright)      [FREE, cloud has Chromium]
  -> ffmpeg              : photo(s) + voice + burned captions -> 9:16 reel  [FREE]
  -> Worker /tg-send     : Telegram par draft (photo/video + caption)  [token Cloudflare me]
  -> URMIL reviews on Telegram -> ✅ -> posts to Instagram
```

- **Host:** persistent cloud session + daily trigger (blog agent jaisa — proven). Cloud env me Chromium/Playwright hai; ffmpeg/edge-tts build time par verify karna.
- **Delivery:** Telegram bot (project me token concept pehle se). Token Cloudflare secret me hi rahega — agent worker route `/tg-send` ko call karega (AGENT_KEY se), worker Telegram ko bhejega.
- **Posting (Phase 1):** URMIL manually post kare (ya Metricool free). **Apna Meta app / API auto-publish baad me** (warm-up ke baad).

---

## Research findings (Dec 2026)

### 1. Instagram auto-publish (agar API se karein)
- Sirf **Business/Creator** account + ek **Facebook Page** + Meta app + permission `instagram_business_content_publish` (app review lagti hai — time lagta hai).
- Reels: container banao (public video URL) -> process hone do -> publish. API par reel **~90 sec max**.
- Rate limit: ~25–100 posts / 24h (account ke hisaab se; `publishing_limit` endpoint se poochho, hardcode mat karo).
- **Faisla:** abhi apna app review NA karein. Metricool (neeche) ya manual use karein.

### 2. AI voice (TTS) — Hindi
- ✅ **edge-tts** (Microsoft Edge neural voices) — **FREE, no API key, commercial OK**, achhi Hindi voices: `hi-IN-SwaraNeural` (female), `hi-IN-MadhurNeural` (male). **Default yahi.**
- TTSMaker — free 20,000 chars/week, commercial OK (backup).
- ⚠️ **ElevenLabs free** (10k chars/month) — **commercial license NAHI**, paid marketing me use nahi kar sakte. Paid Starter ~$5/mo agar premium voice chahiye.

### 3. Video (faceless reels)
- Fully-free AI text-to-video me watermark/credit limit hota hai.
- **Best reliable free:** template reel = brand images/slides + edge-tts voice + burned Hindi captions, **ffmpeg** (automation) ya **CapCut** (free app, auto-captions, manual).
- Recommendation: Phase 2 me **ffmpeg** se automate (cloud). Jab tak chahe to CapCut se manual polish.

### 4. Scheduler (apna Meta app avoid karne ka rasta)
- **Metricool free:** 1 brand, ~20 posts/month, **Reels auto-publish** karta hai. IG Business connect karo, agent video+caption banaye, Metricool se publish. (URMIL no-song chahte hain — woh anyway nahi chahiye.)
- Buffer/Publer free bhi reels schedule karte hain (limits chhoti).

### 5. Naya Instagram account — safe warm-up
- IG official number nahi deta; par safe baseline:
  - **Pehle 3 din:** 0–1 post/din, thoda organic browse/engage.
  - **Din 4–14:** 1 reel/din tak.
  - Automation se bulk posting NA karo; same content multiple accounts par NA daalo.
- **Hamara agent isi ke saath fit:** roz 1 draft, URMIL manually post — natural lagta hai, ban risk kam.

---

## Tool stack (free-first)

| Step | FREE (start) | Paid (upgrade) |
|---|---|---|
| Script/caption/idea | Cloud agent (Claude) | — |
| AI voice (Hindi) | **edge-tts** (SwaraNeural) | ElevenLabs Starter ~$5/mo |
| Photo/graphic | HTML->PNG (Playwright) / Canva free | Canva Pro |
| Video | **ffmpeg** / CapCut free | — |
| Captions on video | ffmpeg burn / CapCut auto | — |
| Approval | **Telegram bot** | — |
| Posting | Manual / Metricool free | Metricool/Buffer paid |

Start cost ≈ **₹0** (bas cloud agent ka chhota kharch). Quality/scale par hi paid.

---

## Phased roadmap

- **Phase 0 (abhi, local prep — DONE/in progress):** brand.json, topics, sample Hindi posts, is plan ko taiyar.
- **Phase 1:** roz **1 photo + Hindi caption** draft -> Telegram -> URMIL approve -> manual post. (Reliable, fast.)
- **Phase 2:** **reel** add — images + edge-tts Hindi voice + burned captions (ffmpeg), 9:16, <=60s.
- **Phase 3:** auto-publish (Metricool ya apna Meta app jab account healthy), aur YouTube Shorts/Facebook.

---

## URMIL ko jo chahiye (morning checklist)
1. Instagram ka **handle/naam** (brand.json me "handle" bharni hai).
2. **Telegram:** apne bot ko ek message bhejo (taaki hum chat_id le sakein). Agar bot nahi bana to **@BotFather** se banao, token lo.
3. Cloudflare secrets (chat me kabhi paste mat karna — seedha Cloudflare me):
   - `TG_BOT_TOKEN` = Telegram bot token
   - `TG_CHAT_ID` = URMIL ka chat id
   - `AGENT_KEY` = ek lamba random secret (agent worker ko call karne ke liye; worker + cloud session dono me)
4. Decide: posting **manual** se shuru (recommended) ya Metricool free connect.

---

## Worker route (ready to add when wiring Telegram — token stays in Cloudflare)

`/tg-send` (agent -> worker -> Telegram) and `/tg-whoami` (find chat_id once). Admin/agent-key gated.
Add before `export default`; routes near other `if (path === ...)` lines. Needs redeploy + the 3 secrets above.

```js
// --- Telegram delivery (draft -> URMIL for approval). Secrets live ONLY in Cloudflare. ---
async function tgCall(env, method, body) {
  const r = await fetch('https://api.telegram.org/bot' + env.TG_BOT_TOKEN + '/' + method, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  return r.json();
}
async function handleTgWhoami(request, env) {        // call once after messaging the bot
  const b = await request.json().catch(() => ({}));
  if (String(b.key || '') !== env.ADMIN_KEY) return new Response('forbidden', { status: 403 });
  const j = await tgCall(env, 'getUpdates', {});
  const ids = (j.result || []).map(u => (u.message && u.message.chat && u.message.chat.id)).filter(Boolean);
  return jsonRes({ ok: true, chatIds: [...new Set(ids)] }, 200);
}
async function handleTgSend(request, env) {          // agent posts a draft here
  const b = await request.json().catch(() => ({}));
  if (String(b.key || '') !== env.AGENT_KEY) return new Response('forbidden', { status: 403 });
  const chat = env.TG_CHAT_ID;
  if (b.video) return jsonRes(await tgCall(env, 'sendVideo', { chat_id: chat, video: b.video, caption: (b.caption || '').slice(0, 1024) }), 200);
  if (b.photo) return jsonRes(await tgCall(env, 'sendPhoto', { chat_id: chat, photo: b.photo, caption: (b.caption || '').slice(0, 1024) }), 200);
  return jsonRes(await tgCall(env, 'sendMessage', { chat_id: chat, text: (b.text || '').slice(0, 4096) }), 200);
}
// routes:
// if (path === '/tg-whoami') return handleTgWhoami(request, env);
// if (path === '/tg-send')   return handleTgSend(request, env);
```

Note: sendPhoto/sendVideo ko public URL chahiye. Cloud agent media ko ek temp public jagah (R2/pages ya catbox jaisa) par daale, ya chhoti file multipart se bheje (alag helper). Phase 1 (sirf photo+caption) ke liye HTML->PNG ko R2/Pages par rakh ke URL bhejna sabse simple.
