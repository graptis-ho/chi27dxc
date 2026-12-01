// Renders assets/icon.svg to the PNG app icons with headless Chrome: node scripts/build_icons.js
//   assets/icon-512.png  (submission form, manifest)
//   assets/icon-192.png  (manifest)
//   assets/apple-touch-icon.png  (180px, iOS "Add to Home Screen")
//   assets/icon-512-maskable.png  (Android: the drawing at 80% on a full tile, so a round or squircle mask never cuts CHImo)
// Set CHROME=/path/to/chrome if Chrome is not in the usual place.
const { execFileSync } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');

const root = path.resolve(__dirname, '..');
const svg = path.join(root, 'assets', 'icon.svg');
const chrome = process.env.CHROME || {
  darwin: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  win32: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
}[process.platform] || 'google-chrome';

const TILE = '#dcebf8'; // the icon's own background colour (assets/icon.svg)
for (const [name, size, scale = 1] of [['icon-512.png', 512], ['icon-192.png', 192], ['apple-touch-icon.png', 180], ['icon-512-maskable.png', 512, 0.8]]) {
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'chimo-icon-'));
  const out = path.join(root, 'assets', name);
  // Headless Chrome lays pages out at least ~500px wide but screenshots the top-left window-size corner,
  // so the icon is drawn at its exact size in that corner of a small page.
  const page = path.join(profile, 'icon.html');
  // The SVG is drawn in an iframe at the exact size; the maskable one gets a margin of tile colour around it.
  const inner = Math.round(size * scale), pad = (size - inner) / 2;
  fs.writeFileSync(page, `<!doctype html><style>html,body{margin:0}div{width:${size}px;height:${size}px;background:${TILE};padding:${pad}px;box-sizing:border-box}`
    + `iframe{display:block;border:0;width:${inner}px;height:${inner}px}</style><div><iframe src="${new URL(`file://${svg}`).href}"></iframe></div>`);
  execFileSync(chrome, ['--headless', '--disable-gpu', '--hide-scrollbars', '--force-device-scale-factor=1', '--allow-file-access-from-files',
    `--user-data-dir=${profile}`, `--window-size=${size},${size}`, `--screenshot=${out}`, `file://${page}`], { stdio: 'ignore' });
  fs.rmSync(profile, { recursive: true, force: true });
  console.log(`${name} (${size}×${size}, ${fs.statSync(out).size} bytes)`);
}
