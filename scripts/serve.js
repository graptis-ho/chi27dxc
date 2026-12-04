// Minimal static server for local development: node scripts/serve.js [port] [--dev] [--lan]
//
// --lan also lets phones on the same Wi-Fi open the app (to try the QR handshake on two phones). It then listens on
// the network and serves the app's files to any device on the same private network (10.x, 172.16-31.x, 192.168.x),
// so use it on a home or office Wi-Fi you trust, not on conference or hotel Wi-Fi, and stop it (Ctrl+C) when done.
// Dot-files (.git) are never served. --lan can't be combined with --dev: saving room positions stays on this machine.
//
// --dev also accepts PUT /dev/room-positions from tools/mark-rooms.html. That endpoint is deliberately narrow:
// it exists only with --dev, it only answers requests that come from this machine itself (127.0.0.1 / ::1), it only ever writes data/room-positions.json
// (a fixed path, never taken from the request), it refuses bodies over 200 KB, other hosts/origins and
// non-JSON content types, and it rebuilds the file from validated fields instead of saving what it was sent.
const http = require('http');
const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');
const dev = process.argv.includes('--dev');
const port = Number(process.argv.slice(2).find((a) => /^\d+$/.test(a))) || 8765;
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.woff2': 'font/woff2', '.txt': 'text/plain; charset=utf-8', '.webmanifest': 'application/manifest+json' };

const POSITIONS = path.join(root, 'data', 'room-positions.json');
const MAX_BYTES = 200 * 1024;
const LOCAL_HOSTS = new Set([`localhost:${port}`, `127.0.0.1:${port}`]);

// --lan: this computer's private IPv4 addresses, the only extra hosts the static files answer to.
const lan = process.argv.includes('--lan');
const isPrivate = (ip) => /^10\./.test(ip) || /^192\.168\./.test(ip) || /^172\.(1[6-9]|2\d|3[01])\./.test(ip);
const LAN_IPS = lan
  ? Object.values(require('os').networkInterfaces()).flat().filter((a) => a && a.family === 'IPv4' && !a.internal && isPrivate(a.address)).map((a) => a.address)
  : [];
const VIEW_HOSTS = new Set([...LOCAL_HOSTS, ...LAN_IPS.map((ip) => `${ip}:${port}`)]);
if (lan && dev) { console.error('--lan and --dev cannot be used together: run one or the other.'); process.exit(1); }

// Where a request really comes from (the Host header is chosen by the client, this is not).
const peer = (req) => String(req.socket.remoteAddress || '').replace(/^::ffff:/, '');
const fromThisMachine = (req) => peer(req) === '127.0.0.1' || peer(req) === '::1';
const fromLan = (req) => fromThisMachine(req) || isPrivate(peer(req));

// ---------- room-positions.json validation ----------

const isObj = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const text = (v, max) => typeof v === 'string' && v.length <= max && !/[\u0000-\u001f\u007f]/.test(v);
const pct = (v) => typeof v === 'number' && Number.isFinite(v) && v >= 0 && v <= 100;
const onlyKeys = (o, keys) => Object.keys(o).every((k) => keys.includes(k));

function cleanRooms(rooms) {
  if (!isObj(rooms) || Object.keys(rooms).length > 300) throw new Error('rooms must be an object with at most 300 rooms');
  const out = {};
  for (const [k, r] of Object.entries(rooms)) {
    if (!text(k, 80) || !k.trim()) throw new Error(`bad room name: ${String(k).slice(0, 40)}`);
    if (!isObj(r) || !onlyKeys(r, ['x', 'y', 'label', 'conf', 'shared', 'note']) || !pct(r.x) || !pct(r.y)) throw new Error(`bad position for ${k}`);
    const c = { x: Math.round(r.x * 10) / 10, y: Math.round(r.y * 10) / 10 };
    if (r.label !== undefined) { if (!text(r.label, 80)) throw new Error(`bad label for ${k}`); c.label = r.label; }
    if (r.conf !== undefined) { if (typeof r.conf !== 'number' || !(r.conf >= 0 && r.conf <= 100)) throw new Error(`bad conf for ${k}`); c.conf = r.conf; }
    if (r.shared !== undefined) { if (typeof r.shared !== 'boolean') throw new Error(`bad shared for ${k}`); c.shared = r.shared; }
    if (r.note !== undefined) { if (!text(r.note, 200)) throw new Error(`bad note for ${k}`); c.note = r.note; }
    out[k] = c;
  }
  return out;
}

function cleanStore(d) {
  if (!isObj(d) || d.version !== 1 || !isObj(d.maps) || !onlyKeys(d, ['version', 'maps'])) throw new Error('expected { version: 1, maps: {...} }');
  if (Object.keys(d.maps).length > 50) throw new Error('too many maps');
  const maps = {};
  for (const [id, m] of Object.entries(d.maps)) {
    if (!/^[A-Za-z0-9-]{1,80}$/.test(id)) throw new Error(`bad map id: ${String(id).slice(0, 40)}`);
    if (!isObj(m) || !onlyKeys(m, ['floor', 'size', 'sha1', 'ocr', 'manual'])) throw new Error(`bad map entry ${id}`);
    if (!text(m.floor, 100)) throw new Error(`bad floor name for ${id}`);
    if (!Array.isArray(m.size) || m.size.length !== 2 || !m.size.every((n) => Number.isInteger(n) && n > 0 && n < 20000)) throw new Error(`bad size for ${id}`);
    if (m.sha1 !== undefined && !(typeof m.sha1 === 'string' && /^[0-9a-f]{40}$/.test(m.sha1))) throw new Error(`bad sha1 for ${id}`);
    maps[id] = { floor: m.floor, size: m.size, ...(m.sha1 ? { sha1: m.sha1 } : {}), ocr: cleanRooms(m.ocr || {}), manual: cleanRooms(m.manual || {}) };
  }
  return { version: 1, maps };
}

function sortKeys(v) {
  if (Array.isArray(v)) return v.map(sortKeys);
  if (isObj(v)) return Object.fromEntries(Object.keys(v).sort().map((k) => [k, sortKeys(v[k])]));
  return v;
}

function savePositions(req, res) {
  const send = (code, msg) => { res.writeHead(code, { 'Content-Type': 'text/plain; charset=utf-8' }); res.end(msg); };
  if (req.method !== 'PUT') return send(405, 'Use PUT');
  if (!fromThisMachine(req)) return send(403, 'Only from this computer');
  // Only pages served by this server, on this machine (also blocks DNS rebinding and cross-site requests).
  if (!LOCAL_HOSTS.has(req.headers.host || '')) return send(403, 'Wrong host');
  const origin = req.headers.origin;
  if (origin && !LOCAL_HOSTS.has(origin.replace(/^http:\/\//, ''))) return send(403, 'Wrong origin');
  if (!/^application\/json\b/i.test(req.headers['content-type'] || '')) return send(415, 'Send application/json');
  if (Number(req.headers['content-length']) > MAX_BYTES) return send(413, 'Too large (max 200 KB)');

  const chunks = [];
  let size = 0, done = false;
  req.on('data', (c) => {
    if (done) return;
    size += c.length;
    if (size > MAX_BYTES) { done = true; send(413, 'Too large (max 200 KB)'); req.destroy(); return; }
    chunks.push(c);
  });
  req.on('end', () => {
    if (done) return;
    done = true;
    let clean;
    try { clean = cleanStore(JSON.parse(Buffer.concat(chunks).toString('utf8'))); } catch (e) { return send(400, `Not saved: ${e.message}`); }
    const tmp = `${POSITIONS}.tmp`;
    try {
      fs.writeFileSync(tmp, JSON.stringify(sortKeys(clean), null, 1) + '\n');
      fs.renameSync(tmp, POSITIONS);
    } catch (e) { return send(500, 'Could not write the file'); }
    send(200, 'Saved data/room-positions.json');
  });
}

// ---------- Static files ----------

http.createServer((req, res) => {
  // Only for pages opened on this machine by this address: another website can't read files through a renamed host
  // (DNS rebinding). Files and folders starting with a dot (.git, .claude) are never served.
  if (!VIEW_HOSTS.has(req.headers.host || '')) { res.writeHead(403); return res.end('Wrong host'); }
  if (!(lan ? fromLan(req) : fromThisMachine(req))) { res.writeHead(403); return res.end('Not from this network'); }
  let rel;
  try { rel = decodeURIComponent(req.url.split('?')[0]); } catch (e) { res.writeHead(400); return res.end('Bad request'); }
  if (rel.includes('\0')) { res.writeHead(400); return res.end('Bad request'); } // a null byte would crash fs
  if (rel === '/dev/room-positions') {
    if (!dev) { res.writeHead(404); return res.end('Not found (start the server with --dev)'); }
    return savePositions(req, res);
  }
  // Split on both slashes: on Windows a backslash is a folder separator too (/%5C.git%5Cconfig).
  if (rel.split(/[\\/]/).some((part) => part.startsWith('.'))) { res.writeHead(404); return res.end('Not found'); }
  const file = path.resolve(root, '.' + (rel.endsWith('/') ? rel + 'index.html' : rel));
  if (file !== root && !file.startsWith(root + path.sep)) { res.writeHead(403); return res.end(); }
  try {
    fs.readFile(file, (err, body) => {
      if (err) { res.writeHead(404); return res.end('Not found'); }
      res.writeHead(200, { 'Content-Type': types[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-cache' });
      res.end(body);
    });
  } catch (e) { res.writeHead(400); res.end('Bad request'); } // any other path fs refuses outright
}).listen(port, lan ? '0.0.0.0' : '127.0.0.1', () => {
  console.log(`CHImo on http://localhost:${port}${dev ? ' (dev: tools/mark-rooms.html can save)' : ''}`);
  if (lan) {
    if (!LAN_IPS.length) console.log('No private network address found: are you on Wi-Fi?');
    for (const ip of LAN_IPS) console.log(`On phones in the same Wi-Fi: http://${ip}:${port}`);
    console.log('Open it on this computer with that address too, so your QR code points there. Ctrl+C to stop.');
  }
});
