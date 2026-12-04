// Developer tool: see mark-rooms.html. Kept out of the page so the page can forbid inline scripts.
(() => {
  'use strict';
  const $ = (s) => document.querySelector(s);
  const roomKey = (name) => String(name || '').trim().replace(/^[A-Z]\d\s*-\s*/, ''); // same rule as app.js and the OCR script
  const mapId = (url) => url.replace(/\/+$/, '').split('/').pop().replace(/\.[^.]+$/, '');
  let prog, store, floor = -1, room = null, dirty = 0, drag = false;

  const entry = () => {
    const f = prog.floors[floor], id = mapId(f.map || ''), img = $('#img');
    if (!id) return { ocr: {}, manual: {} }; // a floor without a map: nothing to mark, and nothing saved under ""
    if (!store.maps[id]) store.maps[id] = { floor: f.name, size: [img.naturalWidth || 1000, img.naturalHeight || 583], ocr: {}, manual: {} };
    const e = store.maps[id];
    e.ocr = e.ocr || {}; e.manual = e.manual || {};
    return e;
  };
  const roomsOn = (i) => [...new Set(prog.sessions.filter((s) => s.floor === i && s.room).map((s) => roomKey(s.room)))].sort((a, b) => a.localeCompare(b, 'en', { numeric: true }));
  const status = (msg) => { $('#status').textContent = msg; };
  const html = (t) => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
  // Same key order as scripts/serve.js and the OCR script write, so a downloaded file makes a clean diff.
  const sortKeys = (v) => Array.isArray(v) ? v.map(sortKeys)
    : v && typeof v === 'object' ? Object.fromEntries(Object.keys(v).sort().map((k) => [k, sortKeys(v[k])])) : v;

  function renderRooms() {
    const e = entry();
    $('#rooms').innerHTML = roomsOn(floor).map((k) => {
      const m = e.manual[k], o = e.ocr[k];
      const st = m ? '✓' : o ? '~' : '✗', why = m ? 'manual' : o ? `OCR, confidence ${o.conf}` : 'missing';
      return `<li><button type="button" data-room="${html(k)}" aria-pressed="${k === room}"><span class="st" aria-hidden="true">${st}</span><span>${html(k)}<span class="sr-only"> (${why})</span>${o && !m ? ` <span class="small">${html(o.conf)}</span>` : ''}</span></button></li>`;
    }).join('');
  }

  function renderPins() {
    const e = entry(), box = $('#map');
    box.querySelectorAll('.pin').forEach((p) => p.remove());
    for (const k of roomsOn(floor)) {
      const p = e.manual[k] || e.ocr[k];
      if (!p) continue;
      const el = document.createElement('div');
      el.className = `pin ${e.manual[k] ? 'manual' : 'ocr'}${k === room ? ' sel' : ''}`;
      el.style.left = `${p.x}%`; el.style.top = `${p.y}%`;
      el.innerHTML = `<span>${k.replace(/^Room /, '').replace(/</g, '&lt;')}</span>`;
      el.setAttribute('aria-hidden', 'true');
      box.appendChild(el);
    }
  }

  function setFloor(i) {
    floor = i; room = null;
    const f = prog.floors[i], img = $('#img');
    img.onload = () => { entry(); renderRooms(); renderPins(); };
    img.src = `../data/maps/${mapId(f.map || '')}.webp`;
    img.alt = `Floor map of ${f.name}`;
    renderRooms(); renderPins();
  }

  function place(x, y) {
    if (!room) { status('Pick a room first.'); return; }
    const e = entry();
    const prev = e.manual[room] || {};
    e.manual[room] = Object.assign({}, prev, { x: Math.round(Math.min(100, Math.max(0, x)) * 10) / 10, y: Math.round(Math.min(100, Math.max(0, y)) * 10) / 10 });
    dirty++; renderRooms(); renderPins();
    status(`${room}: ${e.manual[room].x}%, ${e.manual[room].y}% (unsaved)`);
  }
  const at = (ev) => { const r = $('#img').getBoundingClientRect(); return [100 * (ev.clientX - r.left) / r.width, 100 * (ev.clientY - r.top) / r.height]; };

  $('#map').addEventListener('pointerdown', (ev) => { if (!room) return status('Pick a room first.'); drag = true; $('#map').setPointerCapture(ev.pointerId); place(...at(ev)); });
  $('#map').addEventListener('pointermove', (ev) => { if (drag) place(...at(ev)); });
  $('#map').addEventListener('pointerup', () => { drag = false; });
  $('#map').addEventListener('keydown', (ev) => {
    const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[ev.key];
    if (!d || !room) return;
    ev.preventDefault();
    const e = entry(), p = e.manual[room] || e.ocr[room] || { x: 50, y: 50 }, step = ev.shiftKey ? 1 : 0.1;
    place(p.x + d[0] * step, p.y + d[1] * step);
  });
  $('#rooms').addEventListener('click', (ev) => {
    const b = ev.target.closest('button[data-room]');
    if (!b) return;
    room = b.dataset.room; renderRooms(); renderPins();
    $(`#rooms button[data-room="${CSS.escape(room)}"]`).focus();
    const e = entry(), p = e.manual[room] || e.ocr[room];
    status(p ? `${room} is at ${p.x}%, ${p.y}% (${e.manual[room] ? 'manual' : 'OCR'})` : `${room} has no position yet. Click its label on the map.`);
  });
  $('#floor').addEventListener('change', (ev) => setFloor(Number(ev.target.value)));
  $('#use-ocr').addEventListener('click', () => {
    if (!room) return status('Pick a room first.');
    delete entry().manual[room]; dirty++; renderRooms(); renderPins();
    status(`${room}: back to the OCR position (unsaved)`);
  });
  $('#save').addEventListener('click', async () => {
    try {
      // Relative, so it reaches the dev server's /dev/room-positions from /tools/ (and just fails anywhere else).
      const res = await fetch('../dev/room-positions', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(store) });
      if (res.ok) { dirty = 0; status(await res.text()); return; }
      // 400 is the server's own message about what's wrong with the data; anything else means "not the dev server".
      status(res.status === 400 ? await res.text() : `Saving only works with node scripts/serve.js --dev (got ${res.status}). Use “Download JSON” instead.`);
    } catch (e) { status('Could not reach the dev server. Use “Download JSON” instead.'); }
  });
  $('#download').addEventListener('click', () => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([JSON.stringify(sortKeys(store), null, 1) + '\n'], { type: 'application/json' }));
    a.download = 'room-positions.json'; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    status('Downloaded. Replace data/room-positions.json with it.');
  });
  window.addEventListener('beforeunload', (ev) => { if (dirty) ev.preventDefault(); });

  Promise.all([
    fetch('../data/programme.json').then((r) => r.json()),
    fetch('../data/room-positions.json').then((r) => (r.ok ? r.json() : { version: 1, maps: {} })).catch(() => ({ version: 1, maps: {} })),
  ]).then(([p, s]) => {
    prog = p; store = s && s.maps ? s : { version: 1, maps: {} };
    const used = new Set(prog.sessions.map((x) => x.floor));
    $('#floor').innerHTML = prog.floors.map((f, i) => `<option value="${i}">${html(f.name)}${used.has(i) ? '' : ' (no sessions)'}</option>`).join('');
    if (!prog.floors.length) return status('The programme has no floors to mark.');
    const first = Math.max(0, prog.floors.findIndex((_, i) => used.has(i)));
    $('#floor').value = String(first);
    setFloor(first);
  }).catch((e) => status(`Could not load the programme (${e.message}). Open this page through node scripts/serve.js, not as a file.`));
})();
