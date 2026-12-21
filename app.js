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

/* =========================================================
   Iconos
   ========================================================= */
const I = {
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
};

const $app = document.getElementById('app');
const $tabbar = document.getElementById('tabbar');
const $sheet = document.getElementById('sheet-root');

/* =========================================================
   Tema
   ========================================================= */
function applyTheme() {
  const t = db.settings.theme;
  if (t === 'auto') document.documentElement.removeAttribute('data-theme');
  else document.documentElement.setAttribute('data-theme', t);
}

/* =========================================================
   Render principal
   ========================================================= */
function render() {
  if (ui.screen) {
    $app.innerHTML = { routine: renderRoutineEditor }[ui.screen.type]();
    $app.classList.add('no-tabbar');
    $tabbar.classList.add('hidden');
  } else {
    $app.innerHTML = { routines: renderRoutines, exercises: renderExercisesTab, history: renderHistory, settings: renderSettings }[ui.tab]();
    $app.classList.remove('no-tabbar');
    $tabbar.classList.remove('hidden');
    $tabbar.innerHTML = renderTabbar();
  }
  renderSheet();
}

function renderTabbar() {
  const tabs = [
    ['routines', 'Rutinas', I.dumbbell],
    ['exercises', 'Ejercicios', I.list],
    ['history', 'Historial', I.clock],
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
    return `<button class="card routine-card" data-action="edit-routine" data-id="${r.id}">
      <h3>${esc(r.name)}</h3>
      <div class="meta">${plural(r.items.length, 'ejercicio', 'ejercicios')} · ${plural(sets, 'serie', 'series')}</div>
      ${names.length ? `<div class="preview">${esc(names.join(', '))}</div>` : ''}
    </button>`;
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
function renderHistory() {
  return `<div class="header"><h1>Historial</h1></div>
    <div class="empty"><div class="big">${I.clock}</div><h2>Próximamente</h2>
    <p>Aquí verás tus entrenos anteriores.</p></div>`;
}

/* ---------- Ajustes ---------- */
function renderSettings() {
  const t = db.settings.theme;
  const opt = (v, label) => `<button data-action="theme" data-v="${v}" class="${t === v ? 'on' : ''}">${label}</button>`;
  return `<div class="header"><h1>Ajustes</h1></div>
    <div class="section-label">Apariencia</div>
    <div class="card" style="padding:12px">
      <div class="segmented">${opt('auto', 'Automático')}${opt('light', 'Claro')}${opt('dark', 'Oscuro')}</div>
      <p class="muted small" style="margin:10px 4px 2px">“Automático” sigue el modo claro u oscuro de tu iPhone.</p>
    </div>`;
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

  /* Ajustes */
  theme(el) { db.settings.theme = el.dataset.v; save(); applyTheme(); render(); },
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
  if (t.id === 'routine-name') ui.screen.draft.name = t.value;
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

/* Enter en los nombres = guardar */
document.addEventListener('keydown', (ev) => {
  if (ev.key !== 'Enter') return;
  if (ev.target.id === 'ex-name') actions['save-exercise']();
  if (ev.target.id === 'routine-name') ev.target.blur();
});

applyTheme();
render();
