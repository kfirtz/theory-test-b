// Steps 3-4: Learn by topic, two feedback modes, profiles (no password) and My mistakes.
// Questions are shown exactly as in the data.
const QS = window.QUESTIONS, EXPL = window.EXPLAIN || {};
const TOPICS = [
  ['laws', 'Traffic laws'], ['signs', 'Traffic signs'], ['safety', 'Safety'], ['vehicle', 'Know your vehicle']
];
const LETTERS = 'ABCD';
const app = document.getElementById('app');
const esc = s => String(s).replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
const topicName = key => key === 'mistakes' ? 'My mistakes' : TOPICS.find(t => t[0] === key)[1];
const countOf = key => QS.filter(q => q.topic === key).length;

function shuffle(a) { // order of QUESTIONS only; answer options keep their official order
  a = a.slice();
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

// ---- storage: profiles + per-profile progress (localStorage, in-memory fallback) ----
const mem = {};
const store = {
  get(k) { try { return localStorage.getItem(k); } catch (e) { return mem[k] ?? null; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch (e) { mem[k] = v; } },
  del(k) { try { localStorage.removeItem(k); } catch (e) { delete mem[k]; } }
};
const readJSON = (k, d) => { try { const v = JSON.parse(store.get(k)); return v ?? d; } catch (e) { return d; } };
const profiles = () => readJSON('tt.profiles', []);
const currentId = () => store.get('tt.current');
const currentProfile = () => profiles().find(p => p.id === currentId()) || null;
const dataKey = () => 'tt.p.' + currentId();
const loadData = () => { const d = readJSON(dataKey(), {}); d.mistakes = d.mistakes || {}; return d; };
const saveData = d => store.set(dataKey(), JSON.stringify(d));
const mistakeIds = () => Object.keys(loadData().mistakes).map(Number).filter(id => QS.some(q => q.id === id));
const mistakeCount = () => mistakeIds().length;
const MISTAKE_GOAL = 3; // correct answers in a row needed to leave My mistakes

// Records one answer. Returns a short note for the feedback box.
function record(q, pick) {
  const d = loadData(), m = d.mistakes, id = q.id;
  let note = '';
  if (pick === q.answer) {
    if (m[id] !== undefined) {
      m[id]++;
      if (m[id] >= MISTAKE_GOAL) { delete m[id]; note = 'Removed from My mistakes – 3 correct in a row!'; }
      else note = `My mistakes: ${m[id]} / ${MISTAKE_GOAL} correct in a row`;
    }
  } else { note = m[id] === undefined ? 'Added to My mistakes' : `My mistakes: back to 0 / ${MISTAKE_GOAL}`; m[id] = 0; }
  saveData(d);
  return note;
}

let S = null; // session: {topic, mode:'instant'|'end', qs, i, picks:[], notes:[], locked:bool}

function home() {
  S = null;
  const n = mistakeCount(), p = currentProfile();
  app.innerHTML = `<h1>Israeli driving theory test</h1>
    <div class="card profile"><span>Profile: <b>${esc(p.name)}</b></span><a href="#profiles">Switch</a></div>
    <a class="btn" href="#learn">Learn</a>
    <a class="btn ${n ? '' : 'sec'}" href="#mistakes">My mistakes <small>(${n})</small></a>
    <a class="btn off">Exam (soon)</a><a class="btn off">Words (soon)</a>`;
}

function profilesScreen(msg) {
  S = null;
  const list = profiles(), cur = currentId();
  app.innerHTML = `<h1>${list.length ? 'Who is studying?' : 'Create your profile'}</h1>
    ${list.length ? '' : '<div class="card">No password needed. Each profile keeps its own progress on this device.</div>'}
    ${list.map(p => `<div class="prow"><button class="btn ${p.id === cur ? '' : 'sec'}" data-sel="${p.id}">${esc(p.name)}${p.id === cur ? ' ✓' : ''}</button>
      <button class="del" data-del="${p.id}" aria-label="Delete ${esc(p.name)}">🗑</button></div>`).join('')}
    <form class="card" id="newp"><label>New profile name<input id="pname" maxlength="20" autocomplete="off"></label>
      ${msg ? `<div class="fb no">${esc(msg)}</div>` : ''}<button class="btn" type="submit">Add profile</button></form>
    ${cur ? '<a class="btn sec" href="#home">Back</a>' : ''}`;
  app.querySelectorAll('[data-sel]').forEach(b => b.onclick = () => { store.set('tt.current', b.dataset.sel); location.hash = '#home'; route(); });
  app.querySelectorAll('[data-del]').forEach(b => b.onclick = () => {
    const p = profiles().find(x => x.id === b.dataset.del);
    if (!confirm(`Delete profile "${p.name}" and all its progress?`)) return;
    store.set('tt.profiles', JSON.stringify(profiles().filter(x => x.id !== p.id)));
    store.del('tt.p.' + p.id);
    if (currentId() === p.id) { const rest = profiles(); rest.length ? store.set('tt.current', rest[0].id) : store.del('tt.current'); }
    route();
  });
  document.getElementById('newp').onsubmit = e => {
    e.preventDefault();
    const name = document.getElementById('pname').value.trim().replace(/\s+/g, ' ');
    if (!name) return profilesScreen('Please type a name.');
    if (profiles().some(p => p.name.toLowerCase() === name.toLowerCase())) return profilesScreen('This name already exists.');
    const p = {id: Date.now().toString(36), name};
    store.set('tt.profiles', JSON.stringify(profiles().concat(p)));
    store.set('tt.current', p.id);
    location.hash = '#home'; route();
  };
}

function mistakesScreen() {
  S = null;
  const ids = mistakeIds(), n = ids.length;
  app.innerHTML = `<h1>My mistakes</h1>
    <div class="card">${n ? `<b>${n}</b> question${n > 1 ? 's' : ''} to practise.<br>A question leaves this list after ${MISTAKE_GOAL} correct answers in a row.`
      : 'No mistakes to practise. Great! Mistakes you make in Learn will appear here.'}</div>
    ${n ? '<button class="btn" id="go">Practise now</button>' : ''}<a class="btn sec" href="#home">Home</a>`;
  const go = document.getElementById('go');
  if (go) go.onclick = () => {
    S = {topic: 'mistakes', mode: 'instant', qs: shuffle(QS.filter(q => ids.includes(q.id))), i: 0, picks: [], notes: [], locked: false};
    question();
  };
}

function topics() {
  S = null;
  app.innerHTML = `<h1>Choose a topic</h1>` + TOPICS.map(([k, n]) =>
    `<a class="btn" href="#learn/${k}">${n} <small>(${countOf(k)})</small></a>`).join('') +
    `<a class="btn sec" href="#home">Home</a>`;
}

function modePick(topic) {
  S = null;
  app.innerHTML = `<h1>${topicName(topic)}</h1>
    <div class="card"><b>When do you want to know if an answer is right?</b></div>
    <button class="btn" data-m="instant">Right after each answer<br><small>Instant feedback</small></button>
    <button class="btn" data-m="end">Only at the end<br><small>Results shown when you finish</small></button>
    <a class="btn sec" href="#learn">Back</a>`;
  app.querySelectorAll('[data-m]').forEach(b => b.onclick = () => {
    S = {topic, mode: b.dataset.m, qs: shuffle(QS.filter(q => q.topic === topic)), i: 0, picks: [], notes: [], locked: false};
    question();
  });
}

function explainBox(q) {
  const e = EXPL[q.id];
  if (!e) return '';
  return `<div class="expl"><small class="ai">Study aid (written by AI, not official)</small>${e.why ? `<p><b>Why:</b> ${esc(e.why)}</p>` : ''}${e.tip ? `<p><b>Tip:</b> ${esc(e.tip)}</p>` : ''}</div>`;
}

function question() {
  const q = S.qs[S.i], pick = S.picks[S.i], instant = S.mode === 'instant';
  const showResult = instant && S.locked;
  const opts = q.options.map((t, k) => {
    let cls = '';
    if (showResult) cls = k === q.answer ? 'right' : (k === pick ? 'wrong' : '');
    else if (pick === k) cls = 'sel';
    return `<button class="opt ${cls}" data-k="${k}" ${showResult ? 'disabled' : ''}><b>${LETTERS[k]}.</b> ${esc(t)}</button>`;
  }).join('');
  const fb = !showResult ? '' : (pick === q.answer
    ? '<div class="fb ok">✔ Correct</div>'
    : `<div class="fb no">✘ Wrong. Correct answer: ${LETTERS[q.answer]}. ${esc(q.options[q.answer])}</div>`) + (S.notes[S.i] ? `<div class="note">${esc(S.notes[S.i])}</div>` : '') + explainBox(q);
  const last = S.i + 1 === S.qs.length;
  const canNext = instant ? S.locked : pick !== undefined;
  app.innerHTML = `<div class="meta"><span>${topicName(S.topic)} · ${S.i + 1} / ${S.qs.length}</span><span>#${q.id}</span></div>
    <div class="bar"><i style="width:${S.i / S.qs.length * 100}%"></i></div>
    <div class="card">${q.image ? `<img class="qimg" src="${q.image}" alt="Question picture">` : ''}
      <p class="qtext">${esc(q.text)}</p>${opts}${fb}</div>
    ${instant && !S.locked ? '' : `<button class="btn ${canNext ? '' : 'off'}" id="next">${last ? 'Finish' : 'Next'}</button>`}
    <button class="btn sec" id="stop">End session</button>`;
  app.querySelectorAll('.opt').forEach(b => b.onclick = () => {
    S.picks[S.i] = +b.dataset.k;
    if (instant) { S.locked = true; S.notes[S.i] = record(q, S.picks[S.i]); }
    question();
  });
  const n = document.getElementById('next');
  if (n) n.onclick = () => { if (!canNext) return; commit(); S.i++; S.locked = false; S.i >= S.qs.length ? results() : (question(), window.scrollTo(0, 0)); };
  document.getElementById('stop').onclick = () => {
    commit();
    if (!instant || S.locked) S.i++; // a question counts only once answered
    results();
  };
}

// End mode: an answer is final when the user moves on, so save it then (instant mode saves on tap).
function commit() {
  if (S.mode === 'end' && S.picks[S.i] !== undefined) record(S.qs[S.i], S.picks[S.i]);
}

function results() {
  const answered = S.qs.map((q, i) => [q, S.picks[i]]).filter(([, p]) => p !== undefined);
  const wrong = answered.filter(([q, p]) => p !== q.answer);
  const right = answered.length - wrong.length;
  const review = wrong.map(([q, p]) => `<div class="card">
      ${q.image ? `<img class="qimg" src="${q.image}" alt="Question picture">` : ''}
      <p class="qtext">#${q.id} ${esc(q.text)}</p>
      <div class="fb no">Your answer: ${LETTERS[p]}. ${esc(q.options[p])}</div>
      <div class="fb ok">Correct: ${LETTERS[q.answer]}. ${esc(q.options[q.answer])}</div>${explainBox(q)}</div>`).join('');
  const t = S.topic;
  app.innerHTML = `<h1>${topicName(t)} – results</h1>
    <div class="card"><div class="score">${right} / ${answered.length}</div>
      <p style="text-align:center;margin:0">${answered.length ? Math.round(right / answered.length * 100) + '% correct' : 'No questions answered'}</p></div>
    ${t === 'mistakes' ? `<p style="text-align:center">Still in My mistakes: <b>${mistakeCount()}</b></p><a class="btn" href="#mistakes">${mistakeCount() ? 'Practise again' : 'Back'}</a><a class="btn sec" href="#home">Home</a>`
      : `<a class="btn" href="#learn/${t}">Study again</a><a class="btn sec" href="#learn">Topics</a>`}
    ${wrong.length ? `<h1>Mistakes (${wrong.length})</h1>${review}` : ''}`;
  window.scrollTo(0, 0);
}

function route() {
  const [a, b] = (location.hash.slice(1) || 'home').split('/');
  if (!currentProfile()) return profilesScreen();
  if (a === 'profiles') profilesScreen();
  else if (a === 'mistakes') mistakesScreen();
  else if (a === 'learn' && b && TOPICS.some(t => t[0] === b)) modePick(b);
  else if (a === 'learn') topics();
  else home();
}
window.addEventListener('hashchange', route);
document.addEventListener('click', e => {
  const a = e.target.closest('a[href^="#"]');
  if (a && a.getAttribute('href') === location.hash) { e.preventDefault(); route(); }
});
route();
