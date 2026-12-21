'use strict';
/* =========================================================
   Fase 4: progreso, récords y logros
   (usa db, I, esc, fmtKg... de app.js; se llaman solo después de cargar todo)
   ========================================================= */

const DAY = 86400000;
/* Fuerza estimada a 1 repetición (fórmula de Epley) */
const e1rm = (kg, reps) => (kg > 0 && reps > 0 ? kg * (1 + reps / 30) : 0);
const fmtInt = (n) => Math.round(n).toLocaleString('es-ES');

/* Métricas de un ejercicio en una sesión */
function sessionMetrics(sets) {
  const m = { maxKg: 0, topReps: 0, e1rm: 0, bestSet: null, volume: 0, maxReps: 0, totalReps: 0 };
  for (const s of sets) {
    if (s.kg > m.maxKg || (s.kg === m.maxKg && s.reps > m.topReps)) { m.maxKg = s.kg; m.topReps = s.reps; }
    const r = e1rm(s.kg, s.reps);
    if (r > m.e1rm) { m.e1rm = r; m.bestSet = s; }
    m.volume += s.kg * s.reps;
    m.maxReps = Math.max(m.maxReps, s.reps);
    m.totalReps += s.reps;
  }
  return m;
}

/* Recorre los entrenos en orden y devuelve, por ejercicio, sus sesiones y mejores marcas,
   y la lista de récords conseguidos (la primera vez que haces un ejercicio no cuenta como récord). */
function analyze(workouts = db.workouts) {
  const per = new Map(), prs = [];
  for (const w of workouts) {
    for (const e of w.exercises) {
      const m = sessionMetrics(e.sets);
      let p = per.get(e.exerciseId);
      if (!p) per.set(e.exerciseId, (p = { sessions: [], best: null }));
      const b = p.best, base = { workoutId: w.id, exerciseId: e.exerciseId, date: w.end };
      if (b) {
        if (m.maxKg === 0 && b.maxKg === 0) {
          if (m.maxReps > b.maxReps) prs.push({ ...base, type: 'reps', value: m.maxReps, prev: b.maxReps });
        } else if (m.maxKg > b.maxKg) {
          prs.push({ ...base, type: 'kg', value: m.maxKg, prev: b.maxKg, reps: m.topReps });
        } else if (m.e1rm > b.e1rm + 0.05) {
          prs.push({ ...base, type: 'e1rm', value: m.e1rm, prev: b.e1rm, set: m.bestSet });
        }
      }
      p.sessions.push({ ...base, ...m, sets: e.sets });
      p.best = b
        ? { maxKg: Math.max(b.maxKg, m.maxKg), e1rm: Math.max(b.e1rm, m.e1rm), maxReps: Math.max(b.maxReps, m.maxReps), volume: Math.max(b.volume, m.volume) }
        : { maxKg: m.maxKg, e1rm: m.e1rm, maxReps: m.maxReps, volume: m.volume };
    }
  }
  return { per, prs };
}

/* Texto de un récord */
function prInfo(pr) {
  if (pr.type === 'kg') return { title: 'Nuevo peso máximo', value: `${fmtKg(pr.value)} kg × ${pr.reps}`, diff: `+${fmtKg(pr.value - pr.prev)} kg` };
  if (pr.type === 'reps') return { title: 'Más repeticiones', value: `${pr.value} reps`, diff: `+${pr.value - pr.prev} reps` };
  return { title: 'Récord de fuerza', value: `${fmtKg(pr.set.kg)} kg × ${pr.set.reps}`, diff: `1RM est. ${fmtInt(pr.value)} kg` };
}

/* ---------- Semanas y rachas ---------- */
function weekStart(ts) {
  const d = new Date(ts); d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); // lunes
  return d.getTime();
}
const weekDiff = (a, b) => Math.round((a - b) / (7 * DAY));

function weekStats(workouts) {
  const counts = new Map();
  workouts.forEach((w) => { const k = weekStart(w.end); counts.set(k, (counts.get(k) || 0) + 1); });
  const weeks = [...counts.keys()].sort((a, b) => a - b);
  let best = 0, run = 0, prev = null;
  for (const wk of weeks) { run = prev !== null && weekDiff(wk, prev) === 1 ? run + 1 : 1; best = Math.max(best, run); prev = wk; }
  // Racha actual: sigue viva si entrenaste esta semana o la anterior
  const current = prev !== null && weekDiff(weekStart(Date.now()), prev) <= 1 ? run : 0;
  return { best, current, maxPerWeek: Math.max(0, ...counts.values()) };
}

/* ---------- Logros ---------- */
const ACHIEVEMENTS = [
  { icon: '🎉', name: 'Primer paso', desc: 'Completa tu primer entreno', key: 'count', target: 1 },
  { icon: '💪', name: 'Constante', desc: 'Completa 10 entrenos', key: 'count', target: 10 },
  { icon: '🔥', name: 'Imparable', desc: 'Completa 25 entrenos', key: 'count', target: 25 },
  { icon: '⭐', name: 'Veterano', desc: 'Completa 50 entrenos', key: 'count', target: 50 },
  { icon: '👑', name: 'Leyenda', desc: 'Completa 100 entrenos', key: 'count', target: 100 },
  { icon: '🏆', name: 'Primer récord', desc: 'Supera una de tus marcas', key: 'prs', target: 1 },
  { icon: '🥇', name: 'Coleccionista', desc: 'Consigue 10 récords', key: 'prs', target: 10 },
  { icon: '💎', name: 'Máquina de récords', desc: 'Consigue 50 récords', key: 'prs', target: 50 },
  { icon: '📅', name: 'Semana completa', desc: 'Entrena 3 veces en una semana', key: 'perWeek', target: 3 },
  { icon: '⚡', name: 'En racha', desc: 'Entrena 4 semanas seguidas', key: 'streak', target: 4 },
  { icon: '🌟', name: 'Hábito de hierro', desc: 'Entrena 12 semanas seguidas', key: 'streak', target: 12 },
  { icon: '🏋️', name: 'Cinco toneladas', desc: 'Levanta 5.000 kg en un entreno', key: 'maxSession', target: 5000 },
  { icon: '🌍', name: '100 toneladas', desc: 'Levanta 100.000 kg en total', key: 'total', target: 100000 },
  { icon: '⏱️', name: 'Maratón', desc: 'Entrena más de 90 minutos', key: 'longest', target: 90 },
  { icon: '🌅', name: 'Madrugador', desc: 'Empieza un entreno antes de las 9:00', key: 'early', target: 1 },
];

function achContext(workouts) {
  const vols = workouts.map(volumeOf), ws = weekStats(workouts);
  return {
    count: workouts.length,
    prs: analyze(workouts).prs.length,
    total: vols.reduce((a, b) => a + b, 0),
    maxSession: Math.max(0, ...vols),
    streak: ws.best,
    perWeek: ws.maxPerWeek,
    longest: Math.max(0, ...workouts.map((w) => w.end - w.start)) / 60000,
    early: workouts.some((w) => new Date(w.start).getHours() < 9) ? 1 : 0,
  };
}

/* Recompensas del entreno recién terminado (debe ser el último de db.workouts) */
function rewardsFor(w) {
  const { per, prs } = analyze();
  const comps = w.exercises.map((e) => {
    const ss = per.get(e.exerciseId).sessions;
    const i = ss.findIndex((x) => x.workoutId === w.id);
    if (i < 1) return null;
    const cur = ss[i], prev = ss[i - 1];
    const bw = cur.maxKg === 0 && prev.maxKg === 0;
    return { exerciseId: e.exerciseId, dKg: bw ? 0 : cur.maxKg - prev.maxKg, dReps: bw ? cur.maxReps - prev.maxReps : cur.topReps - prev.topReps };
  }).filter(Boolean);
  const before = achContext(db.workouts.slice(0, -1)), now = achContext(db.workouts);
  const lvBefore = muscleLevels(db.workouts.slice(0, -1)), lvNow = muscleLevels(db.workouts);
  return {
    levelUps: MAP_MUSCLES.filter((m) => lvNow[m].level > lvBefore[m].level).map((m) => ({ muscle: m, level: lvNow[m].level })),
    prs: prs.filter((p) => p.workoutId === w.id),
    comps,
    newAch: ACHIEVEMENTS.filter((a) => now[a.key] >= a.target && before[a.key] < a.target),
  };
}

/* ¿Esta serie (aún sin guardar) supera la mejor marca? */
function isLivePr(s, best) {
  if (!best) return false;
  const kg = parseNum(s.kg), reps = parseNum(s.reps);
  if (reps <= 0) return false;
  if (best.maxKg === 0 && kg === 0) return reps > best.maxReps;
  return kg > best.maxKg;
}

/* =========================================================
   Gráficas (SVG)
   ========================================================= */
function sparkline(values) {
  if (values.length < 2) return '';
  const W = 64, H = 26, min = Math.min(...values), max = Math.max(...values), span = max - min || 1;
  const pts = values.map((v, i) => `${(i / (values.length - 1)) * W},${H - 3 - ((v - min) / span) * (H - 6)}`).join(' ');
  return `<svg class="spark" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><polyline points="${pts}" fill="none" stroke="var(--accent)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
}

function niceStep(range) {
  const raw = range / 3, mag = 10 ** Math.floor(Math.log10(raw)), n = raw / mag;
  return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10) * mag;
}

function chartSvg(points, sel) {
  const W = 340, H = 190, L = 44, R = 14, T = 14, B = 26;
  const ys = points.map((p) => p.y);
  let lo = Math.min(...ys), hi = Math.max(...ys);
  if (lo === hi) { lo -= Math.max(1, lo * 0.1); hi += Math.max(1, hi * 0.1); }
  const step = niceStep(hi - lo);
  lo = Math.max(0, Math.floor(lo / step) * step); hi = Math.ceil(hi / step) * step;
  const x0 = points[0].x, x1 = points[points.length - 1].x;
  const X = (x) => (x1 === x0 ? L + (W - L - R) / 2 : L + ((x - x0) / (x1 - x0)) * (W - L - R));
  const Y = (y) => T + (1 - (y - lo) / (hi - lo)) * (H - T - B);

  let grid = '';
  for (let v = lo; v <= hi + 1e-9; v += step) {
    grid += `<line x1="${L}" x2="${W - R}" y1="${Y(v)}" y2="${Y(v)}" class="grid"/>
      <text x="${L - 8}" y="${Y(v) + 4}" text-anchor="end" class="axis">${fmtInt(v)}</text>`;
  }
  const line = points.map((p, i) => `${i ? 'L' : 'M'}${X(p.x).toFixed(1)},${Y(p.y).toFixed(1)}`).join('');
  const area = points.length > 1 ? `${line}L${X(x1)},${H - B}L${X(x0)},${H - B}Z` : '';
  const dots = points.map((p, i) => `<circle cx="${X(p.x)}" cy="${Y(p.y)}" r="${i === sel ? 6 : 3.5}" class="${i === sel ? 'dot sel' : 'dot'}"/>`).join('');
  const hits = points.map((p, i) => `<circle cx="${X(p.x)}" cy="${Y(p.y)}" r="16" fill="transparent" data-action="chart-sel" data-i="${i}"/>`).join('');
  const selLine = `<line x1="${X(points[sel].x)}" x2="${X(points[sel].x)}" y1="${T}" y2="${H - B}" class="sel-line"/>`;

  return `<svg class="chart" viewBox="0 0 ${W} ${H}">
    <defs><linearGradient id="chart-fill" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" style="stop-color:var(--accent);stop-opacity:.28"/><stop offset="1" style="stop-color:var(--accent);stop-opacity:0"/>
    </linearGradient></defs>
    ${grid}${selLine}
    ${area ? `<path d="${area}" fill="url(#chart-fill)"/>` : ''}
    <path d="${line}" class="line"/>
    ${dots}${hits}
    <text x="${L}" y="${H - 6}" class="axis">${fmtDate(x0)}</text>
    ${x1 !== x0 ? `<text x="${W - R}" y="${H - 6}" text-anchor="end" class="axis">${fmtDate(x1)}</text>` : ''}
  </svg>`;
}

/* =========================================================
   Pestaña Progreso
   ========================================================= */
function renderProgress() {
  const head = `<div class="header"><h1>Progreso</h1></div>`;
  if (!db.workouts.length) {
    return head + `<div class="empty"><div class="big">${I.chart}</div><h2>Aún no hay datos</h2>
      <p>Termina tu primer entreno y aquí verás tus récords, gráficas y logros.</p></div>`;
  }
  const { per, prs } = analyze();
  const ws = weekStats(db.workouts), ctx = achContext(db.workouts);
  const monthStart = new Date(); monthStart.setDate(1); monthStart.setHours(0, 0, 0, 0);
  const thisMonth = db.workouts.filter((w) => w.end >= monthStart.getTime()).length;

  const stats = `<div class="stats">
    <div class="card stat"><b>${ws.current ? '🔥 ' : ''}${ws.current}</b><span>${ws.current === 1 ? 'Semana seguida' : 'Semanas seguidas'}</span></div>
    <div class="card stat"><b>${thisMonth}</b><span>Entrenos este mes</span></div>
    <div class="card stat"><b>${prs.length}</b><span>Récords</span></div>
  </div>`;

  const recent = prs.slice(-5).reverse();
  const recentHtml = recent.length ? `<div class="section-label">Últimos récords</div><div class="list">${recent.map((pr) => {
    const info = prInfo(pr);
    return `<button class="row" data-action="open-ex-progress" data-id="${pr.exerciseId}">
      <span class="trophy">🏆</span>
      <div class="grow"><div>${esc(exById(pr.exerciseId)?.name || 'Ejercicio eliminado')}</div>
        <div class="sub">${info.title} · ${info.value}</div></div>
      <div class="right-col"><span class="gain">${info.diff}</span><span class="sub">${fmtDate(pr.date)}</span></div>
    </button>`;
  }).join('')}</div>` : '';

  const unlocked = ACHIEVEMENTS.filter((a) => ctx[a.key] >= a.target).length;
  const achHtml = `<div class="section-label">Logros · ${unlocked} de ${ACHIEVEMENTS.length}</div>
    <div class="ach-grid">${ACHIEVEMENTS.map((a) => {
      const v = ctx[a.key], ok = v >= a.target, pct = Math.min(100, (v / a.target) * 100);
      return `<div class="card ach ${ok ? 'ok' : ''}">
        <div class="ach-icon">${a.icon}</div>
        <div class="ach-name">${a.name}</div>
        <div class="ach-desc">${a.desc}</div>
        ${ok ? '' : `<div class="bar"><i style="width:${pct}%"></i></div>${a.target > 1 ? `<div class="ach-desc">${fmtInt(Math.min(v, a.target))} / ${fmtInt(a.target)}</div>` : ''}`}
      </div>`;
    }).join('')}</div>`;

  const exRows = [...per].sort((a, b) => b[1].sessions.at(-1).date - a[1].sessions.at(-1).date).map(([id, p]) => {
    const bw = p.best.maxKg === 0;
    const vals = p.sessions.slice(-8).map((s) => (bw ? s.maxReps : s.maxKg));
    return `<button class="row" data-action="open-ex-progress" data-id="${id}">
      <div class="grow"><div>${esc(exById(id)?.name || 'Ejercicio eliminado')}</div>
        <div class="sub">Récord: ${bw ? `${p.best.maxReps} reps` : `${fmtKg(p.best.maxKg)} kg`} · ${plural(p.sessions.length, 'sesión', 'sesiones')}</div></div>
      ${sparkline(vals)}<span class="chev">${I.chev}</span></button>`;
  }).join('');

  return head + renderBodyMap() + stats + recentHtml + achHtml + `<div class="section-label">Tus ejercicios</div><div class="list">${exRows}</div>`;
}

/* ---------- Progreso de un ejercicio ---------- */
function renderExProgress() {
  const s = ui.screen;
  const ex = exById(s.exerciseId);
  const { per, prs } = analyze();
  const p = per.get(s.exerciseId);
  const top = `<div class="topbar">
      <div><button class="link back" data-action="close-ex-progress">${I.back} Volver</button></div><div class="title"></div><div></div>
    </div>
    <div class="detail-head"><h1>${esc(ex ? ex.name : 'Ejercicio eliminado')}</h1>${ex ? `<p class="muted">${ex.muscle}</p>` : ''}</div>`;
  if (!p) return top + `<div class="empty"><p>Todavía no has hecho este ejercicio.</p></div>`;

  const bw = p.best.maxKg === 0;
  const metrics = bw
    ? [['maxReps', 'Reps máx.', 'reps'], ['totalReps', 'Reps totales', 'reps']]
    : [['maxKg', 'Peso máx.', 'kg'], ['e1rm', '1RM est.', 'kg'], ['volume', 'Volumen', 'kg']];
  const metric = metrics.find((m) => m[0] === s.metric) || metrics[0];
  const points = p.sessions.map((x) => ({ x: x.date, y: x[metric[0]] }));
  const sel = Math.min(s.sel ?? points.length - 1, points.length - 1);
  const firstAt = (key) => p.sessions.find((x) => x[key] >= p.best[key] - 1e-9)?.date;

  const cards = bw
    ? `<div class="card stat"><b>${p.best.maxReps}</b><span>Reps máx.</span><em>${fmtDate(firstAt('maxReps'))}</em></div>
       <div class="card stat"><b>${p.sessions.length}</b><span>Sesiones</span></div>`
    : `<div class="card stat"><b>${fmtKg(p.best.maxKg)} kg</b><span>Peso máx.</span><em>${fmtDate(firstAt('maxKg'))}</em></div>
       <div class="card stat"><b>${fmtInt(p.best.e1rm)} kg</b><span>1RM estimado</span><em>${fmtDate(firstAt('e1rm'))}</em></div>
       <div class="card stat"><b>${fmtInt(p.best.volume)}</b><span>Mejor volumen</span><em>${fmtDate(firstAt('volume'))}</em></div>
       <div class="card stat"><b>${p.sessions.length}</b><span>Sesiones</span></div>`;

  const fmtVal = (v) => (metric[2] === 'kg' ? `${metric[0] === 'maxKg' ? fmtKg(v) : fmtInt(v)} kg` : `${v} reps`);
  const prWorkouts = new Set(prs.filter((x) => x.exerciseId === s.exerciseId).map((x) => x.workoutId));

  return top + `<div class="stats two">${cards}</div>
    <div class="card chart-card mt">
      <div class="segmented ${metrics.length === 2 ? 'two' : ''}">${metrics.map(([k, label]) =>
        `<button data-action="metric" data-v="${k}" class="${k === metric[0] ? 'on' : ''}">${label}</button>`).join('')}</div>
      <div class="chart-sel"><b>${fmtVal(points[sel].y)}</b><span class="muted"> · ${fmtDate(points[sel].x)}</span></div>
      ${chartSvg(points, sel)}
      ${metric[0] === 'e1rm' ? '<p class="muted small" style="margin:4px 2px 0">1RM estimado: el peso que podrías levantar una sola vez, calculado a partir de tus series.</p>' : ''}
      ${metric[0] === 'volume' ? '<p class="muted small" style="margin:4px 2px 0">Volumen: suma de kg × repeticiones de todas las series de ese día.</p>' : ''}
    </div>
    <div class="section-label">Sesiones</div>
    <div class="list">${p.sessions.slice().reverse().map((x) => `<div class="row">
      <div class="grow"><div>${fmtDate(x.date)}${prWorkouts.has(x.workoutId) ? ' <span class="badge">🏆 Récord</span>' : ''}</div>
      <div class="sub">${setsText(x.sets)}</div></div></div>`).join('')}</div>`;
}

/* ---------- Recompensas en el resumen ---------- */
function renderRewards(r) {
  let html = '';
  for (const u of r.levelUps || []) {
    const c = levelColor(u.level);
    html += `<div class="card ach-new" style="box-shadow:var(--shadow),inset 0 0 0 2px ${c}">
      <div class="lv-up pop" style="background:${c};color:${textOn(c)}">${u.level}</div>
      <div><div class="ach-kicker" style="color:${c}">¡Subes de nivel!</div><div class="ach-name">${u.muscle}: nivel ${u.level}</div>
      <div class="ach-desc">${levelName(u.level)}</div></div></div>`;
  }
  for (const a of r.newAch) {
    html += `<div class="card ach-new"><div class="ach-icon pop">${a.icon}</div>
      <div><div class="ach-kicker">¡Logro desbloqueado!</div><div class="ach-name">${a.name}</div><div class="ach-desc">${a.desc}</div></div></div>`;
  }
  if (r.prs.length) {
    html += `<div class="section-label">${r.prs.length === 1 ? 'Nuevo récord' : `${r.prs.length} nuevos récords`}</div><div class="list">${r.prs.map((pr) => {
      const info = prInfo(pr);
      return `<div class="row"><span class="trophy">🏆</span>
        <div class="grow"><div>${esc(exById(pr.exerciseId)?.name || '')}</div><div class="sub">${info.title} · ${info.value}</div></div>
        <span class="gain">${info.diff}</span></div>`;
    }).join('')}</div>`;
  }
  if (r.comps.length) {
    html += `<div class="section-label">Comparado con la última vez</div><div class="list">${r.comps.map((c) => {
      let pill;
      if (c.dKg > 0) pill = `<span class="gain">▲ +${fmtKg(c.dKg)} kg</span>`;
      else if (c.dKg < 0) pill = `<span class="loss">▼ ${fmtKg(c.dKg)} kg</span>`;
      else if (c.dReps > 0) pill = `<span class="gain">▲ +${c.dReps} reps</span>`;
      else if (c.dReps < 0) pill = `<span class="loss">▼ ${c.dReps} reps</span>`;
      else pill = `<span class="same">= Igual</span>`;
      return `<div class="row"><div class="grow">${esc(exById(c.exerciseId)?.name || '')}</div>${pill}</div>`;
    }).join('')}</div>`;
  }
  return html;
}

function confettiHtml() {
  const colors = ['var(--accent)', '#ffd60a', '#34c759', '#0a84ff', '#ff2d55', '#af52de'];
  let s = '';
  for (let i = 0; i < 60; i++) {
    s += `<i style="left:${Math.random() * 100}%;background:${colors[i % colors.length]};animation-delay:${(Math.random() * 0.6).toFixed(2)}s;animation-duration:${(2.2 + Math.random() * 1.6).toFixed(2)}s;transform:rotate(${Math.random() * 360}deg)"></i>`;
  }
  return `<div class="confetti" aria-hidden="true">${s}</div>`;
}
