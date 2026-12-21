'use strict';

/* =========================================================
   Datos
   ========================================================= */
const STORAGE_KEY = 'gymapp-v1';
const MUSCLES = ['Pecho', 'Espalda', 'Hombros', 'Bíceps', 'Tríceps', 'Piernas', 'Glúteos', 'Core', 'Otro'];

const DEFAULT_EXERCISES = [
  ['Press banca', 'Pecho'], ['Press inclinado con barra', 'Pecho'], ['Press banca con mancuernas', 'Pecho'],
  ['Press inclinado con mancuernas', 'Pecho'], ['Aperturas con mancuernas', 'Pecho'], ['Cruce de poleas', 'Pecho'],
  ['Fondos en paralelas', 'Pecho'], ['Flexiones', 'Pecho'],
  ['Dominadas', 'Espalda'], ['Jalón al pecho', 'Espalda'], ['Remo con barra', 'Espalda'], ['Remo con mancuerna', 'Espalda'],
  ['Remo en polea baja', 'Espalda'], ['Peso muerto', 'Espalda'], ['Pullover en polea', 'Espalda'],
  ['Press militar', 'Hombros'], ['Press de hombro con mancuernas', 'Hombros'], ['Elevaciones laterales', 'Hombros'],
  ['Elevaciones frontales', 'Hombros'], ['Pájaros (deltoide posterior)', 'Hombros'], ['Face pull', 'Hombros'],
  ['Curl con barra', 'Bíceps'], ['Curl con mancuernas', 'Bíceps'], ['Curl martillo', 'Bíceps'],
  ['Curl en banco Scott', 'Bíceps'], ['Curl en polea', 'Bíceps'],
  ['Press francés', 'Tríceps'], ['Extensión de tríceps en polea', 'Tríceps'], ['Extensión sobre la cabeza', 'Tríceps'],
  ['Press banca agarre cerrado', 'Tríceps'], ['Patada de tríceps', 'Tríceps'],
  ['Sentadilla', 'Piernas'], ['Prensa', 'Piernas'], ['Extensión de cuádriceps', 'Piernas'], ['Curl femoral', 'Piernas'],
  ['Zancadas', 'Piernas'], ['Peso muerto rumano', 'Piernas'], ['Sentadilla búlgara', 'Piernas'], ['Elevación de gemelos', 'Piernas'],
  ['Hip thrust', 'Glúteos'], ['Patada de glúteo en polea', 'Glúteos'], ['Abducción de cadera', 'Glúteos'],
  ['Plancha', 'Core'], ['Crunch abdominal', 'Core'], ['Elevación de piernas colgado', 'Core'], ['Rueda abdominal', 'Core'],
];

function seed() {
  return {
    version: 1,
    exercises: DEFAULT_EXERCISES.map(([name, muscle], i) => ({ id: 'b' + i, name, muscle, custom: false })),
    routines: [],
    workouts: [],
    settings: { theme: 'auto' },
  };
}

function load() {
  try {
    const data = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (data && Array.isArray(data.exercises)) return data;
  } catch (e) { /* datos corruptos: empezamos de cero */ }
  return seed();
}

let db = load();
function save() { localStorage.setItem(STORAGE_KEY, JSON.stringify(db)); }

const uid = () => (crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2));
const exById = (id) => db.exercises.find((e) => e.id === id);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const norm = (s) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;
const fmtDate = (ts) => new Date(ts).toLocaleDateString('es-ES', { day: 'numeric', month: 'short' });
const fmtKg = (n) => String(Math.round(n * 100) / 100).replace('.', ',');
const parseNum = (s) => { const n = parseFloat(String(s).replace(',', '.')); return isFinite(n) && n > 0 ? n : 0; };
function fmtDuration(ms) {
  const s = Math.max(0, Math.floor(ms / 1000)), h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), sec = s % 60;
  const pad = (x) => String(x).padStart(2, '0');
  return h ? `${h}:${pad(m)}:${pad(sec)}` : `${m}:${pad(sec)}`;
}
const setsText = (sets) => sets.map((s) => (s.kg ? `${fmtKg(s.kg)}×${s.reps}` : `${s.reps} reps`)).join(' · ');

/* Última vez que se hizo un ejercicio (en cualquier rutina) */
function lastPerformance(exerciseId) {
  for (let i = db.workouts.length - 1; i >= 0; i--) {
    const e = db.workouts[i].exercises.find((x) => x.exerciseId === exerciseId);
    if (e) return { date: db.workouts[i].end, sets: e.sets, note: e.note };
  }
  return null;
}

/* =========================================================
   Iconos
   ========================================================= */
const I = {
  share: '<svg class="inline-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v12M8 7l4-4 4 4"/><path d="M6 11H5a1 1 0 00-1 1v8a1 1 0 001 1h14a1 1 0 001-1v-8a1 1 0 00-1-1h-1"/></svg>',
  chart: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19h16"/><path d="M5 15l4-5 4 3 6-7"/><path d="M15 6h4v4"/></svg>',
  back: '<svg width="11" height="18" viewBox="0 0 11 18" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M9 2L2 9l7 7"/></svg>',
  play: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5.5v13a1 1 0 001.5.86l10.5-6.5a1 1 0 000-1.72L9.5 4.64A1 1 0 008 5.5z"/></svg>',
  note: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20h4L19 9l-4-4L4 16v4zM13.5 6.5l4 4"/></svg>',
  done: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
  plus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>',
  check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
  chev: '<svg width="9" height="15" viewBox="0 0 9 15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M1.5 1.5l6 6-6 6"/></svg>',
  up: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 15l6-6 6 6"/></svg>',
  down: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9l6 6 6-6"/></svg>',
  trash: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 12a2 2 0 002 2h6a2 2 0 002-2l1-12M9 7V4h6v3"/></svg>',
  dumbbell: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6.5 6.5v11M17.5 6.5v11M3.5 9v6M20.5 9v6M6.5 12h11"/></svg>',
  list: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 6h11M9 12h11M9 18h11"/><circle cx="4.5" cy="6" r="1.2" fill="currentColor"/><circle cx="4.5" cy="12" r="1.2" fill="currentColor"/><circle cx="4.5" cy="18" r="1.2" fill="currentColor"/></svg>',
  clock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
  gear: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 00.3 1.8l.1.1a2 2 0 11-2.8 2.8l-.1-.1a1.7 1.7 0 00-1.8-.3 1.7 1.7 0 00-1 1.5V21a2 2 0 11-4 0v-.1a1.7 1.7 0 00-1.1-1.5 1.7 1.7 0 00-1.8.3l-.1.1a2 2 0 11-2.8-2.8l.1-.1a1.7 1.7 0 00.3-1.8 1.7 1.7 0 00-1.5-1H3a2 2 0 110-4h.1a1.7 1.7 0 001.5-1.1 1.7 1.7 0 00-.3-1.8l-.1-.1a2 2 0 112.8-2.8l.1.1a1.7 1.7 0 001.8.3H9a1.7 1.7 0 001-1.5V3a2 2 0 114 0v.1a1.7 1.7 0 001 1.5 1.7 1.7 0 001.8-.3l.1-.1a2 2 0 112.8 2.8l-.1.1a1.7 1.7 0 00-.3 1.8V9a1.7 1.7 0 001.5 1H21a2 2 0 110 4h-.1a1.7 1.7 0 00-1.5 1z"/></svg>',
};

/* =========================================================
   Estado de la interfaz
   ========================================================= */
const ui = {
  tab: 'routines',      // routines | exercises | history | settings
  screen: null,         // { type: 'routine', draft, isNew }
  sheet: null,          // { type: 'picker', selected:Set, search } | { type: 'exForm', ... }
  exSearch: '',
  historyFilter: null,  // routineId o null (todas)
};

const $app = document.getElementById('app');
const $tabbar = document.getElementById('tabbar');
const $sheet = document.getElementById('sheet-root');

/* =========================================================
   Tema
   ========================================================= */
const PALETTE = [
  ['#ff5a1f', 'Naranja'], ['#e5383b', 'Rojo'], ['#ff2d78', 'Rosa'], ['#a855f7', 'Morado'],
  ['#5856d6', 'Índigo'], ['#0a84ff', 'Azul'], ['#06b6d4', 'Cian'], ['#14b8a6', 'Turquesa'],
  ['#22c55e', 'Verde'], ['#84cc16', 'Lima'], ['#facc15', 'Amarillo'], ['#64748b', 'Gris'],
];
const DEFAULT_ACCENT = PALETTE[0][0];

/* Texto blanco o negro encima del color, según lo claro que sea */
function textOn(hex) {
  const n = parseInt(hex.slice(1), 16), r = n >> 16, g = (n >> 8) & 255, b = n & 255;
  const lin = (c) => { c /= 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
  const L = 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
  return L > 0.4 ? '#111114' : '#ffffff';
}

function applyTheme() {
  const root = document.documentElement;
  const t = db.settings.theme;
  if (t === 'auto') root.removeAttribute('data-theme');
  else root.setAttribute('data-theme', t);
  const accent = db.settings.accent || DEFAULT_ACCENT;
  root.style.setProperty('--accent', accent);
  root.style.setProperty('--accent-text', textOn(accent));
}

/* =========================================================
   Render principal
   ========================================================= */
function render() {
  if (ui.screen) {
    $app.innerHTML = { routine: renderRoutineEditor, workout: renderWorkout, summary: renderSummary, detail: renderDetail, exProgress: renderExProgress }[ui.screen.type]();
    $app.classList.add('no-tabbar');
    $tabbar.classList.add('hidden');
  } else {
    $app.innerHTML = { routines: renderRoutines, exercises: renderExercisesTab, history: renderHistory, progress: renderProgress, settings: renderSettings }[ui.tab]();
    $app.classList.remove('no-tabbar');
    $tabbar.classList.remove('hidden');
    $tabbar.innerHTML = renderTabbar();
  }
  renderSheet();
}

function renderTabbar() {
  const tabs = [
    ['routines', 'Rutinas', I.dumbbell],
    ['history', 'Historial', I.clock],
    ['progress', 'Progreso', I.chart],
    ['exercises', 'Ejercicios', I.list],
    ['settings', 'Ajustes', I.gear],
  ];
  return `<div class="inner">${tabs.map(([id, label, icon]) =>
    `<button data-action="tab" data-id="${id}" class="${ui.tab === id ? 'on' : ''}">${icon}<span>${label}</span></button>`).join('')}</div>`;
}

/* ---------- Rutinas ---------- */
function renderRoutines() {
  const head = `<div class="header"><h1>Rutinas</h1>
    ${db.routines.length ? `<button class="icon-btn" data-action="new-routine" aria-label="Nueva rutina">${I.plus}</button>` : ''}</div>`;

  if (!db.routines.length) {
    return head + `<div class="empty">
      <div class="big">${I.dumbbell}</div>
      <h2>Aún no tienes rutinas</h2>
      <p>Crea una rutina con los ejercicios que sueles hacer, por ejemplo “Pecho y tríceps”.</p>
      <button class="btn" data-action="new-routine">${I.plus} Crear mi primera rutina</button>
    </div>`;
  }

  return head + db.routines.map((r) => {
    const names = r.items.map((it) => exById(it.exerciseId)?.name).filter(Boolean);
    const sets = r.items.reduce((a, it) => a + it.sets, 0);
    const last = db.workouts.filter((w) => w.routineId === r.id).pop();
    return `<div class="card routine-card">
      <div class="rc-top">
        <div class="grow">
          <h3>${esc(r.name)}</h3>
          <div class="meta">${plural(r.items.length, 'ejercicio', 'ejercicios')} · ${plural(sets, 'serie', 'series')}${last ? ` · <span class="nowrap">última vez ${fmtDate(last.end)}</span>` : ''}</div>
        </div>
        <button class="link" data-action="edit-routine" data-id="${r.id}">Editar</button>
      </div>
      ${names.length ? `<div class="preview">${esc(names.join(', '))}</div>` : ''}
      <button class="btn mt-s" data-action="start-workout" data-id="${r.id}" ${r.items.length ? '' : 'disabled'}>${I.play} Empezar</button>
    </div>`;
  }).join('');
}

/* ---------- Editor de rutina ---------- */
function renderRoutineEditor() {
  const { draft, isNew } = ui.screen;
  const items = draft.items.map((it, i) => {
    const ex = exById(it.exerciseId);
    return `<div class="ex-item">
      <div class="top">
        <div class="num">${i + 1}</div>
        <div class="name">${esc(ex ? ex.name : 'Ejercicio eliminado')}</div>
      </div>
      <div class="controls">
        <div class="stepper">
          <button data-action="sets" data-i="${i}" data-d="-1" ${it.sets <= 1 ? 'disabled' : ''} aria-label="Menos series">−</button>
          <span>${plural(it.sets, 'serie', 'series')}</span>
          <button data-action="sets" data-i="${i}" data-d="1" ${it.sets >= 10 ? 'disabled' : ''} aria-label="Más series">+</button>
        </div>
        <div class="mini">
          <button data-action="move" data-i="${i}" data-d="-1" ${i === 0 ? 'disabled' : ''} aria-label="Subir">${I.up}</button>
          <button data-action="move" data-i="${i}" data-d="1" ${i === draft.items.length - 1 ? 'disabled' : ''} aria-label="Bajar">${I.down}</button>
          <button class="del" data-action="remove-item" data-i="${i}" aria-label="Quitar">${I.trash}</button>
        </div>
      </div>
    </div>`;
  }).join('');

  return `<div class="topbar">
      <div><button class="link" data-action="cancel-routine">Cancelar</button></div>
      <div class="title">${isNew ? 'Nueva rutina' : 'Editar rutina'}</div>
      <div class="right"><button class="link strong" data-action="save-routine">Guardar</button></div>
    </div>
    <input class="name-input" id="routine-name" placeholder="Nombre de la rutina" value="${esc(draft.name)}" maxlength="40" autocomplete="off">
    <div class="section-label">Ejercicios</div>
    ${draft.items.length ? `<div class="card">${items}</div>` : `<p class="muted center small">Todavía no hay ejercicios en esta rutina.</p>`}
    <button class="btn soft mt" data-action="open-picker">${I.plus} Añadir ejercicios</button>
    ${isNew ? '' : `<button class="btn danger-soft mt" data-action="delete-routine">Eliminar rutina</button>`}`;
}

/* ---------- Entreno en curso ---------- */
let liveBests = new Map(); // mejores marcas por ejercicio, para marcar récords mientras escribes
function renderWorkout() {
  const a = db.active;
  const { per } = analyze();
  liveBests = new Map([...per].map(([id, p]) => [id, p.best]));
  const cards = a.exercises.map((e, ei) => {
    const ex = exById(e.exerciseId);
    const last = lastPerformance(e.exerciseId);
    const best = liveBests.get(e.exerciseId);
    const bestTxt = best ? (best.maxKg ? `${fmtKg(best.maxKg)} kg` : `${best.maxReps} reps`) : '';
    const lastLine = last
      ? `<div class="last">Última vez (${fmtDate(last.date)}): ${setsText(last.sets)}</div>
         <div class="last">Tu récord: <b>${bestTxt}</b></div>
         ${last.note ? `<div class="last note-prev">“${esc(last.note)}”</div>` : ''}`
      : `<div class="last">Primera vez con este ejercicio</div>`;

    const rows = e.sets.map((s, si) => {
      const ph = last && last.sets[Math.min(si, last.sets.length - 1)];
      return `<div class="set-grid ${isLivePr(s, best) ? 'is-pr' : ''}">
        <span class="set-n">${si + 1}</span>
        <input class="set-input" data-ei="${ei}" data-si="${si}" data-f="kg" inputmode="decimal" value="${esc(s.kg)}" placeholder="${ph ? fmtKg(ph.kg) : '0'}" autocomplete="off">
        <input class="set-input" data-ei="${ei}" data-si="${si}" data-f="reps" inputmode="numeric" pattern="[0-9]*" value="${esc(s.reps)}" placeholder="${ph ? ph.reps : '0'}" autocomplete="off">
        <button class="set-del" data-action="del-set" data-ei="${ei}" data-si="${si}" aria-label="Borrar serie ${si + 1}">${I.trash}</button>
      </div>`;
    }).join('');

    const showNote = e.showNote || e.note;
    return `<div class="card wk-ex">
      <h3>${esc(ex ? ex.name : 'Ejercicio eliminado')}</h3>
      ${lastLine}
      ${e.sets.length ? `<div class="set-grid head"><span>Serie</span><span>Kg</span><span>Reps</span><span></span></div>${rows}`
        : `<p class="muted small" style="margin:12px 0 0">Sin series. Añade una si lo haces hoy.</p>`}
      <div class="wk-actions">
        <button class="link" data-action="add-set" data-ei="${ei}">+ Añadir serie</button>
        ${showNote ? '' : `<button class="link muted-link" data-action="show-note" data-ei="${ei}">${I.note} Nota</button>`}
      </div>
      ${showNote ? `<textarea class="note-input" data-ei="${ei}" rows="2" placeholder="Nota (p. ej. agarre cerrado, molestia en el hombro…)">${esc(e.note)}</textarea>` : ''}
    </div>`;
  }).join('');

  return `<div class="topbar">
      <div><button class="link danger" data-action="discard-workout">Descartar</button></div>
      <div class="title">${esc(a.name)}<div class="elapsed" id="elapsed">${fmtDuration(Date.now() - a.start)}</div></div>
      <div class="right"><button class="link strong" data-action="finish-workout">Terminar</button></div>
    </div>
    ${cards}
    <button class="btn mt" data-action="finish-workout">${I.done} Terminar entreno</button>`;
}

/* ---------- Resumen al terminar ---------- */
function renderSummary() {
  const { workout: w, rewards: r } = ui.screen;
  const party = r.prs.length || r.newAch.length || (r.levelUps || []).length;
  const confetti = party && ui.screen.celebrate ? confettiHtml() : '';
  ui.screen.celebrate = false; // el confeti solo una vez
  const ups = r.comps.filter((c) => c.dKg > 0 || (c.dKg === 0 && c.dReps > 0)).length;
  const sub = r.prs.length ? `Has superado ${plural(r.prs.length, 'marca', 'marcas')} hoy. ¡Sigue así!`
    : ups ? `Has mejorado en ${plural(ups, 'ejercicio', 'ejercicios')} respecto a la última vez.`
    : `${esc(w.name)} · ${fmtDate(w.end)}`;
  return `${confetti}<div class="summary-head">
      <div class="big ${party ? 'gold' : ''}">${party ? '🏆' : I.done}</div>
      <h1>${r.prs.length ? '¡Nuevo récord!' : '¡Entreno guardado!'}</h1>
      <p class="muted">${sub}</p>
    </div>
    ${statsHtml(w)}
    ${renderRewards(r)}
    <div class="section-label">Resumen</div>
    <div class="list">${w.exercises.map((e) => `<div class="row"><div class="grow">
        <div>${esc(exById(e.exerciseId)?.name || 'Ejercicio eliminado')}</div>
        <div class="sub">${setsText(e.sets)}</div>
        ${e.note ? `<div class="sub">“${esc(e.note)}”</div>` : ''}
      </div></div>`).join('')}</div>
    <button class="btn mt" data-action="close-summary">Hecho</button>`;
}

/* ---------- Pestaña Ejercicios ---------- */
function renderExercisesTab() {
  return `<div class="header"><h1>Ejercicios</h1>
      <button class="icon-btn" data-action="new-exercise" aria-label="Nuevo ejercicio">${I.plus}</button></div>
    <input class="search" id="ex-search" type="search" placeholder="Buscar ejercicio" value="${esc(ui.exSearch)}" autocomplete="off">
    <div id="ex-list">${renderExerciseGroups(ui.exSearch, 'edit')}</div>`;
}

/* Lista de ejercicios agrupada por músculo.
   mode 'edit' → tocar abre el formulario; mode 'pick' → tocar selecciona. */
function renderExerciseGroups(search, mode, selected) {
  const q = norm(search.trim());
  const groups = MUSCLES.map((m) => {
    const list = db.exercises
      .filter((e) => e.muscle === m && (!q || norm(e.name).includes(q)))
      .sort((a, b) => a.name.localeCompare(b.name, 'es'));
    if (!list.length) return '';
    return `<div class="section-label">${m}</div><div class="list">${list.map((e) => {
      if (mode === 'pick') {
        const on = selected.has(e.id);
        return `<button class="row" data-action="toggle-pick" data-id="${e.id}">
          <span class="grow">${esc(e.name)}</span>
          <span class="check ${on ? 'on' : ''}">${on ? I.check : ''}</span></button>`;
      }
      return `<button class="row" data-action="edit-exercise" data-id="${e.id}">
        <span class="grow">${esc(e.name)}</span>${e.custom ? '<span class="badge">Mío</span>' : ''}
        <span class="chev">${I.chev}</span></button>`;
    }).join('')}</div>`;
  }).join('');
  if (groups) return groups;
  return `<div class="empty"><p>No hay ningún ejercicio que se llame “${esc(search)}”.</p>
    <button class="btn soft" data-action="new-exercise" data-name="${esc(search)}">${I.plus} Crear “${esc(search)}”</button></div>`;
}

/* ---------- Historial (fase 3) ---------- */
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
const countSets = (w) => w.exercises.reduce((a, e) => a + e.sets.length, 0);
const volumeOf = (w) => w.exercises.reduce((a, e) => a + e.sets.reduce((b, s) => b + s.kg * s.reps, 0), 0);
const fmtMinutes = (ms) => { const m = Math.round(ms / 60000); if (m < 1) return '< 1 min'; return m < 60 ? `${m} min` : `${Math.floor(m / 60)} h ${m % 60} min`; };

function statsHtml(w) {
  return `<div class="stats">
    <div class="card stat"><b>${fmtDuration(w.end - w.start)}</b><span>Duración</span></div>
    <div class="card stat"><b>${countSets(w)}</b><span>Series</span></div>
    <div class="card stat"><b>${fmtKg(Math.round(volumeOf(w)))}</b><span>Kg totales</span></div>
  </div>`;
}

function renderHistory() {
  const head = `<div class="header"><h1>Historial</h1></div>`;
  if (!db.workouts.length) {
    return head + `<div class="empty"><div class="big">${I.clock}</div><h2>Aún no hay entrenos</h2>
      <p>Cuando termines tu primer entreno aparecerá aquí.</p></div>`;
  }

  // Filtro: una pastilla por cada rutina con entrenos (con su nombre más reciente)
  const routines = new Map();
  db.workouts.forEach((w) => routines.set(w.routineId, db.routines.find((r) => r.id === w.routineId)?.name || w.name));
  if (ui.historyFilter && !routines.has(ui.historyFilter)) ui.historyFilter = null;
  const chips = routines.size > 1 ? `<div class="filter">
      <button class="chip ${!ui.historyFilter ? 'on' : ''}" data-action="history-filter">Todas</button>
      ${[...routines].map(([id, name]) => `<button class="chip ${ui.historyFilter === id ? 'on' : ''}" data-action="history-filter" data-id="${id}">${esc(name)}</button>`).join('')}
    </div>` : '';

  // Lista agrupada por mes, del más reciente al más antiguo
  const list = db.workouts.filter((w) => !ui.historyFilter || w.routineId === ui.historyFilter).slice().reverse();
  let month = '', html = '';
  for (const w of list) {
    const m = cap(new Date(w.end).toLocaleDateString('es-ES', { month: 'long', year: 'numeric' }));
    if (m !== month) { html += `${month ? '</div>' : ''}<div class="section-label">${m}</div><div class="list">`; month = m; }
    const d = new Date(w.end);
    html += `<button class="row" data-action="open-workout" data-id="${w.id}">
      <div class="day"><b>${d.getDate()}</b><span>${d.toLocaleDateString('es-ES', { weekday: 'short' }).replace('.', '')}</span></div>
      <div class="grow">
        <div>${esc(w.name)}</div>
        <div class="sub">${plural(w.exercises.length, 'ejercicio', 'ejercicios')} · ${plural(countSets(w), 'serie', 'series')} · ${fmtMinutes(w.end - w.start)}</div>
      </div>
      <span class="chev">${I.chev}</span></button>`;
  }
  return head + chips + html + '</div>';
}

/* ---------- Detalle de un entreno pasado ---------- */
function renderDetail() {
  const w = ui.screen.workout;
  const d = new Date(w.end);
  const exercises = w.exercises.map((e) => `<div class="card wk-ex">
      <button class="ex-link" data-action="open-ex-progress" data-id="${e.exerciseId}">
        <h3>${esc(exById(e.exerciseId)?.name || 'Ejercicio eliminado')}</h3><span class="chev">${I.chev}</span></button>
      ${e.note ? `<div class="last note-prev">“${esc(e.note)}”</div>` : ''}
      <div class="set-grid ro head"><span>Serie</span><span>Kg</span><span>Reps</span></div>
      ${e.sets.map((s, i) => `<div class="set-grid ro">
        <span class="set-n">${i + 1}</span><span class="val">${s.kg ? fmtKg(s.kg) : '—'}</span><span class="val">${s.reps}</span></div>`).join('')}
    </div>`).join('');

  return `<div class="topbar">
      <div><button class="link back" data-action="close-detail">${I.back} Historial</button></div>
      <div class="title"></div><div></div>
    </div>
    <div class="detail-head">
      <h1>${esc(w.name)}</h1>
      <p class="muted">${cap(d.toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }))} · ${d.toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' })}</p>
    </div>
    ${statsHtml(w)}
    <div class="mt">${exercises}</div>
    <button class="btn" data-action="repeat-workout">${I.play} Repetir este entreno</button>
    <p class="muted small center" style="margin-top:8px">Empieza un entreno nuevo con estos mismos ejercicios y pesos.</p>`;
}

/* ---------- Ajustes ---------- */
function renderSettings() {
  const t = db.settings.theme;
  const accent = db.settings.accent || DEFAULT_ACCENT;
  const isCustom = !PALETTE.some(([hex]) => hex === accent);
  const opt = (v, label) => `<button data-action="theme" data-v="${v}" class="${t === v ? 'on' : ''}">${label}</button>`;
  return `<div class="header"><h1>Ajustes</h1></div>
    <div class="section-label">Apariencia</div>
    <div class="card" style="padding:12px">
      <div class="segmented">${opt('auto', 'Automático')}${opt('light', 'Claro')}${opt('dark', 'Oscuro')}</div>
      <p class="muted small" style="margin:10px 4px 2px">“Automático” sigue el modo claro u oscuro de tu iPhone.</p>
    </div>
    <div class="section-label">Mapa muscular</div>
    <div class="card" style="padding:12px">
      <div class="segmented two">
        <button data-action="body" data-v="male" class="${(db.settings.body || 'male') === 'male' ? 'on' : ''}">Hombre</button>
        <button data-action="body" data-v="female" class="${db.settings.body === 'female' ? 'on' : ''}">Mujer</button>
      </div>
      <p class="muted small" style="margin:10px 4px 2px">Cuerpo que se muestra en Progreso.</p>
    </div>
    <div class="section-label">Color</div>
    <div class="card" style="padding:16px">
      <div class="swatches">
        ${PALETTE.map(([hex, name]) => `<button class="swatch ${accent === hex ? 'on' : ''}" style="--c:${hex}" data-action="accent" data-v="${hex}" aria-label="${name}">${accent === hex ? I.check : ''}</button>`).join('')}
        <label class="swatch custom ${isCustom ? 'on' : ''}" style="${isCustom ? `--c:${accent}` : ''}" aria-label="Elegir otro color">
          ${isCustom ? I.check : I.plus}
          <input type="color" id="accent-custom" value="${accent}">
        </label>
      </div>
      <p class="muted small" style="margin:12px 2px 0">Toca el último círculo para elegir cualquier color.</p>
    </div>
    ${isStandalone() ? '' : `<div class="section-label">Instalar en el iPhone</div>
    <div class="card install">
      <ol>
        <li>Abre esta página en <b>Safari</b>.</li>
        <li>Toca el botón <b>Compartir</b> ${I.share} (abajo en el centro).</li>
        <li>Elige <b>“Añadir a pantalla de inicio”</b> y pulsa <b>Añadir</b>.</li>
      </ol>
      <p class="muted small">Tendrás la app con su icono, a pantalla completa y funcionando sin conexión.</p>
    </div>`}
    <div class="section-label">Copia de seguridad</div>
    <div class="list">
      <button class="row" data-action="export"><span class="grow">Guardar copia de seguridad<div class="sub">Crea un archivo con todos tus datos</div></span><span class="chev">${I.chev}</span></button>
      <label class="row"><span class="grow">Restaurar copia<div class="sub">Recupera tus datos desde un archivo</div></span><span class="chev">${I.chev}</span>
        <input type="file" id="import-file" accept=".json,application/json" hidden></label>
    </div>
    <p class="muted small" style="margin:8px 4px 0">${db.settings.lastBackup ? `Última copia: ${fmtDate(db.settings.lastBackup)}.` : 'Aún no has hecho ninguna copia.'} Tus datos se guardan solo en este móvil: haz una copia de vez en cuando (por ejemplo en iCloud Drive).</p>
    <div class="section-label">Datos</div>
    <div class="list"><button class="row danger-row" data-action="wipe"><span class="grow">Borrar todos los datos</span></button></div>
    <p class="muted small center" style="margin:28px 0 0">${db.workouts.length} entrenos · ${db.routines.length} rutinas · ${db.exercises.length} ejercicios</p>`;
}

/* ---------- Hojas (modales) ---------- */
function renderSheet() {
  const s = ui.sheet;
  if (!s) { $sheet.innerHTML = ''; return; }
  let body = '';

  if (s.type === 'picker') {
    const n = s.selected.size;
    body = `<div class="sheet-head">
        <div><button class="link" data-action="close-sheet">Cancelar</button></div>
        <div class="title">Añadir ejercicios</div>
        <div class="right"><button class="link strong" data-action="confirm-picker" ${n ? '' : 'disabled'}>Añadir${n ? ` (${n})` : ''}</button></div>
      </div>
      <input class="search" id="pick-search" type="search" placeholder="Buscar ejercicio" value="${esc(s.search)}" autocomplete="off">
      <div class="scroll" id="pick-list" style="margin-top:4px">${renderPickList()}</div>`;
  }

  if (s.type === 'exForm') {
    body = `<div class="sheet-head">
        <div><button class="link" data-action="${s.back ? 'back-to-picker' : 'close-sheet'}">Cancelar</button></div>
        <div class="title">${s.id ? 'Editar ejercicio' : 'Nuevo ejercicio'}</div>
        <div class="right"><button class="link strong" data-action="save-exercise">Guardar</button></div>
      </div>
      <div class="scroll">
        <input class="name-input" id="ex-name" placeholder="Nombre del ejercicio" value="${esc(s.name)}" maxlength="50" autocomplete="off">
        <div class="field-label">Grupo muscular</div>
        <div class="chips">${MUSCLES.map((m) =>
          `<button class="chip ${s.muscle === m ? 'on' : ''}" data-action="pick-muscle" data-m="${m}">${m}</button>`).join('')}</div>
        ${s.id ? `<button class="btn danger-soft mt" data-action="delete-exercise">Eliminar ejercicio</button>` : ''}
      </div>`;
  }

  // Si la hoja ya está abierta, solo cambiamos su contenido (sin repetir la animación de entrada).
  const existing = $sheet.querySelector('.sheet');
  if (existing) { existing.innerHTML = `<div class="grabber"></div>${body}`; return; }
  $sheet.innerHTML = `<div class="backdrop" data-action="close-sheet"></div>
    <div class="sheet" role="dialog"><div class="grabber"></div>${body}</div>`;
}

function renderPickList() {
  const s = ui.sheet;
  return renderExerciseGroups(s.search, 'pick', s.selected) +
    `<button class="btn soft mt" data-action="new-exercise-from-picker">${I.plus} Crear ejercicio nuevo</button>`;
}

/* =========================================================
   Acciones
   ========================================================= */

/* Empieza un entreno. exercises: [{ exerciseId, sets: [{kg, reps} | null] }] */
function startWorkout(routineId, name, exercises) {
  if (db.active && !confirm('Ya tienes un entreno sin terminar. ¿Descartarlo y empezar este?')) return;
  db.active = {
    id: uid(), routineId, name, start: Date.now(),
    exercises: exercises.map((e) => ({
      exerciseId: e.exerciseId,
      note: '',
      sets: e.sets.map((s) => (s ? { kg: s.kg ? fmtKg(s.kg) : '', reps: String(s.reps) } : { kg: '', reps: '' })),
    })),
  };
  save(); ui.screen = { type: 'workout' }; window.scrollTo(0, 0); render();
}
const actions = {
  tab(el) { ui.tab = el.dataset.id; window.scrollTo(0, 0); render(); },

  /* Rutinas */
  'new-routine'() {
    ui.screen = { type: 'routine', isNew: true, draft: { id: uid(), name: '', items: [] } };
    window.scrollTo(0, 0); render();
    setTimeout(() => document.getElementById('routine-name')?.focus(), 50);
  },
  'edit-routine'(el) {
    const r = db.routines.find((x) => x.id === el.dataset.id);
    ui.screen = { type: 'routine', isNew: false, draft: structuredClone(r) };
    window.scrollTo(0, 0); render();
  },
  'cancel-routine'() { ui.screen = null; render(); },
  'save-routine'() {
    const d = ui.screen.draft;
    d.name = d.name.trim();
    if (!d.name) {
      const input = document.getElementById('routine-name');
      input.focus(); input.placeholder = 'Ponle un nombre a la rutina';
      return;
    }
    const i = db.routines.findIndex((r) => r.id === d.id);
    if (i >= 0) db.routines[i] = d; else db.routines.push(d);
    save(); ui.screen = null; render();
  },
  'delete-routine'() {
    if (!confirm(`¿Eliminar la rutina “${ui.screen.draft.name}”?`)) return;
    db.routines = db.routines.filter((r) => r.id !== ui.screen.draft.id);
    save(); ui.screen = null; render();
  },
  sets(el) {
    const it = ui.screen.draft.items[+el.dataset.i];
    it.sets = Math.min(10, Math.max(1, it.sets + +el.dataset.d));
    render();
  },
  move(el) {
    const items = ui.screen.draft.items, i = +el.dataset.i, j = i + +el.dataset.d;
    [items[i], items[j]] = [items[j], items[i]];
    render();
  },
  'remove-item'(el) { ui.screen.draft.items.splice(+el.dataset.i, 1); render(); },

  /* Selector de ejercicios */
  'open-picker'() { ui.sheet = { type: 'picker', selected: new Set(), search: '' }; renderSheet(); },
  'toggle-pick'(el) {
    const sel = ui.sheet.selected, id = el.dataset.id;
    sel.has(id) ? sel.delete(id) : sel.add(id);
    const list = document.getElementById('pick-list'), top = list.scrollTop;
    renderSheet();
    document.getElementById('pick-list').scrollTop = top;
  },
  'confirm-picker'() {
    for (const id of ui.sheet.selected) ui.screen.draft.items.push({ exerciseId: id, sets: 3 });
    ui.sheet = null; render();
  },
  'new-exercise-from-picker'() {
    ui.sheet = { type: 'exForm', name: ui.sheet.search, muscle: null, back: ui.sheet };
    renderSheet();
    setTimeout(() => document.getElementById('ex-name')?.focus(), 50);
  },
  'back-to-picker'() { ui.sheet = ui.sheet.back; renderSheet(); },
  'close-sheet'() { ui.sheet = null; renderSheet(); },

  /* Ejercicios */
  'new-exercise'(el) {
    ui.sheet = { type: 'exForm', name: el.dataset.name || '', muscle: null };
    renderSheet();
    setTimeout(() => document.getElementById('ex-name')?.focus(), 50);
  },
  'edit-exercise'(el) {
    const e = exById(el.dataset.id);
    ui.sheet = { type: 'exForm', id: e.id, name: e.name, muscle: e.muscle };
    renderSheet();
  },
  'pick-muscle'(el) {
    ui.sheet.muscle = el.dataset.m;
    document.querySelectorAll('.chip').forEach((c) => c.classList.toggle('on', c.dataset.m === el.dataset.m));
  },
  'save-exercise'() {
    const s = ui.sheet;
    const name = s.name.trim();
    if (!name) { document.getElementById('ex-name').focus(); return; }
    if (!s.muscle) { alert('Elige el grupo muscular.'); return; }
    const dupe = db.exercises.find((e) => norm(e.name) === norm(name) && e.id !== s.id);
    if (dupe) { alert(`Ya existe un ejercicio llamado “${dupe.name}”.`); return; }

    if (s.id) {
      Object.assign(exById(s.id), { name, muscle: s.muscle });
    } else {
      const ex = { id: uid(), name, muscle: s.muscle, custom: true };
      db.exercises.push(ex);
      if (s.back) { s.back.selected.add(ex.id); s.back.search = ''; }
    }
    save();
    ui.sheet = s.back || null;
    render();
  },
  'delete-exercise'() {
    const ex = exById(ui.sheet.id);
    const used = db.routines.filter((r) => r.items.some((it) => it.exerciseId === ex.id));
    const msg = used.length
      ? `“${ex.name}” está en ${plural(used.length, 'rutina', 'rutinas')} (${used.map((r) => r.name).join(', ')}). Se quitará de ellas. ¿Eliminar?`
      : `¿Eliminar “${ex.name}”?`;
    if (!confirm(msg)) return;
    db.exercises = db.exercises.filter((e) => e.id !== ex.id);
    used.forEach((r) => { r.items = r.items.filter((it) => it.exerciseId !== ex.id); });
    save(); ui.sheet = null; render();
  },

  /* Entreno */
  'start-workout'(el) {
    const r = db.routines.find((x) => x.id === el.dataset.id);
    startWorkout(r.id, r.name, r.items.filter((it) => exById(it.exerciseId)).map((it) => {
      // Cada serie empieza con los valores de la última vez (si los hay)
      const last = lastPerformance(it.exerciseId);
      return {
        exerciseId: it.exerciseId,
        sets: Array.from({ length: it.sets }, (_, i) => last && last.sets[Math.min(i, last.sets.length - 1)]),
      };
    }));
  },
  'repeat-workout'() {
    const w = ui.screen.workout;
    startWorkout(w.routineId, w.name, w.exercises.filter((e) => exById(e.exerciseId)));
  },
  'open-workout'(el) {
    ui.screen = { type: 'detail', workout: db.workouts.find((w) => w.id === el.dataset.id) };
    window.scrollTo(0, 0); render();
  },
  'close-detail'() { ui.screen = null; render(); },
  'open-ex-progress'(el) {
    ui.screen = { type: 'exProgress', exerciseId: el.dataset.id, prev: ui.screen, prevScroll: window.scrollY };
    window.scrollTo(0, 0); render();
  },
  'close-ex-progress'() {
    const { prev, prevScroll } = ui.screen;
    ui.screen = prev; render(); window.scrollTo(0, prevScroll || 0);
  },
  metric(el) { ui.screen.metric = el.dataset.v; ui.screen.sel = undefined; render(); },
  'chart-sel'(el) { ui.screen.sel = +el.dataset.i; render(); },
  'history-filter'(el) { ui.historyFilter = el.dataset.id || null; render(); },
  'add-set'(el) {
    const sets = db.active.exercises[+el.dataset.ei].sets;
    const prev = sets[sets.length - 1];
    sets.push(prev ? { ...prev } : { kg: '', reps: '' });
    save(); render();
  },
  'del-set'(el) {
    db.active.exercises[+el.dataset.ei].sets.splice(+el.dataset.si, 1);
    save(); render();
  },
  'show-note'(el) {
    db.active.exercises[+el.dataset.ei].showNote = true;
    render();
    document.querySelector(`.note-input[data-ei="${el.dataset.ei}"]`)?.focus();
  },
  'discard-workout'() {
    if (!confirm('¿Descartar este entreno? No se guardará nada.')) return;
    db.active = null; save(); ui.screen = null; render();
  },
  'finish-workout'() {
    const a = db.active;
    let empty = 0;
    const exercises = a.exercises.map((e) => ({
      exerciseId: e.exerciseId,
      note: (e.note || '').trim(),
      sets: e.sets.map((s) => ({ kg: parseNum(s.kg), reps: Math.floor(parseNum(s.reps)) }))
        .filter((s) => s.reps > 0 || (empty++, false)),
    })).filter((e) => e.sets.length);

    if (!exercises.length) { alert('No has apuntado ninguna serie. Rellena al menos las repeticiones de una serie.'); return; }
    const msg = '¿Terminar el entreno?' + (empty ? `\n\n${plural(empty, 'serie sin repeticiones no se guardará', 'series sin repeticiones no se guardarán')}.` : '');
    if (!confirm(msg)) return;

    const w = { id: a.id, routineId: a.routineId, name: a.name, start: a.start, end: Date.now(), exercises };
    db.workouts.push(w);
    db.active = null;
    save();
    ui.screen = { type: 'summary', workout: w, rewards: rewardsFor(w), celebrate: true };
    window.scrollTo(0, 0); render();
  },
  'close-summary'() { ui.screen = null; ui.tab = 'routines'; render(); },

  /* Ajustes */
  theme(el) { db.settings.theme = el.dataset.v; save(); applyTheme(); render(); },
  async export() {
    const json = JSON.stringify({ app: 'titan', exportedAt: new Date().toISOString(), data: db }, null, 1);
    const name = `titan-copia-${new Date().toISOString().slice(0, 10)}.json`;
    const file = new File([json], name, { type: 'application/json' });
    try {
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        // En el iPhone abre el menú de compartir: “Guardar en Archivos”, AirDrop, correo…
        await navigator.share({ files: [file], title: 'Copia de seguridad TITAN' });
      } else {
        const a = document.createElement('a');
        a.href = URL.createObjectURL(file); a.download = name; a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 5000);
      }
      db.settings.lastBackup = Date.now(); save(); render();
    } catch (e) { /* el usuario canceló */ }
  },
  wipe() {
    if (!confirm('¿Borrar TODOS tus datos? Se perderán rutinas, entrenos y récords. Esto no se puede deshacer.')) return;
    if (!confirm('¿Seguro? Si quieres conservarlos, cancela y guarda antes una copia de seguridad.')) return;
    const keep = { theme: db.settings.theme, accent: db.settings.accent, body: db.settings.body };
    db = seed(); Object.assign(db.settings, keep); save();
    ui.tab = 'routines'; ui.screen = null; render();
  },
  'muscle-sel'(el) { ui.muscleSel = ui.muscleSel === el.dataset.m ? null : el.dataset.m; render(); },
  body(el) { db.settings.body = el.dataset.v; save(); render(); },
  accent(el) { db.settings.accent = el.dataset.v; save(); applyTheme(); render(); },
};

document.addEventListener('click', (ev) => {
  const el = ev.target.closest('[data-action]');
  if (!el || el.disabled) return;
  const fn = actions[el.dataset.action];
  if (fn) { ev.preventDefault(); fn(el); }
});

/* Campos de texto: se actualizan sin redibujar toda la pantalla (para no perder el foco) */
document.addEventListener('input', (ev) => {
  const t = ev.target;
  if (t.id === 'accent-custom') {
    // Mientras mueves el selector, el color cambia en directo
    db.settings.accent = t.value; save(); applyTheme();
  }
  if (t.id === 'routine-name') ui.screen.draft.name = t.value;
  if (t.classList.contains('set-input')) {
    const e = db.active.exercises[+t.dataset.ei], s = e.sets[+t.dataset.si];
    s[t.dataset.f] = t.value;
    save();
    t.closest('.set-grid').classList.toggle('is-pr', isLivePr(s, liveBests.get(e.exerciseId)));
  }
  if (t.classList.contains('note-input')) {
    db.active.exercises[+t.dataset.ei].note = t.value;
    save();
  }
  if (t.id === 'ex-name') ui.sheet.name = t.value;
  if (t.id === 'ex-search') {
    ui.exSearch = t.value;
    document.getElementById('ex-list').innerHTML = renderExerciseGroups(ui.exSearch, 'edit');
  }
  if (t.id === 'pick-search') {
    ui.sheet.search = t.value;
    document.getElementById('pick-list').innerHTML = renderPickList();
  }
});

/* Al cerrar el selector de color, se marca el círculo elegido */
document.addEventListener('change', async (ev) => {
  if (ev.target.id === 'accent-custom') render();
  if (ev.target.id === 'import-file') {
    const file = ev.target.files[0];
    ev.target.value = '';
    if (!file) return;
    try {
      const parsed = JSON.parse(await file.text());
      const data = parsed.data || parsed;
      if (!Array.isArray(data.exercises) || !Array.isArray(data.workouts) || !Array.isArray(data.routines)) throw new Error('formato');
      const msg = `Esta copia tiene ${plural(data.workouts.length, 'entreno', 'entrenos')} y ${plural(data.routines.length, 'rutina', 'rutinas')}`
        + `${parsed.exportedAt ? ` (del ${fmtDate(parsed.exportedAt)})` : ''}.\n\nSustituirá todos los datos actuales. ¿Continuar?`;
      if (!confirm(msg)) return;
      db = { ...seed(), ...data, settings: { ...seed().settings, ...data.settings } };
      save(); applyTheme(); ui.screen = db.active ? { type: 'workout' } : null; render();
      alert('Copia restaurada correctamente.');
    } catch (e) {
      alert('No se ha podido leer el archivo. Asegúrate de elegir una copia de seguridad de esta app.');
    }
  }
});

/* Enter en los nombres = guardar */
document.addEventListener('keydown', (ev) => {
  if (ev.key !== 'Enter') return;
  if (ev.target.id === 'ex-name') actions['save-exercise']();
  if (ev.target.id === 'routine-name') ev.target.blur();
});

/* Al tocar una casilla de peso/reps se selecciona su contenido para escribir encima */
document.addEventListener('focusin', (ev) => {
  if (ev.target.classList?.contains('set-input')) setTimeout(() => ev.target.select(), 0);
});

/* Cronómetro del entreno */
setInterval(() => {
  const el = document.getElementById('elapsed');
  if (el && db.active) el.textContent = fmtDuration(Date.now() - db.active.start);
}, 1000);

/* Si cerraste la app a mitad de entreno, vuelve a él */
if (db.active) ui.screen = { type: 'workout' };

/* Modo sin conexión e instalación */
function isStandalone() {
  return window.navigator.standalone === true || window.matchMedia('(display-mode: standalone)').matches;
}
if ('serviceWorker' in navigator && location.protocol === 'https:') {
  navigator.serviceWorker.register('./sw.js').catch(() => {});
}
// Pide al navegador que no borre los datos aunque falte espacio
if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});

applyTheme();
render();
