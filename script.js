/**
 * script.js — ATC Missionaries & Cannibals BFS Visualizer
 *
 * Problem: 3 M-class (missionaries) and 3 C-class (cannibals) aircraft
 * must cross from Zone Alpha to Zone Bravo via a ferry (capacity 2).
 * Constraint: C-class must never outnumber M-class in any zone (if M > 0).
 * Algorithm: Breadth-First Search (BFS) guarantees shortest path.
 *
 * State: [mAlpha, cAlpha, ferryAtAlpha]
 *   mAlpha = missionaries in Alpha zone (0..3)
 *   cAlpha = cannibals in Alpha zone (0..3)
 *   ferryAtAlpha = 1 if ferry is at Alpha, 0 if at Bravo
 */

const TOTAL_M = 3;
const TOTAL_C = 3;
const BOAT_CAP = 2;

// ─── BFS ────────────────────────────────────────────────────────────────────

function isValid(ma, ca) {
  const mb = TOTAL_M - ma;
  const cb = TOTAL_C - ca;
  if (ma < 0 || ca < 0 || ma > TOTAL_M || ca > TOTAL_C) return false;
  if (ma > 0 && ma < ca) return false;   // alpha unsafe
  if (mb > 0 && mb < cb) return false;   // bravo unsafe
  return true;
}

function bfsSolve() {
  const start = [TOTAL_M, TOTAL_C, 1];
  const goal  = [0, 0, 0];
  const key   = s => s.join(',');

  const queue   = [[start, [start]]];
  const visited = new Set([key(start)]);
  let explored  = 1;

  // All possible loads: (dm missionaries, dc cannibals) s.t. 1 <= dm+dc <= BOAT_CAP
  const moves = [];
  for (let total = 1; total <= BOAT_CAP; total++)
    for (let dm = 0; dm <= total; dm++)
      moves.push([dm, total - dm]);

  while (queue.length) {
    const [state, path] = queue.shift();
    const [ma, ca, ferry] = state;

    if (ma === goal[0] && ca === goal[1] && ferry === goal[2]) {
      return { path, explored };
    }

    for (const [dm, dc] of moves) {
      const nma = ferry === 1 ? ma - dm : ma + dm;
      const nca = ferry === 1 ? ca - dc : ca + dc;
      const nf  = 1 - ferry;
      if (isValid(nma, nca)) {
        const ns = [nma, nca, nf];
        const k  = key(ns);
        if (!visited.has(k)) {
          visited.add(k);
          queue.push([ns, [...path, ns]]);
          explored++;
        }
      }
    }
  }
  return null;
}

// ─── STATE ──────────────────────────────────────────────────────────────────

let solution  = null;
let stepIndex = 0;
let autoTimer = null;

// ─── DOM HELPERS ────────────────────────────────────────────────────────────

function log(msg, cls = '') {
  const el = document.getElementById('atc-log');
  const line = document.createElement('div');
  line.className = 'log-line ' + cls;
  line.textContent = msg;
  el.appendChild(line);
  el.scrollTop = el.scrollHeight;
}

function setStatus(text) {
  document.getElementById('status-display').textContent = text;
}

function renderZone(gridId, m, c) {
  const el = document.getElementById(gridId);
  el.innerHTML = '';
  for (let i = 0; i < m; i++) {
    const chip = document.createElement('div');
    chip.className = 'ac-chip ac-m';
    chip.textContent = '✈ M';
    el.appendChild(chip);
  }
  for (let i = 0; i < c; i++) {
    const chip = document.createElement('div');
    chip.className = 'ac-chip ac-c';
    chip.textContent = '✈ C';
    el.appendChild(chip);
  }
}

function renderState(state, prev) {
  const [ma, ca, ferry] = state;
  const mb = TOTAL_M - ma;
  const cb = TOTAL_C - ca;

  renderZone('zone-a-grid', ma, ca);
  renderZone('zone-b-grid', mb, cb);

  document.getElementById('zone-a-count').textContent = `${ma}M · ${ca}C`;
  document.getElementById('zone-b-count').textContent = `${mb}M · ${cb}C`;

  const ferryEl    = document.getElementById('ferry-icon');
  const ferryLabel = document.getElementById('ferry-label');
  if (ferry === 1) {
    ferryEl.style.transform = 'scaleX(1)';
    ferryLabel.textContent  = 'FERRY AT ALPHA';
  } else {
    ferryEl.style.transform = 'scaleX(-1)';
    ferryLabel.textContent  = 'FERRY AT BRAVO';
  }

  if (solution) {
    const pct = Math.round((stepIndex / (solution.length - 1)) * 100);
    document.getElementById('progress-fill').style.width = pct + '%';
    document.getElementById('step-display').textContent =
      stepIndex + ' / ' + (solution.length - 1);
  }

  if (prev) {
    const [pm, pc, pf] = prev;
    const dm  = Math.abs(ma - pm);
    const dc  = Math.abs(ca - pc);
    const dir = pf === 1 ? 'α→β' : 'β→α';
    const msg = `${dir}  ${dm}M + ${dc}C`;
    document.getElementById('move-desc').textContent = msg;
    log(`[ STEP ${stepIndex} ] Ferry ${dir}: ${dm}M + ${dc}C  |  α: ${ma}M ${ca}C  |  β: ${mb}M ${cb}C`, 'ok');
  }

  // Update path node highlights
  const nodes = document.querySelectorAll('.path-node');
  nodes.forEach((n, i) => {
    n.classList.remove('active', 'done');
    if (i < stepIndex) n.classList.add('done');
    if (i === stepIndex) n.classList.add('active');
  });
}

function renderPath() {
  if (!solution) return;
  const container = document.createElement('div');
  container.className = 'path-nodes';
  solution.forEach((s, i) => {
    const [ma, ca, f] = s;
    const node = document.createElement('span');
    node.className = 'path-node' + (i === 0 ? ' active' : '');
    node.textContent = `${ma}M${ca}C${f === 1 ? 'α' : 'β'}`;
    container.appendChild(node);
    if (i < solution.length - 1) {
      const arr = document.createElement('span');
      arr.className = 'path-arrow';
      arr.textContent = '→';
      container.appendChild(arr);
    }
  });
  document.getElementById('path-display').innerHTML = '';
  document.getElementById('path-display').appendChild(container);
}

// ─── ACTIONS ────────────────────────────────────────────────────────────────

function solveBFS() {
  const result = bfsSolve();
  if (!result) {
    log('[ ERROR ] No solution found.', 'err');
    return;
  }
  solution  = result.path;
  stepIndex = 0;

  document.getElementById('bfs-stats').textContent =
    `${solution.length - 1} moves · ${result.explored} nodes`;
  log(`[ BFS ] Solve complete. Optimal path: ${solution.length - 1} moves. Nodes explored: ${result.explored}.`, 'warn');

  renderPath();
  renderState(solution[0], null);
  setStatus('READY');

  document.getElementById('btn-step').disabled = false;
  document.getElementById('btn-auto').disabled = false;
  document.getElementById('btn-solve').disabled = true;
}

function stepForward() {
  if (!solution || stepIndex >= solution.length - 1) return;
  const prev = solution[stepIndex];
  stepIndex++;
  renderState(solution[stepIndex], prev);

  if (stepIndex === solution.length - 1) {
    log('[ ATC ] Mission complete. All aircraft transferred safely.', 'ok');
    setStatus('COMPLETE');
    document.getElementById('btn-step').disabled = true;
    stopAuto();
  }
}

function autoPlay() {
  if (autoTimer) { stopAuto(); return; }
  if (!solution) solveBFS();
  document.getElementById('btn-auto').textContent = '⏸ PAUSE';
  setStatus('AUTO');
  autoTimer = setInterval(() => {
    if (!solution || stepIndex >= solution.length - 1) { stopAuto(); return; }
    stepForward();
  }, 900);
}

function stopAuto() {
  if (autoTimer) { clearInterval(autoTimer); autoTimer = null; }
  document.getElementById('btn-auto').textContent = '⚡ AUTO-PLAY';
}

function resetAll() {
  stopAuto();
  solution  = null;
  stepIndex = 0;

  renderZone('zone-a-grid', 0, 0);
  renderZone('zone-b-grid', 0, 0);
  document.getElementById('zone-a-count').textContent = '3M · 3C';
  document.getElementById('zone-b-count').textContent = '0M · 0C';
  document.getElementById('ferry-icon').style.transform = 'scaleX(1)';
  document.getElementById('ferry-label').textContent = 'FERRY AT ALPHA';
  document.getElementById('progress-fill').style.width = '0%';
  document.getElementById('step-display').textContent = '0 / —';
  document.getElementById('move-desc').textContent = '—';
  document.getElementById('bfs-stats').textContent = '—';
  document.getElementById('path-display').innerHTML = 'Run BFS solve to generate optimal routing sequence.';
  document.getElementById('path-display').className = 'path-display';
  document.getElementById('atc-log').innerHTML =
    '<div class="log-line warn">[ ATC ] System reset. Awaiting BFS clearance command...</div>';
  document.getElementById('btn-step').disabled = true;
  document.getElementById('btn-auto').disabled = true;
  document.getElementById('btn-solve').disabled = false;
  setStatus('STANDBY');

  // Re-render initial aircraft
  renderZone('zone-a-grid', TOTAL_M, TOTAL_C);
}

// ─── RADAR CANVAS ───────────────────────────────────────────────────────────

(function initRadar() {
  const canvas = document.getElementById('radar');
  const ctx    = canvas.getContext('2d');
  const cx     = 50, cy = 50, r = 44;
  let   angle  = 0;
  const dots   = [
    { a: 0.8, d: 0.4 },
    { a: 2.4, d: 0.65 },
    { a: 4.1, d: 0.3 },
    { a: 5.5, d: 0.7 },
  ];

  function draw() {
    ctx.clearRect(0, 0, 100, 100);

    // Background
    ctx.fillStyle = '#061018';
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill();

    // Rings
    [0.3, 0.6, 1].forEach(f => {
      ctx.strokeStyle = 'rgba(0,255,100,0.15)';
      ctx.lineWidth = 0.5;
      ctx.beginPath(); ctx.arc(cx, cy, r * f, 0, Math.PI * 2); ctx.stroke();
    });

    // Crosshairs
    ctx.strokeStyle = 'rgba(0,255,100,0.12)';
    ctx.lineWidth = 0.5;
    ctx.beginPath(); ctx.moveTo(cx - r, cy); ctx.lineTo(cx + r, cy); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx, cy - r); ctx.lineTo(cx, cy + r); ctx.stroke();

    // Sweep gradient
    const grad = ctx.createConicalGradient
      ? null
      : null;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(angle);
    const g = ctx.createLinearGradient(0, -r, 0, 0);
    g.addColorStop(0, 'rgba(0,255,100,0)');
    g.addColorStop(1, 'rgba(0,255,100,0.35)');
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, r, -Math.PI / 2, -Math.PI / 2 + 1.2);
    ctx.fillStyle = 'rgba(0,255,100,0.15)';
    ctx.fill();
    // Sweep line
    ctx.strokeStyle = '#00ff9d';
    ctx.lineWidth   = 1.5;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -r); ctx.stroke();
    ctx.restore();

    // Dots (blip with fade by angle distance)
    dots.forEach(dot => {
      let diff = ((angle - dot.a) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2);
      const fade = diff < 1.5 ? Math.max(0, 1 - diff / 1.5) : 0;
      if (fade > 0.05) {
        const dx = cx + Math.sin(dot.a) * r * dot.d;
        const dy = cy - Math.cos(dot.a) * r * dot.d;
        ctx.beginPath(); ctx.arc(dx, dy, 2.5, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(0,255,100,${fade})`;
        ctx.fill();
      }
    });

    // Border
    ctx.strokeStyle = 'rgba(0,255,100,0.3)';
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke();

    angle = (angle + 0.03) % (Math.PI * 2);
    requestAnimationFrame(draw);
  }
  draw();
})();

// ─── STARFIELD ──────────────────────────────────────────────────────────────

(function initStars() {
  const canvas = document.getElementById('starfield');
  const ctx    = canvas.getContext('2d');
  let   stars  = [];
  let   W, H;

  function resize() {
    W = canvas.width  = window.innerWidth;
    H = canvas.height = window.innerHeight;
    stars = Array.from({ length: 120 }, () => ({
      x: Math.random() * W,
      y: Math.random() * H,
      r: Math.random() * 1.2 + 0.2,
      a: Math.random(),
      da: (Math.random() - 0.5) * 0.005
    }));
  }

  function draw() {
    ctx.clearRect(0, 0, W, H);
    stars.forEach(s => {
      s.a = Math.max(0.1, Math.min(1, s.a + s.da));
      if (s.a <= 0.1 || s.a >= 1) s.da *= -1;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(180,220,255,${s.a * 0.6})`;
      ctx.fill();
    });
    requestAnimationFrame(draw);
  }

  window.addEventListener('resize', resize);
  resize();
  draw();
})();

// ─── CLOCK ──────────────────────────────────────────────────────────────────

(function clock() {
  function tick() {
    const now = new Date();
    const h = String(now.getHours()).padStart(2,'0');
    const m = String(now.getMinutes()).padStart(2,'0');
    const s = String(now.getSeconds()).padStart(2,'0');
    document.getElementById('clock').textContent = `${h}:${m}:${s}`;
  }
  tick();
  setInterval(tick, 1000);
})();

// ─── INIT ────────────────────────────────────────────────────────────────────

window.addEventListener('DOMContentLoaded', () => {
  renderZone('zone-a-grid', TOTAL_M, TOTAL_C);
  log('[ ATC ] System online. 3 M-class + 3 C-class aircraft queued at Zone Alpha.', 'warn');
});
