// TEJ TOOL - daily social agent runner (Stage A: image post).
// Picks today's pillar (weekly rotation), renders the branded image via gen/make_post.js,
// then sends image + Hindi caption to URMIL's Telegram for approval (through the Cloudflare worker).
//
//   node daily.js            -> uses today's pillar
//   node daily.js <pillar>   -> force a specific pillar (speed|feature|tip|pain|safety)
//
// Config (override with env vars if ever needed):
//   WORKER_URL - the telegram worker base URL
//   TG_PAIRID  - the paired chat key for URMIL's approval chat (NOT the bot token; a pairId only lets you
//                message that one chat). Kept here because this is a PRIVATE repo.
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const WORKER_URL = process.env.WORKER_URL || 'https://tejtool-alerts.kotadiyaurmil7865.workers.dev';
// pairId only messages URMIL's Telegram (NOT a secret token), but this repo is public, so it is NOT hardcoded here.
// Pass it in: TG_PAIRID=<pairId> node daily.js   (the daily cloud agent gets it from the trigger prompt.)
const TG_PAIRID = process.env.TG_PAIRID || '';
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36';

// weekly rotation: 0=Sun .. 6=Sat
const ROTATION = ['speed', 'speed', 'feature', 'tip', 'pain', 'safety', 'feature'];

function todayPillar() {
  return ROTATION[new Date().getDay()] || 'speed';
}

async function sendPhoto(b64, caption) {
  const body = JSON.stringify({ pairId: TG_PAIRID, b64, filename: 'post.png', caption });
  const res = await fetch(WORKER_URL + '/notify-photo', {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'user-agent': UA },
    body,
  });
  return res.json().catch(() => ({}));
}

async function main() {
  const pillar = process.argv[2] || todayPillar();
  const gen = path.join(__dirname, 'gen');
  // render image + capture caption from make_post.js stdout
  const out = execFileSync('node', ['make_post.js', pillar], { cwd: gen, encoding: 'utf8' });
  const pngPath = path.join(gen, 'out', pillar + '.png');
  if (!fs.existsSync(pngPath)) throw new Error('image not produced: ' + pngPath);
  // caption text = everything after the "--- CAPTION (Hindi) ---" marker
  const m = out.split(/--- CAPTION \(Hindi\) ---\n/);
  const captionBody = (m[1] || '').trim();
  const caption =
    '\uD83D\uDDBC\uFE0F POST \u2014 ' + pillar + '\n\n' +
    captionBody + '\n\n' +
    '\uD83D\uDC49 Approve karvu? (haa / na)';

  const b64 = fs.readFileSync(pngPath).toString('base64');
  const r = await sendPhoto(b64, caption);
  console.log('pillar :', pillar);
  console.log('image  :', pngPath);
  console.log('sent   :', JSON.stringify(r));
  if (!r.ok) process.exit(1);
}

main().catch((e) => { console.error('ERROR:', e.message); process.exit(1); });
