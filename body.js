'use strict';
/* =========================================================
   Mapa muscular: cuerpo de frente y de espalda (hombre / mujer)
   con el nivel de cada músculo por colores.
   ========================================================= */

/* Nivel según el total de series hechas de ese músculo */
const LEVEL_SETS = [1, 10, 25, 50, 100, 175, 275, 400, 600, 850]; // series para llegar a nivel 1..10
const MAP_MUSCLES = ['Pecho', 'Espalda', 'Hombros', 'Bíceps', 'Tríceps', 'Core', 'Glúteos', 'Piernas'];

function muscleLevels(workouts = db.workouts) {
  const sets = Object.fromEntries(MAP_MUSCLES.map((m) => [m, 0]));
  for (const w of workouts) for (const e of w.exercises) {
    const m = exById(e.exerciseId)?.muscle;
    if (m in sets) sets[m] += e.sets.length;
  }
  return Object.fromEntries(MAP_MUSCLES.map((m) => {
    const n = sets[m];
    const level = LEVEL_SETS.filter((t) => n >= t).length;
    const from = level ? LEVEL_SETS[level - 1] : 0, to = LEVEL_SETS[level];
    return [m, { sets: n, level, next: to, pct: to ? ((n - from) / (to - from)) * 100 : 100 }];
  }));
}

/* Cada nivel tiene su color y su nombre, como los rangos de un juego */
const LEVELS = [
  ['#86d95b', 'Novato'], ['#22c55e', 'Aprendiz'], ['#14b8a6', 'Constante'], ['#0a84ff', 'Fuerte'], ['#5856d6', 'Atleta'],
  ['#a855f7', 'Avanzado'], ['#ff2d78', 'Experto'], ['#ef4444', 'Élite'], ['#ff8a00', 'Maestro'], ['#ffc800', 'Leyenda'],
];
const levelColor = (lv) => (lv ? LEVELS[lv - 1][0] : 'var(--muscle-0)');
const levelName = (lv) => (lv ? LEVELS[lv - 1][1] : 'Sin entrenar');

/* ---------- Dibujo ----------
   Se dibuja la mitad derecha de cada vista y se refleja para la izquierda. */
function bodyHalf(view, sex) {
  const f = sex === 'female';
  const sh = f ? 40 : 47;    // media anchura de hombros
  const wa = f ? 23 : 27;    // cintura
  const hp = f ? 36 : 31;    // cadera
  const M = (m, d) => `<path data-action="muscle-sel" data-m="${m}" class="mz" d="${d}"/>`;
  const N = (d) => `<path class="nz" d="${d}"/>`;

  // Partes comunes (no músculos): cuello, antebrazo, mano, rodilla, pie
  const arm = sh + 3;
  let s = N(`M100,52 L108,52 L109,64 L100,66 Z`)
    + N(`M${100 + arm + 1},142 Q${100 + arm + 12},150 ${100 + arm + 11},178 Q${100 + arm + 8},192 ${100 + arm + 2},192 Q${100 + arm - 6},170 ${100 + arm - 7},146 Z`)
    + N(`M${100 + arm + 1},196 Q${100 + arm + 10},204 ${100 + arm + 4},216 Q${100 + arm - 4},212 ${100 + arm - 4},200 Z`)
    + N(`M${100 + hp - 22},290 Q${100 + hp - 12},286 ${100 + hp - 6},292 L${100 + hp - 7},306 Q${100 + hp - 14},310 ${100 + hp - 22},304 Z`)
    + N(`M${100 + hp - 22},376 L${100 + hp - 8},376 Q${100 + hp - 2},386 ${100 + hp - 6},392 L${100 + hp - 24},392 Z`);

  if (view === 'front') {
    s += N(`M101,187 Q110,186 ${100 + wa + 5},182 Q${100 + hp - 4},184 ${100 + hp - 3},189 Q${100 + hp - 14},195 106,204 L101,210 Z`)
      + M('Hombros', `M${100 + sh - 22},66 Q${100 + sh + 2},62 ${100 + sh + 6},86 Q${100 + sh + 6},100 ${100 + sh},104 Q${100 + sh - 10},88 ${100 + sh - 22},74 Z`)
      + (f
        ? M('Pecho', `M101,74 L${100 + sh - 22},76 Q${100 + sh - 6},88 ${100 + sh - 10},104 Q${100 + sh - 18},118 ${100 + 14},114 Q102,110 101,100 Z`)
        : M('Pecho', `M101,72 L${100 + sh - 22},76 Q${100 + sh - 4},90 ${100 + sh - 8},104 Q${100 + sh - 22},116 101,110 Z`))
      + M('Bíceps', `M${100 + sh - 2},106 Q${100 + arm + 9},108 ${100 + arm + 9},124 Q${100 + arm + 8},138 ${100 + arm + 1},140 Q${100 + sh - 8},128 ${100 + sh - 2},106 Z`)
      + M('Core', `M102,116 L117,116 Q119,124 118,132 L102,132 Z`)
      + M('Core', `M102,135 L118,135 L118,151 L102,151 Z`)
      + M('Core', `M102,154 L118,154 L117,172 Q110,182 102,184 Z`)
      + M('Core', `M121,118 Q${100 + wa + 3},126 ${100 + wa},150 Q${100 + wa + 2},166 ${100 + wa + 6},180 L120,176 L121,150 Z`)
      + M('Piernas', `M${100 + hp - 2},190 Q${100 + hp + 4},230 ${100 + hp - 4},282 Q${100 + hp - 14},290 ${100 + hp - 22},286 Q104,250 106,206 Q${100 + hp - 14},196 ${100 + hp - 2},190 Z`)
      + M('Piernas', `M${100 + hp - 6},312 Q${100 + hp},334 ${100 + hp - 5},364 L${100 + hp - 10},372 L${100 + hp - 21},372 Q${100 + hp - 26},340 ${100 + hp - 21},312 Q${100 + hp - 14},308 ${100 + hp - 6},312 Z`);
  } else {
    s += M('Espalda', `M101,56 L109,58 Q${100 + sh - 18},68 ${100 + sh - 16},76 Q120,90 101,106 Z`)
      + M('Hombros', `M${100 + sh - 20},68 Q${100 + sh + 2},62 ${100 + sh + 6},86 Q${100 + sh + 6},100 ${100 + sh},104 Q${100 + sh - 12},90 ${100 + sh - 14},78 Z`)
      + M('Espalda', `M103,110 Q122,92 ${100 + sh - 14},82 Q${100 + sh - 6},96 ${100 + sh - 10},112 Q${100 + wa + 6},132 ${100 + wa + 1},156 L104,150 Z`)
      + M('Espalda', `M102,154 L${100 + wa},160 Q${100 + wa + 2},172 ${100 + wa + 4},182 L102,184 Z`)
      + M('Tríceps', `M${100 + sh - 2},106 Q${100 + arm + 9},108 ${100 + arm + 9},124 Q${100 + arm + 8},138 ${100 + arm + 1},140 Q${100 + sh - 8},128 ${100 + sh - 2},106 Z`)
      + M('Glúteos', `M101,188 L${100 + wa + 6},186 Q${100 + hp + 6},196 ${100 + hp + 2},216 Q${100 + hp - 4},234 ${100 + hp / 2},234 Q104,232 101,222 Z`)
      + M('Piernas', `M${100 + hp},238 Q${100 + hp + 2},262 ${100 + hp - 5},284 Q${100 + hp - 14},290 ${100 + hp - 22},286 Q105,262 106,240 Q${100 + hp / 2},242 ${100 + hp},238 Z`)
      + M('Piernas', `M${100 + hp - 6},310 Q${100 + hp + 2},326 ${100 + hp - 3},350 Q${100 + hp - 8},372 ${100 + hp - 12},372 L${100 + hp - 18},372 Q${100 + hp - 28},350 ${100 + hp - 22},322 Q${100 + hp - 20},310 ${100 + hp - 6},310 Z`);
  }
  return s;
}

function bodySvg(view, sex) {
  const f = sex === 'female';
  const half = bodyHalf(view, sex);
  // Cabeza (con melena en la versión de mujer)
  const head = f
    ? `<path class="nz hair" d="M100,8 Q124,8 124,36 L126,58 Q114,52 112,44 L88,44 Q86,52 74,58 L76,36 Q76,8 100,8 Z"/><ellipse class="nz" cx="100" cy="32" rx="17" ry="20"/>`
    : `<ellipse class="nz" cx="100" cy="30" rx="17" ry="21"/>`;
  return `<svg class="body-svg" viewBox="40 0 120 400" aria-label="${view === 'front' ? 'De frente' : 'De espalda'}">
    ${head}
    <g>${half}</g>
    <g transform="translate(200,0) scale(-1,1)">${half}</g>
  </svg>`;
}

/* ---------- Bloque de la pestaña Progreso ---------- */
function renderBodyMap() {
  const lv = muscleLevels();
  const sex = db.settings.body || 'male';
  const sel = ui.muscleSel;
  const style = MAP_MUSCLES.map((m) =>
    `.bodymap [data-m="${m}"]{fill:${levelColor(lv[m].level)}}`).join('')
    + (sel ? `.bodymap [data-m="${sel}"]{stroke:var(--text);stroke-width:2}` : '');

  const info = sel ? (() => {
    const x = lv[sel];
    return `<div class="muscle-info">
      <div class="mi-top"><b>${sel}</b><span class="lv-badge" style="background:${levelColor(x.level)};color:${x.level ? textOn(LEVELS[x.level - 1][0]) : 'var(--text)'}">Nivel ${x.level} · ${levelName(x.level)}</span></div>
      <div class="bar wide"><i style="width:${x.pct}%;background:${x.next ? levelColor(x.level + 1) : levelColor(x.level)}"></i></div>
      <div class="muted small">${plural(x.sets, 'serie', 'series')} en total${x.next ? ` · ${x.next - x.sets} para el nivel ${x.level + 1} (${levelName(x.level + 1)})` : ' · ¡Nivel máximo!'}</div>
    </div>`;
  })() : `<p class="muted small center" style="margin:8px 0 0">Toca un músculo para ver su nivel</p>`;

  return `<style>${style}</style>
    <div class="card bodymap">
      <div class="body-views">
        <div>${bodySvg('front', sex)}<span>Frente</span></div>
        <div>${bodySvg('back', sex)}<span>Espalda</span></div>
      </div>
      ${info}
      <div class="muscle-grid">${MAP_MUSCLES.map((m) =>
        `<button class="mg ${sel === m ? 'on' : ''}" style="--c:${levelColor(lv[m].level)}" data-action="muscle-sel" data-m="${m}">
          <i></i><span>${m}</span><b>${lv[m].level}</b></button>`).join('')}</div>
      <div class="lv-legend">${LEVELS.map(([c, name], i) =>
        `<div title="${name}"><i style="background:${c};color:${textOn(c)}">${i + 1}</i></div>`).join('')}</div>
      <div class="lv-legend-ends"><span>Novato</span><span>Leyenda</span></div>
    </div>`;
}
