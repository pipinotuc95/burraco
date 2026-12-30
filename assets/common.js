/* =========================================================
   Burraco & Tressette – funzioni comuni
   (storage, giochi, header, utility, statistiche)
   ========================================================= */
const STORAGE_KEY = 'burraco_partite_v1';
const GAME_KEY = 'burraco_gioco';

/* ---------- configurazione dei giochi ---------- */
const GAMES = {
  burraco: {
    id: 'burraco', nome: 'Burraco', sotto: 'Segnapunti & statistiche del tavolo',
    obiettivo: 2005, step: 5, mano: 'smazzata', mani: 'Smazzate',
    extra: [
      { key: 'puliti', label: 'Burraci puliti', short: 'B. puliti' },
      { key: 'sporchi', label: 'Burraci sporchi', short: 'B. sporchi' }
    ],
    chiusura: { label: "Chi ha chiuso l'ultima smazzata", stat: 'Chiusure', tag: 'chiusura' },
    hint: 'Aggiungi i punti di ogni smazzata: il totale si calcola da solo.'
  },
  tressette: {
    id: 'tressette', nome: 'Tressette', sotto: 'Il 37 · segnapunti & statistiche',
    obiettivo: 31, step: 1, mano: 'mano', mani: 'Mani',
    extra: [
      { key: 'napoletane', label: 'Napoletane', short: 'Napoletane' },
      { key: 'cappotti', label: 'Cappotti', short: 'Cappotti' }
    ],
    chiusura: { label: 'Chi si è chiamato fuori', stat: 'Chiamate fuori', tag: 'chiamata fuori' },
    hint: 'Ogni mano vale 11 punti (assi, figure, 2, 3 e ultima presa) più eventuali accuse: inserisci i punti di ciascuna mano.'
  }
};
function currentGameId() {
  const q = new URLSearchParams(location.search).get('gioco');
  if (q && GAMES[q]) return q;
  try { const v = localStorage.getItem(GAME_KEY); if (GAMES[v]) return v; } catch (e) { }
  return 'burraco';
}
const GAME = GAMES[currentGameId()];
try { localStorage.setItem(GAME_KEY, GAME.id); } catch (e) { }
const gameOf = g => (g && GAMES[g.gioco]) ? g.gioco : 'burraco';

const Store = {
  all() {
    try { return JSON.parse(localStorage.getItem(STORAGE_KEY)) || []; }
    catch (e) { return []; }
  },
  /** solo le partite del gioco selezionato */
  games() { return this.all().filter(g => gameOf(g) === GAME.id); },
  save(list) { localStorage.setItem(STORAGE_KEY, JSON.stringify(list)); },
  get(id) { return this.all().find(g => g.id === id); },
  upsert(game) {
    const list = this.all();
    const i = list.findIndex(g => g.id === game.id);
    if (i >= 0) list[i] = game; else list.push(game);
    this.save(list);
  },
  remove(id) { this.save(this.all().filter(g => g.id !== id)); }
};

/* ---------- utility ---------- */
const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const norm = s => String(s || '').trim().toLowerCase();
const num = v => { const n = parseInt(v, 10); return isNaN(n) ? 0 : n; };
const fmt = n => (Math.round(n) || 0).toLocaleString('it-IT');
const fmt1 = n => (isFinite(n) ? n : 0).toLocaleString('it-IT', { maximumFractionDigits: 1 });
const pct = (a, b) => b ? Math.round((a / b) * 100) : 0;
const today = () => new Date().toISOString().slice(0, 10);
const fmtDate = d => {
  if (!d) return '';
  const [y, m, g] = d.split('-');
  return `${g}/${m}/${y}`;
};

function teamPlayers(arr) { return (arr || []).map(s => String(s || '').trim()).filter(Boolean); }
function teamName(arr) { return teamPlayers(arr).join(' & ') || '—'; }
function teamKey(arr) { return teamPlayers(arr).map(norm).sort().join('|'); }

/** Esito della partita: 'A', 'B' o 'X' (pareggio) */
function winner(g) {
  if (g.puntiA > g.puntiB) return 'A';
  if (g.puntiB > g.puntiA) return 'B';
  return 'X';
}

/** Dati di un lato (A o B) di una partita, dal punto di vista di quel lato */
function side(g, s) {
  const other = s === 'A' ? 'B' : 'A';
  const w = winner(g);
  return {
    game: g, s,
    players: teamPlayers(s === 'A' ? g.a : g.b),
    opponents: teamPlayers(s === 'A' ? g.b : g.a),
    punti: s === 'A' ? g.puntiA : g.puntiB,
    avv: s === 'A' ? g.puntiB : g.puntiA,
    extra: Object.fromEntries(GAMES[gameOf(g)].extra.map(e => [e.key, num(g[e.key + s])])),
    chiusura: g.chiusura === s,
    esito: w === 'X' ? 'N' : (w === s ? 'V' : 'P'),
    other
  };
}

/** Testo breve con i dati extra di un lato (es. "2 puliti · 1 sporchi · chiusura") */
function extraText(g, s) {
  const cfg = GAMES[gameOf(g)];
  const parts = cfg.extra.map(e => `${num(g[e.key + s])} ${e.label.toLowerCase().replace('burraci ', '')}`);
  if (g.chiusura === s) parts.push(cfg.chiusura.tag);
  return parts.join(' · ');
}

/** Elenco di tutti i giocatori del gioco corrente (nome con la grafia più recente) */
function allPlayers(list = Store.games()) {
  const map = new Map();
  list.forEach(g => [...teamPlayers(g.a), ...teamPlayers(g.b)].forEach(p => map.set(norm(p), p)));
  return [...map.values()].sort((a, b) => a.localeCompare(b, 'it'));
}

function sortByDate(list, desc = true) {
  return [...list].sort((x, y) => {
    const c = (x.data || '').localeCompare(y.data || '') || (x.creato || 0) - (y.creato || 0);
    return desc ? -c : c;
  });
}

/** Statistiche aggregate per una serie di "lati" */
function newAgg(label) {
  const a = { label, g: 0, v: 0, p: 0, n: 0, pf: 0, ps: 0, extraTot: 0, chiusure: 0, max: -Infinity, forma: [] };
  GAME.extra.forEach(e => a[e.key] = 0);
  return a;
}
function addToAgg(a, sd) {
  a.g++; a[sd.esito === 'V' ? 'v' : sd.esito === 'P' ? 'p' : 'n']++;
  a.pf += sd.punti; a.ps += sd.avv;
  GAME.extra.forEach(e => { const v = sd.extra[e.key] || 0; a[e.key] += v; a.extraTot += v; });
  if (sd.chiusura) a.chiusure++;
  a.max = Math.max(a.max, sd.punti);
  a.forma.push(sd.esito);
}
function finalizeAgg(a) {
  a.winPct = pct(a.v, a.g);
  a.media = a.g ? a.pf / a.g : 0;
  a.diff = a.g ? (a.pf - a.ps) / a.g : 0;
  if (a.max === -Infinity) a.max = 0;
  a.forma = a.forma.slice(-5);
  // serie in corso
  let s = 0, t = null;
  for (let i = a.forma.length - 1; i >= 0; i--) {
    if (t === null) t = a.forma[i];
    if (a.forma[i] === t) s++; else break;
  }
  a.serie = t ? `${s}${t}` : '';
  return a;
}

function statsByPlayer(list = Store.games()) {
  const m = new Map();
  sortByDate(list, false).forEach(g => ['A', 'B'].forEach(s => {
    const sd = side(g, s);
    sd.players.forEach(p => {
      const k = norm(p);
      if (!m.has(k)) m.set(k, newAgg(p));
      m.get(k).label = p;
      addToAgg(m.get(k), sd);
    });
  }));
  return [...m.values()].map(finalizeAgg);
}

function statsByTeam(list = Store.games()) {
  const m = new Map();
  sortByDate(list, false).forEach(g => ['A', 'B'].forEach(s => {
    const sd = side(g, s);
    const k = teamKey(sd.players);
    if (!k) return;
    if (!m.has(k)) m.set(k, newAgg(teamName(sd.players)));
    addToAgg(m.get(k), sd);
  }));
  return [...m.values()].map(finalizeAgg);
}

/* ---------- grafica carte ---------- */
const SUITS = { h: '♥', d: '♦', s: '♠', c: '♣' };
/* semi napoletani (denari, coppe, spade, bastoni) in SVG */
const ITA = {
  den: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="10" fill="#e0b443" stroke="#8a6413" stroke-width="1.4"/><circle cx="12" cy="12" r="6" fill="none" stroke="#8a6413" stroke-width="1.2"/><circle cx="12" cy="12" r="2.2" fill="#c62828"/></svg>',
  cop: '<svg viewBox="0 0 24 24"><path d="M4.5 3.5h15c0 5.5-3.2 9-7.5 9s-7.5-3.5-7.5-9z" fill="#c62828" stroke="#7a1616" stroke-width="1.2"/><path d="M6 5h12" stroke="#e0b443" stroke-width="1.4"/><rect x="11" y="12.5" width="2" height="5" fill="#e0b443"/><ellipse cx="12" cy="19.5" rx="5.5" ry="2" fill="#e0b443" stroke="#8a6413" stroke-width="1"/></svg>',
  spa: '<svg viewBox="0 0 24 24"><path d="M12 1.5l2.2 3.2V15H9.8V4.7z" fill="#9fb7d6" stroke="#3d5a80" stroke-width="1"/><rect x="6.5" y="15" width="11" height="2.2" rx="1" fill="#e0b443" stroke="#8a6413" stroke-width=".8"/><rect x="11" y="17.2" width="2" height="3.8" fill="#6d4c2b"/><circle cx="12" cy="21.8" r="1.4" fill="#e0b443"/></svg>',
  bas: '<svg viewBox="0 0 24 24"><g transform="rotate(-28 12 12)"><path d="M9.6 2.5h4.8l-.8 19h-3.2z" fill="#4e8a3a" stroke="#244d18" stroke-width="1.1"/><circle cx="11.2" cy="7" r="1" fill="#244d18"/><circle cx="13" cy="11" r="1" fill="#244d18"/><circle cx="11.3" cy="15" r="1" fill="#244d18"/></g></svg>'
};
function cardHTML(rank, suit) {
  if (ITA[suit]) {
    return `<div class="card ita"><span class="c-tl">${rank}${ITA[suit]}</span><div class="c-mid">${ITA[suit]}</div><span class="c-br">${rank}${ITA[suit]}</span></div>`;
  }
  if (rank === 'J*') {
    return `<div class="card joker"><span class="c-tl red">★</span><div class="c-mid"><span>JOLLY</span></div><span class="c-br">★</span></div>`;
  }
  if (rank === 'back') return `<div class="card back ${GAME.id === 'tressette' ? 'ita' : ''}"></div>`;
  const sym = SUITS[suit];
  const col = (suit === 'h' || suit === 'd') ? 'red' : 'black';
  return `<div class="card ${col}"><span class="c-tl">${rank}<br>${sym}</span><div class="c-mid">${sym}</div><span class="c-br">${rank}<br>${sym}</span></div>`;
}

function formDots(arr) {
  return `<span class="form-dots">${arr.map(e => `<span class="dot ${e}" title="${e === 'V' ? 'Vittoria' : e === 'P' ? 'Sconfitta' : 'Pareggio'}">${e}</span>`).join('')}</span>`;
}

/* ---------- header / nav ---------- */
const PAGES = [
  { id: 'nuova', href: 'index.html', label: 'Nuova partita', suit: '♥', red: true },
  { id: 'statistiche', href: 'statistiche.html', label: 'Statistiche', suit: '♠' },
  { id: 'partite', href: 'partite.html', label: 'Partite', suit: '♦', red: true },
  { id: 'tavoli', href: 'tavoli.html', label: 'Tavoli', suit: '♣' }
];

function renderHeader() {
  const el = document.getElementById('site-header');
  if (!el) return;
  const active = document.body.dataset.page;
  const pg = PAGES.find(p => p.id === active);
  document.title = `${GAME.nome} · ${pg ? pg.label : ''}`;
  const fan = GAME.id === 'tressette'
    ? cardHTML('3', 'cop') + cardHTML('2', 'spa') + cardHTML('A', 'den') + cardHTML('R', 'bas')
    : cardHTML('A', 'h') + cardHTML('K', 's') + cardHTML('J*') + cardHTML('2', 'c');
  el.className = 'site-header';
  el.innerHTML = `
    <div class="header-inner">
      <div class="brand">
        <div class="fan">${fan}</div>
        <div class="brand-title"><h1>${GAME.nome}</h1><small>${esc(GAME.sotto)}</small><br>
          <span class="game-switch" role="group" aria-label="Scegli il gioco">
            <button type="button" data-g="burraco" class="${GAME.id === 'burraco' ? 'on' : ''}">♠ Burraco</button>
            <button type="button" data-g="tressette" class="${GAME.id === 'tressette' ? 'on' : ''}">${ITA.den} Tressette</button>
          </span>
        </div>
      </div>
      <nav class="nav">
        ${PAGES.map(p => `<a href="${p.href}" class="${p.id === active ? 'active' : ''}"><span class="suit ${p.red ? 'red' : 'black'}">${p.suit}</span>${p.label}</a>`).join('')}
      </nav>
    </div>`;
  $$('.game-switch button', el).forEach(b => b.onclick = () => {
    try { localStorage.setItem(GAME_KEY, b.dataset.g); } catch (e) { }
    location.href = location.pathname; // ricarica senza parametri (modifica/tavolo)
  });
  const f = document.createElement('footer');
  f.innerHTML = '♥ ♠ ♦ ♣ &nbsp;·&nbsp; I dati sono salvati nel browser di questo dispositivo. Usa “Esporta” nella pagina Partite per fare un backup.';
  document.body.appendChild(f);
}

function toast(msg) {
  let t = $('.toast');
  if (!t) { t = document.createElement('div'); t.className = 'toast'; document.body.appendChild(t); }
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(t._h);
  t._h = setTimeout(() => t.classList.remove('show'), 2400);
}

/** Tabella ordinabile: cols = [{key, label, num, render}] */
function sortableTable(container, rows, cols, initialKey, initialDesc = true) {
  let key = initialKey, desc = initialDesc;
  function draw() {
    const sorted = [...rows].sort((x, y) => {
      const a = x[key], b = y[key];
      const c = typeof a === 'string' ? a.localeCompare(b, 'it') : a - b;
      return desc ? -c : c;
    });
    container.innerHTML = `<div class="table-wrap"><table>
      <thead><tr><th>#</th>${cols.map(c => `<th data-k="${c.key}" class="${c.sortable === false ? '' : 'sortable'} ${c.num ? 'num' : ''} ${c.key === key ? 'sorted' + (desc ? '' : ' asc') : ''}" title="${esc(c.title || '')}">${c.label}</th>`).join('')}</tr></thead>
      <tbody>${sorted.map((r, i) => `<tr class="${i === 0 ? 'top1' : ''}"><td class="rank">${i === 0 ? '♛' : i + 1}</td>${cols.map(c => `<td class="${c.num ? 'num' : ''}">${c.render ? c.render(r) : esc(r[c.key])}</td>`).join('')}</tr>`).join('')}</tbody>
    </table></div>`;
    $$('th.sortable', container).forEach(th => th.onclick = () => {
      const k = th.dataset.k;
      if (k === key) desc = !desc; else { key = k; desc = true; }
      draw();
    });
  }
  draw();
}

function emptyState(msg, link = true) {
  const mid = GAME.id === 'tressette' ? cardHTML('3', 'den') : cardHTML('J*');
  return `<div class="empty"><div class="cards">${cardHTML('back')}${mid}${cardHTML('back')}</div>
    <p>${msg}</p>${link ? '<a class="btn gold" href="index.html">♥ Inserisci una partita</a>' : ''}</div>`;
}

document.body.dataset.gioco = GAME.id;
document.addEventListener('DOMContentLoaded', renderHeader);
