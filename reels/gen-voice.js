// TEJ TOOL - generate the reel voiceover with Sarvam (Bulbul v4-flash), Hindi.
// The Sarvam API key is NEVER here - it lives only as a Cloudflare SECRET (SARVAM_KEY) on the telegram worker,
// and we call the worker's /tts route (guarded by the pairId). So this file is safe to commit to a private repo.
//
//   node gen-voice.js                 -> reads voice-script.txt, pace 1.0, voice ishita_hi_ads
//   node gen-voice.js 0.95            -> same, but pace 0.95 (slower; 0.5..2.0)
//   node gen-voice.js 1.0 simran_hi_news   -> pick a different Hindi voice
//
// Output: public/voice.mp3  (what Reel.tsx already plays). Prints the clip length + a pace hint to fit the reel.
const fs = require('fs');
const path = require('path');

const WORKER_URL = process.env.WORKER_URL || 'https://tejtool-alerts.kotadiyaurmil7865.workers.dev';
// pairId only messages URMIL's chat (NOT a secret). This repo is public, so pass it in: TG_PAIRID=<id> node gen-voice.js
const TG_PAIRID = process.env.TG_PAIRID || '';
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36';
const TARGET_SEC = 16.9; // the reel timeline (config.ts DURATION 525f @30fps = 17.5s) is built around ~16.9s of voice

// Exact mp3 duration by walking every Layer-3 frame (handles MPEG1 and MPEG2/2.5 - Sarvam at 24000 Hz is MPEG2,
// so a single-frame CBR guess is wrong). Sums each frame's sample-time; robust to VBR. Returns seconds.
function mp3Seconds(buf) {
  const BR_V1 = [0, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320];
  const BR_V2 = [0, 8, 16, 24, 32, 40, 48, 56, 64, 80, 96, 112, 128, 144, 160];
  const SR = { 3: [44100, 48000, 32000], 2: [22050, 24000, 16000], 0: [11025, 12000, 8000] };
  let i = 0, dur = 0;
  if (buf[0] === 0x49 && buf[1] === 0x44 && buf[2] === 0x33) { const sz = ((buf[6] & 0x7f) << 21) | ((buf[7] & 0x7f) << 14) | ((buf[8] & 0x7f) << 7) | (buf[9] & 0x7f); i = 10 + sz; }
  while (i + 4 < buf.length) {
    if (buf[i] === 0xff && (buf[i + 1] & 0xe0) === 0xe0) {
      const ver = (buf[i + 1] >> 3) & 3, layer = (buf[i + 1] >> 1) & 3;
      const brI = (buf[i + 2] >> 4) & 0xf, srI = (buf[i + 2] >> 2) & 3, pad = (buf[i + 2] >> 1) & 1;
      if (layer !== 1 || brI === 0 || brI === 15 || srI === 3 || ver === 1) { i++; continue; }
      const v1 = ver === 3, br = (v1 ? BR_V1 : BR_V2)[brI] * 1000, sr = SR[ver][srI];
      const flen = Math.floor((v1 ? 144 : 72) * br / sr) + pad;
      if (flen < 4) { i++; continue; }
      dur += (v1 ? 1152 : 576) / sr; i += flen;
    } else i++;
  }
  return dur;
}

async function main() {
  const pace = Math.min(2.0, Math.max(0.5, Number(process.argv[2]) || 1.0));
  const speaker = (process.argv[3] || 'ishita_hi_ads').replace(/[^\w]+/g, '');
  const scriptPath = path.join(__dirname, 'voice-script.txt');
  const text = fs.readFileSync(scriptPath, 'utf8').replace(/\s+/g, ' ').trim();
  if (!text) { console.error('voice-script.txt is empty'); process.exit(1); }
  console.log('Script (' + text.length + ' chars), voice=' + speaker + ', pace=' + pace + '\n' + text + '\n');

  const res = await fetch(WORKER_URL + '/tts', {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'user-agent': UA },
    body: JSON.stringify({ pairId: TG_PAIRID, text, speaker, pace, lang: 'hi-IN' }),
  });
  const j = await res.json().catch(() => ({}));
  if (!j.ok || !j.b64) { console.error('TTS failed: ' + (j.error || ('HTTP ' + res.status)) + (j.error === 'SARVAM_KEY not set in Cloudflare' ? '  <- add the SARVAM_KEY secret in Cloudflare + redeploy the worker' : '')); process.exit(1); }

  const buf = Buffer.from(j.b64, 'base64');
  const out = path.join(__dirname, 'public', 'voice.mp3');
  fs.writeFileSync(out, buf);
  const sec = mp3Seconds(buf);
  console.log('Saved ' + out + '  (' + Math.round(buf.length / 1024) + ' KB)');
  if (sec > 0) {
    console.log('Clip length ~ ' + sec.toFixed(1) + 's  (reel target ~' + TARGET_SEC + 's)');
    if (Math.abs(sec - TARGET_SEC) > 0.6) {
      const hint = Math.min(2.0, Math.max(0.5, pace * (sec / TARGET_SEC)));
      console.log('To fit the reel better, re-run:  node gen-voice.js ' + hint.toFixed(2));
    } else {
      console.log('Good - fits the reel. Now render:  npx remotion render src/index.ts TejReel out/reel.mp4');
    }
  } else {
    console.log('(could not measure length - just listen to public/voice.mp3)');
  }
}
main().catch(e => { console.error(e); process.exit(1); });
