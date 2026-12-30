// TEJ TOOL - build today's reel and send it to Telegram for approval (one command).
// Flow: Sarvam voice (gen-voice.js) -> Remotion render -> small cover still (thumbnail) -> worker /notify-video.
// The /notify-video call sends width/height/duration + a JPEG thumbnail, so Telegram shows the correct vertical
// shape with a real preview (no black 16:9 box, no black "no-thumbnail" placeholder).
//
//   TG_PAIRID=<id> node make-reel.js ["Hindi caption for the reel"]
//
// voice-script.txt must already hold today's Hindi voiceover (~16s). On a fresh clone (no node_modules) it runs
// `npm install` first. Needs network to: the worker domain, the npm registry, and Remotion's browser CDN.
const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

const DIR = __dirname;
const WORKER_URL = process.env.WORKER_URL || 'https://tejtool-alerts.kotadiyaurmil7865.workers.dev';
const TG_PAIRID = process.env.TG_PAIRID || '';
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36';
const run = (cmd) => execSync(cmd, { cwd: DIR, stdio: 'inherit' });

async function main() {
  if (!TG_PAIRID) { console.error('Set TG_PAIRID=<pairId> (not stored in this public repo).'); process.exit(1); }

  // 0) deps on a fresh clone (node_modules is gitignored)
  if (!fs.existsSync(path.join(DIR, 'node_modules', 'remotion'))) { console.log('Installing deps...'); run('npm install --no-audit --no-fund'); }

  // 1) Sarvam voice -> public/voice.mp3
  console.log('Voice...'); run('node gen-voice.js');

  // 2) render the reel
  console.log('Rendering reel...'); run('npx remotion render src/index.ts TejReel out/reel.mp4 --log=error');

  // 3) small cover still for the Telegram thumbnail (frame 500 = the logo/CTA). ~194x346 jpeg, well under 200KB.
  console.log('Cover...'); run('npx remotion still src/index.ts TejReel out/cover.jpeg --frame=500 --scale=0.18 --image-format=jpeg --jpeg-quality=80 --log=error');

  // 4) send video + thumbnail to Telegram for approval
  const video = fs.readFileSync(path.join(DIR, 'out', 'reel.mp4')).toString('base64');
  let thumbB64 = ''; try { thumbB64 = fs.readFileSync(path.join(DIR, 'out', 'cover.jpeg')).toString('base64'); } catch {}
  const caption = (process.argv[2] || 'TEJ TOOL reel (Hindi). Avaj + reel barabar lage chhe? haa/na').slice(0, 1024);
  console.log('Sending to Telegram...');
  const r = await fetch(WORKER_URL + '/notify-video', {
    method: 'POST', headers: { 'content-type': 'application/json', 'user-agent': UA },
    body: JSON.stringify({ pairId: TG_PAIRID, b64: video, filename: 'tejtool_reel.mp4', caption, thumbB64, width: 1080, height: 1920, duration: 18 }),
  });
  const j = await r.json().catch(() => ({}));
  console.log('Telegram: ' + JSON.stringify(j));
  if (!j.ok) process.exit(1);
}
main().catch(e => { console.error(e); process.exit(1); });
