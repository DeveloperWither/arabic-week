// ================= state =================
const $ = s => document.querySelector(s);
const app = $('#app');
const LOCAL = ['localhost','127.0.0.1'].includes(location.hostname);
const DEF = {dialect:'fus', passed:{}, best:{}, xp:0, streak:0, last:'', cards:{}, custom:[]};
let S = Object.assign({}, DEF, JSON.parse(localStorage.getItem('arabicWeek') || '{}'));
// old saves used day numbers 0..6
const OLD = ['l1','l2','d3','d4','d5','d6','d7'];
for (const k of Object.keys(S.passed)) if (/^\d+$/.test(k)){ S.passed[OLD[k]] = true; S.best[OLD[k]] = S.best[k]; delete S.passed[k]; delete S.best[k]; }
if (!TRACKS[S.dialect]) S.dialect = 'fus';

const save = () => { localStorage.setItem('arabicWeek', JSON.stringify(S)); $('#xp').textContent = S.xp; $('#streak').textContent = S.streak; };
const today = () => new Date().toISOString().slice(0,10);
function addXP(n){
  S.xp += n;
  const t = today();
  if (S.last !== t){
    const y = new Date(Date.now()-864e5).toISOString().slice(0,10);
    S.streak = S.last === y ? S.streak+1 : 1; S.last = t;
  }
  save();
}
const shuffle = a => { a = a.slice(); for (let i=a.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]];} return a; };
const esc = s => String(s).replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const js = s => esc(s).replace(/\\/g,'\\\\').replace(/'/g,"\\'");

// ================= sound =================
let audio = new Audio(), AUDIO_SET = new Set();
fetch('audio/list.json').then(r => r.json()).then(a => AUDIO_SET = new Set(a)).catch(() => {});
function fnv(str){ let h = 0x811c9dc5; for (const b of new TextEncoder().encode(str)){ h ^= b; h = Math.imul(h, 0x01000193) >>> 0; } return h.toString(16).padStart(8,'0'); }
function synth(text, lang){
  if (!window.speechSynthesis) return;
  const u = new SpeechSynthesisUtterance(text); u.lang = lang === 'en' ? 'en-US' : (lang === 'eg' ? 'ar-EG' : 'ar-SA');
  speechSynthesis.cancel(); speechSynthesis.speak(u);
}
function playSrc(src, onFail){
  audio.pause();
  audio = new Audio(src);
  audio.onerror = onFail;
  audio.play().catch(e => { if (e.name !== 'AbortError') onFail(); });
  return audio;
}
function speak(text, lang='ar'){
  const h = fnv(lang + '|' + text);
  let src = null;
  if (AUDIO_SET.has(h)) src = `audio/${h}.mp3`;
  else if (LOCAL) src = `/api/tts?lang=${lang}&q=${encodeURIComponent(text)}`;
  else if (lang !== 'en') src = `https://translate.google.com/translate_tts?ie=UTF-8&client=tw-ob&tl=ar&q=${encodeURIComponent(text.slice(0,190))}`;
  if (src) playSrc(src, () => synth(text, lang)); else synth(text, lang);
}
// Quran recitation (Mishary Alafasy)
function playAyah(n){ playSrc(AYAH(n), () => {}); }
function playSurah(list){
  let i = 0;
  const next = () => { if (i >= list.length) return; const a = playSrc(AYAH(list[i++]), () => {}); a.onended = next; };
  next();
}

// ================= items =================
const track = () => TRACKS[S.dialect];
const isEg = () => S.dialect === 'eg';
const VLANG = () => isEg() ? 'eg' : 'ar';
const letterItem = L => ({key:'L'+L.ar, kind:'letter', ar:L.ar, tr:L.name,
  en: isEg() && LETTER_EG[L.ar] ? LETTER_EG[L.ar] : L.snd, say:L.n, lang:'ar', ex:L});
function wordItem(w, lesson){
  if (lesson.egTip !== undefined){ // everyday lessons have Fusha + Egyptian
    const [eg, egTr] = EG[w.ar] || [w.ar, w.tr];
    const main = isEg() ? {ar:eg, tr:egTr} : {ar:w.ar, tr:w.tr};
    const other = isEg() ? {ar:w.ar, tr:w.tr, name:'Fusha'} : {ar:eg, tr:egTr, name:'Egyptian'};
    return {key:w.ar, kind:'word', ...main, en:w.en, say:main.ar, lang:VLANG(), alt: other.ar !== main.ar ? other : null};
  }
  const qt = lesson.harakat ? ['read','hear','read'] : ['ar2en','en2ar','listen','read'];
  return {key:w.ar, kind:'word', ar:w.ar, tr:w.tr, en:w.en, say:w.ar, lang:'ar', qtypes:qt};
}
function soundItems(){
  const out = [];
  HK_GRID.slice(0,4).forEach(([L,b]) => HK_VOWELS.forEach(([v,s]) => out.push({ar:L+v, tr:b+s})));
  HK_GRID.slice(4,6).forEach(([L,b]) => HK_LONG.forEach(([v,s]) => out.push({ar:L+v, tr:b+s})));
  return out.map(x => ({key:'S'+x.ar, kind:'sound', ar:x.ar, tr:x.tr, en:x.tr, say:x.ar, lang:'ar'}));
}
function lessonItems(id){
  const l = LESSONS[id], out = [];
  if (l.letters) LETTERS.slice(l.letters[0], l.letters[1]).forEach(L => out.push(letterItem(L)));
  if (l.harakat) out.push(...soundItems());
  l.words.forEach(w => out.push(wordItem(w, l)));
  return out;
}
const pathItems = (from, to) => track().path.slice(from, to+1).flatMap(lessonItems);
const allItems = () => [...Object.keys(LESSONS).flatMap(lessonItems),
  ...S.custom.map(c => ({...c, kind:'word', say:c.ar, lang:c.lang || 'ar'}))];
const findItem = key => allItems().find(x => x.key === key);
const unlocked = k => k === 0 || !!S.passed[track().path[k-1]];
const nextIndex = () => { const p = track().path, k = p.findIndex(id => !S.passed[id]); return k < 0 ? -1 : k; };

// ================= tabs =================
let tab = 'home';
document.querySelectorAll('nav button').forEach(b => b.onclick = () => go(b.dataset.tab));
function go(t){
  tab = t; Q = null;
  document.querySelectorAll('nav button').forEach(b => b.classList.toggle('on', b.dataset.tab === t));
  ({home, translate, review, letters})[t]();
  window.scrollTo(0,0);
}

// ================= home =================
function home(){
  const T = track(), p = T.path, done = p.filter(id => S.passed[id]).length;
  const k = nextIndex(), fresh = !Object.keys(S.passed).length;
  const hero = fresh ? `
    <div class="card hero" style="border-color:var(--acc)">
      <div><h2>👋 Start from zero</h2>
        <div class="muted">Never studied Arabic? Perfect — follow the path in order:<br>
        <b>Letters → Harakat (vowels) → Words → Sentences.</b><br>
        Tap <b>🎓 Teach me</b> and the app teaches you one card at a time, then checks you.</div></div>
      <button class="btn" style="font-size:17px;padding:14px 22px" onclick="teach('${p[0]}')">🎓 Teach me lesson 1</button></div>`
  : k < 0 ? `
    <div class="card hero"><div><h2>🏆 ${T.name} complete!</h2>
      <div class="muted">Keep it alive with Review every day${S.dialect === 'fus' ? ' — and try the 📖 Quran track next.' : S.dialect === 'quran' ? ' — and try the 🇪🇬 Egyptian track next.' : '.'}</div></div>
      <button class="btn" onclick="go('review')">Review →</button></div>`
  : `
    <div class="card hero"><div>
      <div class="muted" style="font-size:13px">CONTINUE · ${T.icon} ${T.name}</div>
      <h2>Lesson ${k+1}: ${LESSONS[p[k]].title}</h2><div class="muted">${LESSONS[p[k]].goal}</div>
      <div class="bar" style="margin-top:12px;width:320px;max-width:100%"><i style="width:${done/p.length*100}%"></i></div>
      <div class="muted" style="font-size:13px;margin-top:4px">${done}/${p.length} lessons passed</div></div>
      <div class="row"><button class="btn ghost" onclick="openLesson('${p[k]}')">Open</button>
      <button class="btn" onclick="teach('${p[k]}')">🎓 Teach me</button></div></div>`;
  app.innerHTML = hero + `
  <h3 style="margin:22px 0 8px">Choose your Arabic <span class="muted" style="font-size:14px;font-weight:400">— recommended order 1 → 2 → 3 · letters &amp; harakat are shared</span></h3>
  <div class="tracks">${Object.entries(TRACKS).map(([id,t],i) => {
    const d = t.path.filter(x => S.passed[x]).length;
    return `<div class="trk ${id === S.dialect ? 'on' : ''}" onclick="setTrack('${id}')">
      <div class="num">${i+1}</div><div><b>${t.icon} ${t.name}</b> <span class="ar">${t.ar}</span>
      <div class="muted" style="font-size:13px">${t.note}</div>
      <div class="bar" style="margin-top:6px"><i style="width:${d/t.path.length*100}%"></i></div></div></div>`;}).join('')}</div>
  <h3 style="margin:22px 0 8px">${T.icon} ${T.name} path</h3>
  <div class="path">${p.map((id,i) => { const l = LESSONS[id], open = unlocked(i); return `
    <div class="step ${open ? '' : 'lock'} ${S.passed[id] ? 'done' : ''}" onclick="${open ? `openLesson('${id}')` : ''}">
      <div class="dot">${S.passed[id] ? '✓' : open ? i+1 : '🔒'}</div>
      <div style="flex:1"><b>${l.title}</b><div class="muted" style="font-size:14px">${l.goal}</div></div>
      ${S.passed[id] ? `<span class="pill ok">${S.best[id]}%</span>` : `<span class="pill">${lessonItems(id).length} cards</span>`}
    </div>`;}).join('')}</div>
  <div class="muted" style="margin-top:12px;font-size:14px">Each lesson ≈ 30–45 min. Pass its quiz (80%) to unlock the next. One or two lessons a day = done in about a week.</div>`;
}
function setTrack(id){ S.dialect = id; save(); paintTrack(); go(tab === 'review' || tab === 'translate' || tab === 'letters' ? tab : 'home'); }

// ================= lesson page =================
function card(it){
  return `<div class="w" onclick="speak('${js(it.say)}','${it.lang || 'ar'}')">
    <span class="spk">🔊</span>
    <div class="a ar">${esc(it.ar)}</div>
    <div class="t">${esc(it.tr)}</div>
    <div class="e">${esc(it.en)}</div>
    ${it.alt ? `<div class="o">${it.alt.name}: <span class="ar" style="font-size:16px">${esc(it.alt.ar)}</span> ${esc(it.alt.tr)}</div>` : ''}</div>`;
}
const letterCard = L => `<div class="w letter" onclick="speak('${L.n}','ar')"><span class="spk">🔊</span>
  <div class="a ar">${L.ar}</div><div class="t">${L.name} · ${L.snd}</div>
  ${isEg() && LETTER_EG[L.ar] ? `<div class="t">🇪🇬 ${LETTER_EG[L.ar]}</div>` : ''}
  <div class="e"><span class="ar" style="font-size:20px">${L.ex}</span> ${L.exTr} = ${L.exEn}</div></div>`;
const harakaCard = h => `<div class="w" onclick="speak('${js(h.mark)}','ar')"><span class="spk">🔊</span>
  <div class="a ar" style="font-size:40px">${h.mark}</div>
  <div class="t">${h.name} <span class="ar">${h.arName}</span> · ${h.snd}</div>
  <div class="e">${h.desc}</div><div class="e" style="color:var(--text)">${h.ex}</div></div>`;
function vowelGrid(){
  const cols = [...HK_VOWELS, ...HK_LONG, ['ْ','']];
  return `<div style="overflow-x:auto"><table class="vg"><tr><th></th>${cols.map(([v,s]) => `<th>${s || 'sukun'}</th>`).join('')}</tr>
    ${HK_GRID.map(([L,b]) => `<tr><th class="ar">${L}</th>${cols.map(([v,s]) => `<td class="ar" onclick="speak('${L+v}','ar')">${L+v}<small>${b+s}</small></td>`).join('')}</tr>`).join('')}</table></div>`;
}
const ayatPanel = l => l.ayat ? `<div class="card">
  <div class="row" style="justify-content:space-between"><h3 style="margin:0">📖 Listen to the surah</h3>
  <button class="btn" onclick="playSurah([${l.ayat.map(a => `'${a.n}'`).join(',')}])">▶ Play all (Mishary Alafasy)</button></div>
  ${l.ayat.map(a => `<div class="ayah" onclick="playAyah('${a.n}')"><div class="ar">${a.ar} ﴿${+a.n.slice(3)}﴾</div><div class="muted">${a.en}</div></div>`).join('')}</div>` : '';

function openLesson(id){
  const l = LESSONS[id], i = track().path.indexOf(id);
  const letters = l.letters ? LETTERS.slice(l.letters[0], l.letters[1]) : [];
  app.innerHTML = `
  <button class="btn ghost" onclick="go('home')">← Back</button>
  <div class="card" style="margin-top:14px">
    <div style="color:var(--acc2);font-weight:700;font-size:13px">LESSON ${i+1} · ${track().icon} ${track().name}</div>
    <h2 style="margin:2px 0">${l.title}</h2>
    <div class="muted">${l.goal}</div>
    <ul class="tips">${l.tips.map(t => `<li>💡 ${t}</li>`).join('')}
      ${isEg() && l.egTip ? `<li>🇪🇬 <b>Egyptian:</b> ${l.egTip}</li>` : ''}</ul>
    <button class="btn" style="font-size:17px;padding:13px 22px" onclick="teach('${id}')">🎓 Teach me step by step</button>
    <span class="muted" style="margin-left:10px;font-size:14px">or study the cards below yourself</span>
  </div>
  ${ayatPanel(l)}
  ${l.harakat ? `<h3>The marks <span class="muted" style="font-size:14px">— tap to hear</span></h3><div class="grid">${HARAKAT.map(harakaCard).join('')}</div>
     <h3>Vowel grid <span class="muted" style="font-size:14px">— tap any box, read across like ba · bi · bu</span></h3>${vowelGrid()}` : ''}
  ${letters.length ? `<h3>Letters <span class="muted" style="font-size:14px">— tap to hear</span></h3><div class="grid">${letters.map(letterCard).join('')}</div>` : ''}
  <h3>${l.harakat ? 'Read these words' : 'Words & phrases'} <span class="muted" style="font-size:14px">— tap to hear, say it out loud 3×</span></h3>
  <div class="grid">${l.words.map(w => card(wordItem(w, l))).join('')}</div>
  <div class="card row" style="margin-top:18px;justify-content:space-between">
    <div><b>Ready?</b> <span class="muted">${l.final ? '20-question final test.' : '12 questions. Score 80% to unlock the next lesson.'}</span></div>
    <div class="row"><button class="btn ghost" onclick="runFlash(shuffle(lessonItems('${id}')), () => openLesson('${id}'), 'Flashcards', false)">Flashcards</button>
    <button class="btn" onclick="startQuiz('${id}')">Take the quiz →</button></div>
  </div>`;
}

// ================= questions =================
const PROMPT = {
  ar2en: it => `<div class="muted">What does this mean?</div><div class="big ar">${esc(it.ar)}</div>`,
  read:  it => `<div class="muted">How do you read this?</div><div class="big ar">${esc(it.ar)}</div>`,
  en2ar: it => `<div class="muted">How do you say…</div><div style="font-size:30px;text-align:center;margin:20px 0">${esc(it.en)}</div>`,
  listen:it => `<div class="muted">Listen — what does it mean?</div><div style="text-align:center;margin:24px 0"><button class="btn" style="font-size:22px;padding:16px 28px" onclick="speak(Q.qs[Q.n].it.say, Q.qs[Q.n].it.lang)">🔊 Play again</button></div>`,
  hear:  it => `<div class="muted">Listen — which one did you hear?</div><div style="text-align:center;margin:24px 0"><button class="btn" style="font-size:22px;padding:16px 28px" onclick="speak(Q.qs[Q.n].it.say, Q.qs[Q.n].it.lang)">🔊 Play again</button></div>`,
  l2s:   it => `<div class="muted">What sound is this?</div><div class="big ar">${esc(it.ar)}</div>`,
  s2l:   it => `<div class="muted">Which one says…</div><div style="font-size:30px;text-align:center;margin:20px 0">${esc(it.en)}</div>`,
};
const OPT_AR = {en2ar:1, s2l:1, hear:1}, OPT_TR = {read:1};
function makeQ(it, known){
  const type = it.kind !== 'word' ? (Math.random() < .5 ? 'l2s' : 's2l')
    : (it.qtypes || ['ar2en','en2ar','listen'])[Math.random() * (it.qtypes || [1,2,3]).length | 0];
  const same = known.filter(x => x.kind === it.kind && x.key !== it.key && x.en !== it.en && x.ar !== it.ar && x.tr !== it.tr);
  return {it, type, opts: shuffle([it, ...shuffle(same).slice(0, 3)])};
}
let Q = null;
function startQuiz(id){
  const l = LESSONS[id], i = track().path.indexOf(id);
  const pool = l.final ? pathItems(2, i) : lessonItems(id);
  const known = pathItems(0, i), n = l.final ? 20 : 12;
  let picks = shuffle(pool);
  while (picks.length < n) picks = picks.concat(shuffle(pool));
  runQuiz(picks.slice(0, n).map(it => makeQ(it, known)), () => openLesson(id), q => endQuiz(id, q));
}
function runQuiz(qs, back, onEnd, title){ Q = {qs, n:0, right:0, missed:[], back, onEnd, title}; showQ(); }
function showQ(){
  const q = Q.qs[Q.n], it = q.it;
  app.innerHTML = `
  <div class="row" style="justify-content:space-between"><button class="btn ghost" id="qq">✕ Quit</button>
    <div class="muted">${Q.title ? Q.title + ' · ' : ''}${Q.n+1} / ${Q.qs.length} · ✓ ${Q.right}</div></div>
  <div class="bar" style="margin:12px 0"><i style="width:${Q.n/Q.qs.length*100}%"></i></div>
  <div class="card">${PROMPT[q.type](it)}
    <div class="opts">${q.opts.map((o,k) => `<button class="opt ${OPT_AR[q.type] ? 'arx ar' : ''}" data-k="${k}">${esc(OPT_AR[q.type] ? o.ar : OPT_TR[q.type] ? o.tr : o.en)}</button>`).join('')}</div>
    <div id="fb" style="margin-top:14px;min-height:50px"></div>
  </div>`;
  $('#qq').onclick = () => { const b = Q.back; Q = null; b(); };
  if (q.type === 'listen' || q.type === 'hear') speak(it.say, it.lang);
  document.querySelectorAll('.opt').forEach(b => b.onclick = () => answer(+b.dataset.k));
}
function answer(k){
  const q = Q.qs[Q.n], ok = q.opts[k] === q.it;
  document.querySelectorAll('.opt').forEach((b,j) => {
    b.disabled = true;
    if (q.opts[j] === q.it) b.classList.add('right'); else if (j === k) b.classList.add('wrong');
  });
  if (ok) Q.right++; else Q.missed.push(q.it);
  speak(q.it.say, q.it.lang);
  $('#fb').innerHTML = `<div class="row" style="justify-content:space-between">
    <div>${ok ? '✅ <b>Correct!</b>' : '❌ <b>Not quite.</b>'} <span class="ar" style="font-size:22px">${esc(q.it.ar)}</span>
      <span style="color:var(--acc2)">${esc(q.it.tr)}</span> = ${esc(q.it.en)}</div>
    <button class="btn" id="nx">Next →</button></div>`;
  $('#nx').onclick = () => { Q.n++; if (Q.n < Q.qs.length) showQ(); else { const q2 = Q; Q = null; q2.onEnd(q2); } };
  $('#nx').focus();
}
function endQuiz(id, q){
  const pct = Math.round(q.right / q.qs.length * 100), pass = pct >= 80, p = track().path, i = p.indexOf(id);
  addXP(q.right * 10 + (pass ? 50 : 0));
  lessonItems(id).forEach(it => { if (!S.cards[it.key]) S.cards[it.key] = {box:1, due:0}; });
  q.missed.forEach(it => S.cards[it.key] = {box:1, due:0});
  if (pass){ S.passed[id] = true; S.best[id] = Math.max(S.best[id] || 0, pct); }
  save();
  const last = i === p.length - 1, nxt = p[i+1];
  app.innerHTML = `<div class="card" style="text-align:center;padding:40px">
    <div style="font-size:60px">${pass ? (last ? '🏆' : '🎉') : '💪'}</div>
    <h2>${pct}% ${pass ? (last ? `— You finished the ${track().name} track!` : '— Lesson passed!') : '— Almost! You need 80%.'}</h2>
    <p class="muted">${pass ? (last ? 'Amazing work. Keep reviewing every day, and try the next track.' : `Lesson ${i+2} is unlocked. +${q.right*10+50} XP`) : 'Look over the cards again (or use 🎓 Teach me), then retry.'}</p>
    ${q.missed.length ? `<div class="grid" style="text-align:left;margin:16px 0">${[...new Set(q.missed)].map(card).join('')}</div>` : ''}
    <div class="row" style="justify-content:center">
      ${pass && !last ? `<button class="btn" onclick="teach('${nxt}')">🎓 Teach me lesson ${i+2} →</button>` : `<button class="btn" onclick="startQuiz('${id}')">Try again</button>`}
      <button class="btn ghost" onclick="go('home')">Path</button></div></div>`;
}

// ================= teach me (step by step) =================
function teach(id){
  const l = LESSONS[id], i = track().path.indexOf(id);
  const items = lessonItems(id), known = pathItems(0, Math.max(i, 0));
  const steps = [];
  if (l.harakat) HARAKAT.forEach(h => steps.push({intro:h}));
  for (let c = 0; c < items.length; c += 3){
    const chunk = items.slice(c, c+3);
    chunk.forEach(it => steps.push({it}));
    steps.push({check: chunk});
  }
  let n = 0;
  const back = () => openLesson(id);
  const draw = () => {
    if (n >= steps.length){
      app.innerHTML = `<div class="card" style="text-align:center;padding:40px"><div style="font-size:60px">🌟</div>
        <h2>You learned all ${items.length} cards!</h2><p class="muted">Now pass the quiz to unlock the next lesson.</p>
        <div class="row" style="justify-content:center"><button class="btn" onclick="startQuiz('${id}')">Take the quiz →</button>
        <button class="btn ghost" onclick="teach('${id}')">Teach me again</button></div></div>`;
      addXP(15); return;
    }
    const s = steps[n];
    if (s.check){
      runQuiz(shuffle(s.check).map(it => makeQ(it, known)), back, () => { n++; draw(); }, '✏️ Quick check');
      return;
    }
    const head = `<div class="row" style="justify-content:space-between"><button class="btn ghost" id="tq">✕ Stop</button>
      <div class="muted">🎓 ${l.title} · ${n+1}/${steps.length}</div></div>
      <div class="bar" style="margin:12px 0"><i style="width:${n/steps.length*100}%"></i></div>`;
    if (s.intro){
      const h = s.intro;
      app.innerHTML = head + `<div class="card teach"><div class="muted">NEW MARK</div>
        <div class="a ar" style="font-size:80px">${h.mark}</div>
        <h2 style="margin:4px 0">${h.name} <span class="ar" style="color:var(--acc2)">${h.arName}</span></h2>
        <div style="font-size:19px">${h.desc}</div><div style="font-size:22px;margin-top:10px;color:var(--acc2)">${h.ex}</div></div>`;
      speak(h.mark, 'ar');
    } else {
      const it = s.it, L = it.ex;
      app.innerHTML = head + `<div class="card teach"><div class="muted">${it.kind === 'letter' ? 'NEW LETTER' : it.kind === 'sound' ? 'NEW SOUND' : 'NEW WORD'}</div>
        <div class="a ar" style="font-size:${it.ar.length > 12 ? 44 : 80}px">${esc(it.ar)}</div>
        <div style="font-size:24px;color:var(--acc2)">${esc(it.tr)}</div>
        ${it.kind === 'letter' ? `<div style="font-size:20px">Sound: <b>${esc(it.en)}</b></div>
          <div class="muted" style="margin-top:8px">Example: <span class="ar" style="font-size:26px;color:var(--text)">${L.ex}</span> ${L.exTr} = ${L.exEn}</div>`
          : it.kind === 'sound' ? '' : `<div style="font-size:24px">${esc(it.en)}</div>`}
        ${it.alt ? `<div class="muted" style="margin-top:8px">${it.alt.name}: <span class="ar" style="font-size:20px">${esc(it.alt.ar)}</span> ${esc(it.alt.tr)}</div>` : ''}
        <div class="muted" style="margin-top:14px">👄 Listen, then say it out loud 3 times.</div></div>`;
      speak(it.say, it.lang);
    }
    app.insertAdjacentHTML('beforeend', `<div class="row" style="justify-content:center">
      <button class="btn ghost" id="th">🔊 Hear again</button><button class="btn" id="tn">Next →</button></div>`);
    $('#tq').onclick = back;
    $('#th').onclick = () => s.intro ? speak(s.intro.mark, 'ar') : speak(s.it.say, s.it.lang);
    $('#tn').onclick = () => { n++; draw(); };
    $('#tn').focus();
  };
  draw();
}

// ================= flashcards =================
function runFlash(list, onDone, title, srs){
  let n = 0, flipped = false;
  const draw = () => {
    if (n >= list.length){ onDone(); return; }
    const it = list[n];
    app.innerHTML = `
    <div class="row" style="justify-content:space-between"><button class="btn ghost" id="fq">✕ Done</button>
      <div class="muted">${title} · ${n+1}/${list.length}</div></div>
    <div class="card flash" id="fc" style="margin-top:14px">
      <div class="a ar">${esc(it.ar)}</div>
      ${flipped ? `<div style="color:var(--acc2);font-size:20px;margin-top:8px">${esc(it.tr || '')}</div>
        <div style="font-size:24px;margin-top:4px">${esc(it.en)}</div>
        ${it.alt ? `<div class="muted" style="margin-top:8px">${it.alt.name}: <span class="ar" style="font-size:20px">${esc(it.alt.ar)}</span> ${esc(it.alt.tr)}</div>` : ''}`
        : `<div class="muted" style="margin-top:14px">Say it out loud, then tap to flip</div>`}
    </div>
    <div class="row" style="justify-content:center">
      ${flipped ? (srs ? `<button class="btn ghost" id="again">😕 Again</button><button class="btn" id="good">😀 Got it</button>`
                       : `<button class="btn" id="good">Next →</button>`)
                : `<button class="btn" id="flip">Flip</button>`}
      <button class="btn ghost" onclick="speak('${js(it.say)}','${it.lang || 'ar'}')">🔊</button>
    </div>`;
    $('#fq').onclick = onDone;
    const flip = () => { if (!flipped){ flipped = true; speak(it.say, it.lang); draw(); } };
    $('#fc').onclick = flip; if ($('#flip')) $('#flip').onclick = flip;
    if ($('#good')) $('#good').onclick = () => { if (srs) grade(it, true); n++; flipped = false; draw(); };
    if ($('#again')) $('#again').onclick = () => { grade(it, false); list.push(it); n++; flipped = false; draw(); };
  };
  draw();
}
const GAPS = [0, 0, 1, 2, 4, 7];
function grade(it, ok){
  const c = S.cards[it.key] || {box:1, due:0};
  c.box = ok ? Math.min(c.box+1, 5) : 1;
  c.due = Date.now() + GAPS[c.box] * 864e5;
  S.cards[it.key] = c;
  if (ok) addXP(2); else save();
}

// ================= review =================
function review(){
  const keys = Object.keys(S.cards);
  const due = keys.filter(k => S.cards[k].due <= Date.now()).map(findItem).filter(Boolean);
  app.innerHTML = `<div class="card hero">
    <div><h2>Review</h2><div class="muted">Smart flashcards: what you miss comes back sooner. Do this every day.</div>
    <div style="margin-top:10px">📚 <b>${keys.length}</b> cards in your deck · ⏰ <b>${due.length}</b> due now</div></div>
    <div class="row">
      <button class="btn" ${due.length ? '' : 'disabled'} id="rd">Review ${Math.min(due.length,25)} due</button>
      <button class="btn ghost" ${keys.length ? '' : 'disabled'} id="rr">Practice random 15</button></div></div>
  ${keys.length ? '' : '<div class="card muted">Your deck is empty. Pass a lesson quiz (or save words from Translate) to add cards.</div>'}
  ${S.custom.length ? `<h3>Saved from Translate</h3><div class="grid">${S.custom.map(card).join('')}</div>` : ''}`;
  if (due.length) $('#rd').onclick = () => runFlash(shuffle(due).slice(0,25), review, 'Review', true);
  if (keys.length) $('#rr').onclick = () => runFlash(shuffle(keys.map(findItem).filter(Boolean)).slice(0,15), review, 'Practice', true);
}

// ================= letters & harakat =================
function letters(){
  app.innerHTML = `<div class="card"><h2 style="margin:0">The Alphabet — 28 letters</h2>
    <div class="muted">Read right to left ←. Tap a letter to hear its name.</div></div>
    <div class="grid">${LETTERS.map(letterCard).join('')}</div>
    <div class="card" style="margin-top:22px"><h2 style="margin:0">Harakat — the vowel marks</h2>
    <div class="muted">Tiny marks that tell you how to say a letter. The Quran always has them.</div></div>
    <div class="grid">${HARAKAT.map(harakaCard).join('')}</div>
    <h3>Vowel grid</h3>${vowelGrid()}`;
}

// ================= translate =================
let dir = {sl:'en', tl:'ar'}, lastTr = null, timer = null, egTimer = null, egSeq = 0;
async function gtrans(q, sl, tl){
  if (LOCAL) return fetch(`/api/translate?sl=${sl}&tl=${tl}&q=${encodeURIComponent(q)}`).then(r => r.json());
  const d = await fetch(`https://translate.googleapis.com/translate_a/single?client=gtx&dt=t&dt=rm&sl=${sl}&tl=${tl}&q=${encodeURIComponent(q)}`).then(r => r.json());
  let text = '', src_rom = '', dst_rom = '';
  for (const seg of d[0] || []){
    if (seg[0]) text += seg[0];
    else { if (seg[2]) dst_rom = seg[2]; if (seg[3]) src_rom = seg[3]; }
  }
  return {text, src_rom, dst_rom};
}
function translate(){
  const isAr = dir.sl === 'ar';
  app.innerHTML = `<div class="card">
    <div class="row" style="justify-content:space-between;margin-bottom:12px">
      <h2 style="margin:0">Translate</h2><span class="muted">Arabic ⇄ English · Fusha + Egyptian 🇪🇬</span></div>
    <div class="tr">
      <div><div class="muted" style="margin-bottom:6px"><b>${isAr ? 'Arabic' : 'English'}</b></div>
        <textarea id="src" class="${isAr ? 'ar' : ''}" placeholder="${isAr ? 'اكتب هنا…' : 'Type English here…'}"></textarea>
        <div class="rom" id="srom"></div>
        <div class="row"><button class="btn ghost" id="sspk">🔊 Listen</button><button class="btn ghost" id="clr">Clear</button></div></div>
      <button class="btn ghost swap" id="swap" title="Swap">⇄</button>
      <div><div class="muted" style="margin-bottom:6px"><b>${isAr ? 'English' : 'Arabic — Fusha فصحى'}</b></div>
        <div class="out ${isAr ? '' : 'ar'}" id="dst"><span class="muted">Translation appears here</span></div>
        <div class="rom" id="drom"></div>
        <div class="row"><button class="btn ghost" id="dspk">🔊 Listen</button>
          <button class="btn" id="savec">+ Save to flashcards</button></div>
        ${isAr ? '' : `<div class="egbox"><div class="muted"><b style="color:var(--acc2)">Egyptian مصري 🇪🇬</b> — how people say it in Cairo</div>
          ${LOCAL ? `<div class="ar" id="egOut" style="font-size:22px;margin-top:6px"><span class="muted" style="font-size:15px">appears here…</span></div>
          <div class="rom" id="egRom"></div><div class="muted" id="egNote" style="font-size:13px"></div>
          <div class="row" style="margin-top:6px"><button class="btn ghost" id="egSpk">🔊 Listen</button>
          <button class="btn" id="egSave">+ Save Egyptian</button></div>`
          : `<div class="muted" style="font-size:14px;margin-top:6px">The AI Egyptian translation runs on your PC — open the PC app (Start Arabic.bat) to use it. The 🇪🇬 track in Learn works everywhere.</div>`}</div>`}
      </div>
    </div></div>
    <div class="muted" style="font-size:14px">Tip: translate things you actually want to say, then save them. Saved words show up in Review.</div>`;
  const src = $('#src');
  src.oninput = () => { clearTimeout(timer); timer = setTimeout(runTr, 450); };
  $('#swap').onclick = () => { const t = lastTr ? lastTr.text : ''; dir = {sl:dir.tl, tl:dir.sl}; translate(); $('#src').value = t; runTr(); };
  $('#clr').onclick = () => { src.value = ''; runTr(); };
  $('#sspk').onclick = () => src.value.trim() && speak(src.value.trim(), dir.sl === 'ar' ? 'ar' : 'en');
  $('#dspk').onclick = () => lastTr && lastTr.text && speak(lastTr.text, dir.tl === 'ar' ? 'ar' : 'en');
  $('#savec').onclick = () => saveCard('fus', $('#savec'));
  if ($('#egSpk')){
    $('#egSpk').onclick = () => lastTr && lastTr.eg && speak(lastTr.eg.eg, 'eg');
    $('#egSave').onclick = () => saveCard('eg', $('#egSave'));
  }
}
async function runTr(){
  const t = $('#src').value.trim();
  clearTimeout(egTimer); egSeq++;
  if ($('#egOut')){ $('#egOut').innerHTML = '<span class="muted" style="font-size:15px">appears here…</span>'; $('#egRom').textContent = $('#egNote').textContent = ''; }
  if (!t){ $('#dst').innerHTML = '<span class="muted">Translation appears here</span>'; $('#srom').textContent = $('#drom').textContent = ''; lastTr = null; return; }
  $('#dst').innerHTML = '<span class="muted">…</span>';
  try {
    const r = await gtrans(t, dir.sl, dir.tl);
    if (r.error) throw r.error;
    if ($('#src').value.trim() !== t) return;
    lastTr = {src:t, ...r};
    $('#dst').textContent = r.text;
    $('#srom').textContent = dir.sl === 'ar' ? (r.src_rom || '') : '';
    $('#drom').textContent = dir.tl === 'ar' ? (r.dst_rom || '') : '';
    if ($('#egOut')){ const seq = egSeq; egTimer = setTimeout(() => runEg(t, seq), 900); }
  } catch(e){ $('#dst').innerHTML = '<span style="color:var(--bad)">Could not translate — check your internet connection.</span>'; }
}
async function runEg(t, seq){
  $('#egOut').innerHTML = '<span class="muted" style="font-size:15px">🇪🇬 thinking in Egyptian…</span>';
  try {
    const r = await fetch(`/api/egyptian?sl=en&q=${encodeURIComponent(t)}`).then(r => r.json());
    if (seq !== egSeq || !lastTr) return;
    if (r.error || !r.eg) throw r.error;
    lastTr.eg = r;
    $('#egOut').textContent = r.eg; $('#egRom').textContent = r.tr || ''; $('#egNote').textContent = r.note ? '💡 ' + r.note : '';
  } catch(e){ if (seq === egSeq) $('#egOut').innerHTML = '<span style="color:var(--bad);font-size:15px">Egyptian version unavailable (Claude Code needs to be logged in on this PC).</span>'; }
}
function saveCard(kind, btn){
  if (!lastTr || !lastTr.text) return;
  let ar, en, tr, lang;
  if (kind === 'eg'){
    if (!lastTr.eg) return;
    ar = lastTr.eg.eg; en = lastTr.src; tr = lastTr.eg.tr; lang = 'eg';
  } else {
    ar = dir.sl === 'ar' ? lastTr.src : lastTr.text;
    en = dir.sl === 'ar' ? lastTr.text : lastTr.src;
    tr = dir.sl === 'ar' ? lastTr.src_rom : lastTr.dst_rom;
    lang = 'ar';
  }
  if (!S.custom.find(c => c.ar === ar)) S.custom.push({key:'C'+ar, ar, en, tr:tr || '', lang});
  S.cards['C'+ar] = {box:1, due:0};
  save();
  btn.textContent = '✓ Saved';
}

// ================= start =================
function paintTrack(){ document.querySelectorAll('.dial button').forEach(b => b.classList.toggle('on', b.dataset.d === S.dialect)); }
document.querySelectorAll('.dial button').forEach(b => b.onclick = () => setTrack(b.dataset.d));
document.addEventListener('keydown', e => {
  if (!Q || !document.querySelector('.opt:not([disabled])')) return;
  if (['1','2','3','4'].includes(e.key)) answer(+e.key - 1);
});
if ('serviceWorker' in navigator && !LOCAL) navigator.serviceWorker.register('sw.js');
paintTrack(); save(); go('home');
