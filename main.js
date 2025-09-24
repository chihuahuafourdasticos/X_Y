// Utils
const $ = (s) => document.querySelector(s);
const els = {
  w1: $('#w1'), h1: $('#h1'), x1: $('#x1'), y1: $('#y1'),
  w2: $('#w2'), h2: $('#h2'), mode: $('#mode'),
  coord: $('#coord'), adb: $('#adb'), copy: $('#copy'),
  metaSrc: $('#meta-src'), metaDst: $('#meta-dst'),
  cs: $('#canvas-src'), cd: $('#canvas-dst')
};

function clamp(n, min, max) { return Math.max(min, Math.min(max, n)); }

function mapPoint(x1, y1, w1, h1, w2, h2, mode = 'proportional') {
  if (mode === 'proportional') {
    const u = x1 / w1, v = y1 / h1;
    return [Math.round(u * w2), Math.round(v * h2)];
  } else if (mode === 'uniform_center') {
    const scale = Math.min(w2 / w1, h2 / h1);
    const offX = (w2 - w1 * scale) / 2;
    const offY = (h2 - h1 * scale) / 2;
    return [Math.round(x1 * scale + offX), Math.round(y1 * scale + offY)];
  }
  throw new Error("Modo inválido. Use 'proportional' ou 'uniform_center'.");
}

function readInputs() {
  const w1 = parseInt(els.w1.value, 10);
  const h1 = parseInt(els.h1.value, 10);
  let x1 = parseInt(els.x1.value, 10);
  let y1 = parseInt(els.y1.value, 10);
  const w2 = parseInt(els.w2.value, 10);
  const h2 = parseInt(els.h2.value, 10);
  const mode = els.mode.value;

  if ([w1,h1,w2,h2].some(n => !Number.isFinite(n) || n <= 0)) return null;
  x1 = clamp(Number.isFinite(x1) ? x1 : 0, 0, w1);
  y1 = clamp(Number.isFinite(y1) ? y1 : 0, 0, h1);

  return { w1, h1, x1, y1, w2, h2, mode };
}

function update() {
  const data = readInputs();
  if (!data) {
    els.coord.textContent = '(—, —)';
    els.adb.textContent = 'adb shell input tap — —';
    draw();
    return;
  }
  const { x1,y1,w1,h1,w2,h2,mode } = data;
  const [x2, y2] = mapPoint(x1, y1, w1, h1, w2, h2, mode);
  els.coord.textContent = `(${x2}, ${y2})`;
  els.adb.textContent = `adb shell input tap ${x2} ${y2}`;
  els.metaSrc.textContent = `${w1} × ${h1}`;
  els.metaDst.textContent = `${w2} × ${h2}`;
  draw({x1,y1,w1,h1,w2,h2,mode, x2, y2});
}

function draw(data) {
  const cs = els.cs, cd = els.cd;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);

  // Size canvases responsively while keeping aspect via CSS; ensure backing store matches CSS size
  [cs, cd].forEach(c => {
    const rect = c.getBoundingClientRect();
    c.width = Math.round(rect.width * dpr);
    c.height = Math.round(rect.height * dpr);
    const ctx = c.getContext('2d');
    ctx.setTransform(1,0,0,1,0,0);
    ctx.scale(dpr, dpr);
    ctx.clearRect(0,0,rect.width, rect.height);
    // base bg
    ctx.fillStyle = '#fff';
    ctx.fillRect(0,0,rect.width, rect.height);
    // inner safe area frame
    ctx.strokeStyle = '#e9e9e9';
    ctx.lineWidth = 1;
    ctx.strokeRect(0.5,0.5,rect.width-1,rect.height-1);
  });

  if (!data) return;

  // Draw source: represent full w1 x h1 inside canvas
  {
    const rect = cs.getBoundingClientRect();
    const ctx = cs.getContext('2d');
    // content area with margin
    const m = 10;
    const aw = rect.width - m*2;
    const ah = rect.height - m*2;
    const scale = Math.min(aw / data.w1, ah / data.h1);
    const vw = data.w1 * scale;
    const vh = data.h1 * scale;
    const ox = (rect.width - vw) / 2;
    const oy = (rect.height - vh) / 2;

    ctx.fillStyle = '#fafafa';
    ctx.fillRect(ox, oy, vw, vh);
    ctx.strokeStyle = '#ddd';
    ctx.strokeRect(ox, oy, vw, vh);

    // grid
    ctx.strokeStyle = '#efefef';
    for (let i=1;i<4;i++){
      const gx = ox + (vw/4)*i, gy = oy + (vh/4)*i;
      ctx.beginPath(); ctx.moveTo(gx, oy); ctx.lineTo(gx, oy+vh); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(ox, gy); ctx.lineTo(ox+vw, gy); ctx.stroke();
    }

    // point
    const px = ox + data.x1 * scale;
    const py = oy + data.y1 * scale;
    ctx.fillStyle = '#111';
    ctx.beginPath(); ctx.arc(px, py, 4, 0, Math.PI*2); ctx.fill();
  }

  // Draw destination
  {
    const rect = cd.getBoundingClientRect();
    const ctx = cd.getContext('2d');
    const m = 10;
    const aw = rect.width - m*2;
    const ah = rect.height - m*2;
    const scale = Math.min(aw / data.w2, ah / data.h2);
    const vw = data.w2 * scale;
    const vh = data.h2 * scale;
    const ox = (rect.width - vw) / 2;
    const oy = (rect.height - vh) / 2;

    ctx.fillStyle = '#fafafa';
    ctx.fillRect(ox, oy, vw, vh);
    ctx.strokeStyle = '#ddd';
    ctx.strokeRect(ox, oy, vw, vh);

    // grid
    ctx.strokeStyle = '#efefef';
    for (let i=1;i<4;i++){
      const gx = ox + (vw/4)*i, gy = oy + (vh/4)*i;
      ctx.beginPath(); ctx.moveTo(gx, oy); ctx.lineTo(gx, oy+vh); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(ox, gy); ctx.lineTo(ox+vw, gy); ctx.stroke();
    }

    // mapped point
    const px = ox + data.x2 * scale;
    const py = oy + data.y2 * scale;
    ctx.fillStyle = '#0a84ff';
    ctx.beginPath(); ctx.arc(px, py, 4, 0, Math.PI*2); ctx.fill();
  }
}

// Input bindings
['input','change'].forEach(evt => {
  document.addEventListener(evt, (e) => {
    if (e.target.matches('input, select')) update();
  });
});

window.addEventListener('resize', () => draw(readInputs() && {
  ...readInputs(),
  ...(() => {
    const d = readInputs(); if (!d) return {};
    const [x2,y2] = mapPoint(d.x1,d.y1,d.w1,d.h1,d.w2,d.h2,d.mode);
    return { x2,y2 };
  })()
}));

// Clicking on source canvas picks x1,y1
els.cs.addEventListener('pointerdown', (e) => {
  const d = readInputs(); if (!d) return;
  const rect = els.cs.getBoundingClientRect();
  // Determine the inner fitted area in canvas that represents w1 x h1
  const m = 10;
  const aw = rect.width - m*2;
  const ah = rect.height - m*2;
  const scale = Math.min(aw / d.w1, ah / d.h1);
  const vw = d.w1 * scale;
  const vh = d.h1 * scale;
  const ox = (rect.width - vw) / 2;
  const oy = (rect.height - vh) / 2;

  const cx = e.clientX - rect.left;
  const cy = e.clientY - rect.top;

  // Convert canvas coords to source coords, clamped
  const sx = clamp(Math.round((cx - ox) / scale), 0, d.w1);
  const sy = clamp(Math.round((cy - oy) / scale), 0, d.h1);

  els.x1.value = String(sx);
  els.y1.value = String(sy);
  update();
});

// Copy ADB
els.copy.addEventListener('click', async () => {
  const text = els.adb.textContent.trim();
  try {
    await navigator.clipboard.writeText(text);
    els.copy.textContent = 'Copiado';
    setTimeout(() => (els.copy.textContent = 'Copiar'), 1200);
  } catch {
    els.copy.textContent = 'Falhou';
    setTimeout(() => (els.copy.textContent = 'Copiar'), 1200);
  }
});

// Init
update();

