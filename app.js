// Steps 3-6: Learn by topic, two feedback modes, profiles (no password), My mistakes, Exam and Words.
// Questions are shown exactly as in the data.
const QS = window.QUESTIONS, EXPL = window.EXPLAIN || {}, WORDS = window.WORDS || [];
const TOPICS = [
  ['laws', 'Traffic laws'], ['signs', 'Traffic signs'], ['safety', 'Safety'], ['vehicle', 'Know your vehicle']
];
const LETTERS = 'ABCD';
const app = document.getElementById('app');
const esc = s => String(s).replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
const sessionName = () => S.title || topicName(S.topic);
const topicName = key => key === 'mistakes' ? 'My mistakes' : key === 'exam' ? 'Exam' : TOPICS.find(t => t[0] === key)[1];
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
    <a class="btn" href="#exam">${loadData().exam ? 'Exam – continue' : 'Exam'}</a>
    <a class="btn" href="#words">Words</a>`;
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
  app.innerHTML = `<div class="meta"><span>${esc(sessionName())} · ${S.i + 1} / ${S.qs.length}</span><span>#${q.id}</span></div>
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
  app.innerHTML = `<h1>${esc(sessionName())} – results</h1>
    <div class="card"><div class="score">${right} / ${answered.length}</div>
      <p style="text-align:center;margin:0">${answered.length ? Math.round(right / answered.length * 100) + '% correct' : 'No questions answered'}</p></div>
    ${t === 'mistakes' ? `<p style="text-align:center">Still in My mistakes: <b>${mistakeCount()}</b></p><a class="btn" href="#mistakes">${mistakeCount() ? 'Practise again' : 'Back'}</a><a class="btn sec" href="#home">Home</a>`
      : t === 'words' ? `<a class="btn" href="#words/${S.slug}">Back to the word</a><a class="btn sec" href="#words">Words</a>`
      : `<a class="btn" href="#learn/${t}">Study again</a><a class="btn sec" href="#learn">Topics</a>`}
    ${wrong.length ? `<h1>Mistakes (${wrong.length})</h1>${review}` : ''}`;
  window.scrollTo(0, 0);
}

// ---- Exam: 30 random class-B questions, 40 minutes, pass at 26. No feedback until the end. ----
const EXAM = {count: 30, minutes: 40, pass: 26};
let tick = null; // timer interval while an exam screen is open
let examPos = 0; // index of the question on screen (not stored: on resume we go to the first unanswered)

const examLeftMs = ex => ex.start + EXAM.minutes * 60000 - Date.now();
const mmss = ms => { const t = Math.max(0, Math.ceil(ms / 1000)); return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`; };

function examHome() {
  const d = loadData(), ex = d.exam, hist = d.examHistory || [];
  if (ex && examLeftMs(ex) <= 0) return examSubmit(true); // time ran out while away
  app.innerHTML = `<h1>Exam</h1>
    <div class="card">${EXAM.count} questions from all topics · ${EXAM.minutes} minutes · pass with ${EXAM.pass} correct.<br>
      No feedback until you finish. You can go back and change answers.</div>
    ${ex ? `<div class="card">An exam is in progress: ${Object.keys(ex.picks).length} / ${EXAM.count} answered, ${mmss(examLeftMs(ex))} left.</div>
      <button class="btn" id="resume">Continue exam</button><button class="btn sec" id="quit">Discard this exam</button>`
      : '<button class="btn" id="start">Start exam</button>'}
    ${hist.length ? `<h1>Previous exams</h1><div class="card">${hist.slice(-10).reverse().map(h =>
      `<div class="hist"><span>${new Date(h.at).toLocaleDateString()} ${new Date(h.at).toLocaleTimeString([], {hour: '2-digit', minute: '2-digit'})}</span>
       <b>${h.score} / ${h.total}</b><span class="${h.passed ? 'pass' : 'fail'}">${h.passed ? 'Passed' : 'Failed'}</span></div>`).join('')}</div>` : ''}
    <a class="btn sec" href="#home">Home</a>`;
  const on = (id, f) => { const b = document.getElementById(id); if (b) b.onclick = f; };
  on('start', () => {
    const d2 = loadData();
    d2.exam = {ids: shuffle(QS).slice(0, EXAM.count).map(q => q.id), picks: {}, start: Date.now()};
    saveData(d2); examPos = 0; examQuestion();
  });
  on('resume', () => { const e = loadData().exam; examPos = Math.max(0, e.ids.findIndex((_, i) => e.picks[i] === undefined)); examQuestion(); });
  on('quit', () => { if (!confirm('Discard this exam? It will not be saved in your history.')) return; const d2 = loadData(); delete d2.exam; saveData(d2); examHome(); });
}

function examQuestion() {
  const ex = loadData().exam;
  if (!ex) return examHome();
  if (examLeftMs(ex) <= 0) return examSubmit(true);
  const q = QS.find(x => x.id === ex.ids[examPos]), pick = ex.picks[examPos];
  const answered = Object.keys(ex.picks).length;
  app.innerHTML = `<div class="meta"><span>Exam · ${examPos + 1} / ${EXAM.count}</span><span class="timer" id="timer">⏱ ${mmss(examLeftMs(ex))}</span></div>
    <div class="dots">${ex.ids.map((_, i) => `<button class="dot ${ex.picks[i] !== undefined ? 'done' : ''} ${i === examPos ? 'cur' : ''}" data-go="${i}" aria-label="Question ${i + 1}">${i + 1}</button>`).join('')}</div>
    <div class="card">${q.image ? `<img class="qimg" src="${q.image}" alt="Question picture">` : ''}
      <p class="qtext">${esc(q.text)}</p>${q.options.map((t, k) =>
      `<button class="opt ${pick === k ? 'sel' : ''}" data-k="${k}"><b>${LETTERS[k]}.</b> ${esc(t)}</button>`).join('')}</div>
    <div class="nav2"><button class="btn sec ${examPos ? '' : 'off'}" id="prev">‹ Back</button>
      <button class="btn ${examPos + 1 < EXAM.count ? '' : 'off'}" id="next">Next ›</button></div>
    <button class="btn ${answered === EXAM.count ? '' : 'sec'}" id="submit">Finish exam (${answered} / ${EXAM.count} answered)</button>`;
  app.querySelectorAll('.opt').forEach(b => b.onclick = () => {
    const d = loadData(); if (!d.exam) return examHome();
    d.exam.picks[examPos] = +b.dataset.k; saveData(d); examQuestion();
  });
  const go = i => { examPos = i; examQuestion(); window.scrollTo(0, 0); };
  app.querySelectorAll('[data-go]').forEach(b => b.onclick = () => go(+b.dataset.go));
  document.getElementById('prev').onclick = () => { if (examPos) go(examPos - 1); };
  document.getElementById('next').onclick = () => { if (examPos + 1 < EXAM.count) go(examPos + 1); };
  document.getElementById('submit').onclick = () => {
    const left = EXAM.count - Object.keys(loadData().exam.picks).length;
    if (left && !confirm(`${left} question${left > 1 ? 's are' : ' is'} not answered and will count as wrong. Finish anyway?`)) return;
    examSubmit();
  };
  clearInterval(tick);
  tick = setInterval(() => {
    const e = loadData().exam;
    if (!e) return clearInterval(tick);
    const ms = examLeftMs(e), el = document.getElementById('timer');
    if (ms <= 0) { clearInterval(tick); examSubmit(true); return; }
    if (el) { el.textContent = '⏱ ' + mmss(ms); el.classList.toggle('low', ms < 5 * 60000); }
  }, 1000);
}

function examSubmit(timeUp) {
  clearInterval(tick);
  const d = loadData(), ex = d.exam;
  if (!ex) return examHome();
  delete d.exam; saveData(d); // save before record(), which reads and writes the same data
  const rows = ex.ids.map((id, i) => [QS.find(q => q.id === id), ex.picks[i]]);
  rows.forEach(([q, p]) => { if (p !== undefined) record(q, p); }); // wrong answers go to My mistakes
  const score = rows.filter(([q, p]) => p === q.answer).length, passed = score >= EXAM.pass;
  const used = Math.min(Date.now() - ex.start, EXAM.minutes * 60000);
  const d2 = loadData();
  d2.examHistory = (d2.examHistory || []).concat({at: Date.now(), score, total: EXAM.count, passed, secs: Math.round(used / 1000)}).slice(-50);
  saveData(d2);
  const missed = rows.filter(([q, p]) => p !== q.answer);
  app.innerHTML = `<h1>Exam results</h1>
    ${timeUp ? '<div class="card">⏱ Time is up. The exam was submitted automatically.</div>' : ''}
    <div class="card result ${passed ? 'pass' : 'fail'}"><div class="score">${score} / ${EXAM.count}</div>
      <p>${passed ? '✔ Passed' : '✘ Not passed'} · you need ${EXAM.pass} · time ${mmss(used)}</p></div>
    <a class="btn" href="#exam">New exam</a><a class="btn sec" href="#home">Home</a>
    ${missed.length ? `<h1>Review (${missed.length})</h1>` + missed.map(([q, p]) => `<div class="card">
      ${q.image ? `<img class="qimg" src="${q.image}" alt="Question picture">` : ''}
      <p class="qtext">#${q.id} ${esc(q.text)}</p>
      ${p === undefined ? '<div class="fb no">Not answered</div>' : `<div class="fb no">Your answer: ${LETTERS[p]}. ${esc(q.options[p])}</div>`}
      <div class="fb ok">Correct: ${LETTERS[q.answer]}. ${esc(q.options[q.answer])}</div>${explainBox(q)}</div>`).join('') : ''}`;
  window.scrollTo(0, 0);
}

// ---- Words: key terms found in the official questions (definitions are AI-written study aids) ----
const slug = t => t.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const wordRe = w => new RegExp(w.re, 'gi');
const wordQs = w => QS.filter(q => wordRe(w).test(q.text + ' ' + q.options.join(' ')));
let wordFilter = '';

function wordsScreen() {
  S = null;
  app.innerHTML = `<h1>Words</h1>
    <div class="card">Key terms from the official questions. Tap a word to see what it means and practise the questions that use it.</div>
    <input id="wsearch" placeholder="Search a word" value="${esc(wordFilter)}" autocomplete="off">
    <div class="card wlist" id="wlist"></div><a class="btn sec" href="#home">Home</a>`;
  const draw = () => {
    const f = wordFilter.trim().toLowerCase();
    const list = WORDS.filter(w => !f || w.term.toLowerCase().includes(f) || w.def.toLowerCase().includes(f));
    document.getElementById('wlist').innerHTML = list.length ? list.map(w =>
      `<a class="wrow" href="#words/${slug(w.term)}"><span>${esc(w.term)}</span><small>${w.n} questions</small></a>`).join('')
      : '<p>No word found.</p>';
  };
  const inp = document.getElementById('wsearch');
  inp.oninput = () => { wordFilter = inp.value; draw(); };
  draw();
}

function wordScreen(s) {
  S = null;
  const w = WORDS.find(x => slug(x.term) === s);
  if (!w) return wordsScreen();
  const qs = wordQs(w);
  const mark = t => esc(t).replace(wordRe(w), m => `<mark>${m}</mark>`);
  app.innerHTML = `<h1>${esc(w.term)}</h1>
    <div class="expl"><small class="ai">Study aid (written by AI, not official)</small><p>${esc(w.def)}</p></div>
    <button class="btn" id="wgo">Practise the ${qs.length} questions with this word</button>
    <h1>In the questions</h1>${qs.slice(0, 5).map(q => `<div class="card"><p class="qtext">#${q.id} ${mark(q.text)}</p>
      ${q.options.map((o, k) => `<div class="wopt ${k === q.answer ? 'ok' : ''}">${LETTERS[k]}. ${mark(o)}${k === q.answer ? ' ✔' : ''}</div>`).join('')}</div>`).join('')}
    ${qs.length > 5 ? `<p class="center">and ${qs.length - 5} more in the practice.</p>` : ''}
    <a class="btn sec" href="#words">All words</a>`;
  document.getElementById('wgo').onclick = () => {
    S = {topic: 'words', title: w.term, slug: s, mode: 'instant', qs: shuffle(qs), i: 0, picks: [], notes: [], locked: false};
    question();
  };
  window.scrollTo(0, 0);
}

function route() {
  clearInterval(tick);
  const [a, b] = (location.hash.slice(1) || 'home').split('/');
  if (!currentProfile()) return profilesScreen();
  if (a === 'profiles') profilesScreen();
  else if (a === 'mistakes') mistakesScreen();
  else if (a === 'exam') examHome();
  else if (a === 'words' && b) wordScreen(b);
  else if (a === 'words') wordsScreen();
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
