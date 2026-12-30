// TEJ TOOL - daily social post image generator (Phase 1).
// Builds a branded 1080x1350 Instagram image from brand.json + a post spec, renders it to PNG via
// headless Chrome (cloud env has Chromium; this Windows box has Chrome). No network, no paid tools.
//   node make_post.js <pillarId>   -> writes out/<pillarId>.png and prints the matching caption/hashtags.
// Specs live in posts.json (same folder). The daily cloud agent picks today's pillar (weekly rotation),
// may lightly re-word the caption in Hindi, renders the image, then sends image+caption to Telegram for URMIL's OK.
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const DIR = __dirname;
const brand = JSON.parse(fs.readFileSync(path.join(DIR, '..', 'brand.json'), 'utf8'));
const posts = JSON.parse(fs.readFileSync(path.join(DIR, 'posts.json'), 'utf8'));
// Embed Devanagari font so Hindi renders the same on any machine (Windows AND cloud Chromium).
const FONT_B64 = fs.readFileSync(path.join(DIR, '..', 'assets', 'NotoSansDevanagari.ttf')).toString('base64');

function esc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
// headline may contain {orange ...} to colour a phrase
function hl(s) { return esc(s).replace(/\{orange ([^}]+)\}/g, '<span class="o">$1</span>'); }

function buildHtml(p) {
  const C = brand.colors;
  const portals = (brand.portals || []).concat((brand.portals_soon || []).map(x => x + ' \u2022 soon'));
  const chips = (p.chips || []).map(c => `<div class="chip"><span class="tick">\u2713</span>${esc(c)}</div>`).join('');
  const badges = portals.map((x, i) => `<span class="badge${/soon/.test(x) ? ' soon' : ''}">${esc(x.replace(' \u2022 soon', ''))}${/soon/.test(x) ? '<i>soon</i>' : ''}</span>`).join('');
  return `<!doctype html><html><head><meta charset="utf-8"><style>
  @page{margin:0}
  @font-face{font-family:'NotoDev';src:url(data:font/ttf;base64,${FONT_B64}) format('truetype');font-weight:100 900}
  *{margin:0;padding:0;box-sizing:border-box}
  html,body{width:1080px;height:1350px}
  .wrap{width:1080px;height:1350px;position:relative;overflow:hidden;background:${C.navy};
    font-family:'NotoDev','Nirmala UI','Noto Sans Devanagari','Segoe UI',Arial,sans-serif;color:${C.text}}
  .glow{position:absolute;inset:0;background:radial-gradient(900px 700px at 78% 12%, #1c2a4d 0%, rgba(15,20,36,0) 60%)}
  .streak{position:absolute;right:-180px;top:-120px;width:620px;height:620px;transform:rotate(18deg);
    background:linear-gradient(90deg, rgba(255,106,0,0) 0%, rgba(255,106,0,.10) 50%, rgba(255,106,0,0) 100%)}
  .pad{position:absolute;inset:0;padding:74px 74px 0}
  /* header */
  .hdr{display:flex;align-items:center;justify-content:space-between}
  .brandL{display:flex;align-items:center;gap:16px}
  .bolt{width:46px;height:58px}
  .bname{font-size:40px;font-weight:800;letter-spacing:2px}
  .bname b{color:${C.orange}}
  .site{border:2px solid ${C.orange};color:${C.orange};border-radius:999px;padding:12px 24px;font-size:28px;font-weight:700}
  /* eyebrow + headline */
  .eyebrow{margin-top:120px;color:${C.orange};font-weight:800;letter-spacing:6px;font-size:30px;text-transform:uppercase}
  .head{margin-top:22px;font-size:86px;line-height:1.08;font-weight:800;max-width:900px}
  .head .o{color:${C.orange}}
  .sub{margin-top:30px;font-size:40px;line-height:1.35;color:${C.grey};max-width:880px}
  /* feature chips */
  .chips{margin-top:52px;display:flex;flex-direction:column;gap:20px}
  .chip{display:flex;align-items:center;gap:18px;font-size:38px;font-weight:600}
  .tick{display:inline-flex;align-items:center;justify-content:center;width:46px;height:46px;border-radius:12px;
    background:${C.orange};color:#1a1200;font-weight:900;font-size:30px}
  /* portals */
  .portals{position:absolute;left:74px;right:74px;bottom:220px;display:flex;flex-wrap:wrap;gap:14px}
  .badge{background:${C.panel};border:1px solid ${C.line};color:#cdd8ef;border-radius:999px;
    padding:12px 22px;font-size:28px;font-weight:600}
  .badge.soon{opacity:.75}
  .badge i{color:${C.orange};font-style:normal;font-weight:700;margin-left:8px;font-size:22px}
  /* cta bar */
  .cta{position:absolute;left:0;right:0;bottom:0;height:150px;
    background:linear-gradient(90deg, #ff7a1a, #ff5a00);display:flex;align-items:center;justify-content:center;
    gap:20px;color:#fff;font-size:46px;font-weight:800}
  .cta .u{background:rgba(255,255,255,.18);padding:8px 22px;border-radius:999px}
  </style></head><body>
  <div class="wrap">
    <div class="glow"></div><div class="streak"></div>
    <div class="pad">
      <div class="hdr">
        <div class="brandL">
          <svg class="bolt" viewBox="0 0 46 58"><path d="M28 2 L6 34 H20 L16 56 L40 20 H26 Z" fill="${C.orange}" stroke="#ffb070" stroke-width="2" stroke-linejoin="round"/></svg>
          <div class="bname">TEJ <b>TOOL</b></div>
        </div>
        <div class="site">tejtool.in</div>
      </div>
      <div class="eyebrow">${esc(p.eyebrow || '')}</div>
      <div class="head">${hl(p.headline || '')}</div>
      <div class="sub">${esc(p.sub || '')}</div>
      <div class="chips">${chips}</div>
      <div class="portals">${badges}</div>
    </div>
    <div class="cta">Free try karo <span class="u">tejtool.in</span></div>
  </div></body></html>`;
}

function findChrome() {
  const cands = [
    'C:/Program Files/Google/Chrome/Application/chrome.exe',
    'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
    '/opt/pw-browsers/chromium', '/usr/bin/chromium', '/usr/bin/chromium-browser', '/usr/bin/google-chrome',
    'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'
  ];
  for (const c of cands) { try { if (fs.existsSync(c)) return c; } catch (e) {} }
  throw new Error('No Chrome/Chromium found');
}

function render(html, outPng) {
  const tmp = path.join(DIR, 'out', '_tmp.html');
  fs.mkdirSync(path.join(DIR, 'out'), { recursive: true });
  fs.writeFileSync(tmp, html);
  const chrome = findChrome();
  execFileSync(chrome, ['--headless', '--disable-gpu', '--no-sandbox', '--hide-scrollbars',
    '--force-device-scale-factor=1', '--window-size=1080,1350',
    '--screenshot=' + outPng, tmp], { stdio: 'ignore' });
  try { fs.unlinkSync(tmp); } catch (e) {}
}

// Two ways to run:
//   node make_post.js <pillarId>                     -> render a built-in pillar from posts.json
//   node make_post.js --spec <spec.json> [out.png]   -> render a FRESH custom idea (the daily cloud agent writes
//        a spec.json = { id?, eyebrow, headline, sub, chips[], caption, hashtags } for each of the 2-3 options).
let id, p, outPng;
if (process.argv[2] === '--spec') {
  const specPath = process.argv[3];
  if (!specPath) { console.error('--spec needs a json file path'); process.exit(1); }
  p = JSON.parse(fs.readFileSync(specPath, 'utf8'));
  id = p.id || path.basename(specPath).replace(/\.json$/i, '') || 'post';
  outPng = process.argv[4] || path.join(DIR, 'out', id + '.png');
} else {
  id = process.argv[2] || Object.keys(posts)[0];
  p = posts[id];
  if (!p) { console.error('Unknown pillar "' + id + '". Available: ' + Object.keys(posts).join(', ')); process.exit(1); }
  outPng = path.join(DIR, 'out', id + '.png');
}
fs.mkdirSync(path.dirname(outPng), { recursive: true });
render(buildHtml(p), outPng);
console.log('IMAGE : ' + outPng);
console.log('\n--- CAPTION (Hindi) ---\n' + (p.caption || '') + '\n\n' + (p.hashtags || ''));
