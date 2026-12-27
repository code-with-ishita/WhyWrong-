(function () {
  'use strict';
  const $ = id => document.getElementById(id), W = window.WhyWrong;
  if (!W) { $('err').textContent = 'engine.js is missing. Keep all the WhyWrong files together in one folder, with their original names.'; $('err').hidden = false; return; }
  const SURE = 0.9, MIN = 3, MAX = 12;
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const pct = x => (x > 0.99 ? '99%+' : x < 0.01 ? '<1%' : Math.round(x * 100) + '%');
  // Simulated children for the demo. Each follows one hidden rule; the AI is not told which.
  const DEMO = { subtraction: { Asha: 'zero9', Ravi: 'flip', Meera: 'ok' }, fractions: { Asha: 'both', Ravi: 'one', Meera: 'ok' }, decimals: { Asha: 'longer', Ravi: 'shorter', Meera: 'ok' } };

  let key = 'subtraction', t, H, belief, log, q, stage, found, test, rand;

  $('topic').innerHTML = Object.entries(W.TOPICS).map(([k, v]) => `<option value="${k}">${v.name}</option>`).join('');
  $('who').innerHTML = '<option value="Asha">Asha (example)</option><option value="Ravi">Ravi (example)</option><option value="Meera">Meera (example)</option><option value="">I will type the answers</option>';

  function start() {
    t = W.TOPICS[key]; H = W.hypotheses(t); belief = W.prior(t); log = []; stage = 'ask'; found = null; test = null;
    rand = $('who').value ? W.rng(11) : Math.random; // same questions each time for the example children
    q = W.nextQuestion(t, belief, [], rand); draw();
  }
  const demoAnswer = x => H.find(h => h.id === DEMO[key][$('who').value]).f(x);

  function answer(raw) {
    const a = W.read(t, raw);
    if (a === null) { $('msg').textContent = t.kind === 'fraction' ? 'Please type a fraction, such as 3/4.' : 'Please type a whole number.'; return; }
    if (stage === 'test') { test.got = a; stage = 'end'; log.push({ q: test.q, a, right: a === t.right(test.q) }); draw(); return; }
    belief = W.update(t, belief, q, a); log.push({ q, a, right: a === t.right(q) });
    const top = belief.indexOf(Math.max(...belief)), n = log.length;
    if ((n >= MIN && belief[top] >= SURE) || n >= MAX) {
      found = belief[top] >= 0.6 ? H[top] : H[H.length - 1];
      if (found.what) { const tq = W.testQuestion(t, found.id, log.map(l => l.q), rand); test = { q: tq, guess: found.f(tq), practice: W.practice(t, found.id, 4, rand) }; stage = 'test'; } else stage = 'end';
    } else q = W.nextQuestion(t, belief, log.map(l => l.q), rand);
    draw();
  }

  function draw() {
    $('done').innerHTML = log.map(l => `<div class="sum ${l.right ? 'good' : 'bad'}">${t.kind === 'choice' ? `${l.q.a} or ${l.q.b}:` : t.text(l.q) + ' ='} <b>${l.a} ${l.right ? '✓' : '✗'}</b></div>`).join('');
    drawAsk(); drawBeliefs(); drawResult();
  }

  function drawAsk() {
    const f = $('ask'); if (stage === 'end') { f.innerHTML = ''; return; }
    const x = stage === 'test' ? test.q : q, who = $('who').value;
    const input = who ? `<button class="btn" type="submit">Let ${who} answer</button>`
      : t.kind === 'choice' ? [x.a, x.b].map(v => `<button class="btn ghost pick" type="button" data-v="${v}">${v}</button>`).join('')
      : `<input id="box" aria-label="Answer" placeholder="${t.kind === 'fraction' ? '3/4' : ''}" ${t.kind === 'number' ? 'inputmode="numeric"' : ''}><button class="btn" type="submit">Enter</button>`;
    f.innerHTML = `<p class="qn">${stage === 'test' ? 'Test question for the prediction' : `Question ${log.length + 1}, chosen by the AI`}</p><p class="q ${t.kind === 'choice' ? 'small' : ''}">${t.text(x)}${t.kind === 'choice' ? '' : ' ='}</p><div class="ans">${input}</div><p class="msg" id="msg" role="alert"></p>`;
    if ($('box') && log.length) $('box').focus();
  }

  function drawBeliefs() {
    const top = belief.indexOf(Math.max(...belief));
    $('beliefNote').textContent = log.length ? 'Updated after every answer. Each new question is the one that should tell the AI the most.' : 'These are the starting guesses. They change after every answer.';
    $('beliefs').innerHTML = H.map((h, i) => `<div class="b ${log.length && i === top ? 'top ' + (h.id === 'ok' ? 'ok' : '') : ''}"><span>${h.name}</span><i style="width:${belief[i] * 100}%"></i><span>${pct(belief[i])}</span></div>`).join('');
  }

  function drawResult() {
    if (!found) { $('result').innerHTML = ''; return; }
    if (found.id === 'ok') { $('result').innerHTML = `<div class="card find ok"><h2>No wrong rule found</h2><p>This child uses the right method. ${log.some(l => !l.right) ? 'The odd wrong answer looks like a careless slip.' : ''}</p></div>`; return; }
    if (found.id === 'other') { $('result').innerHTML = '<div class="card find"><h2>Not a pattern I know</h2><p>The answers do not match one of the known rules clearly enough. Ask the child to explain one sum aloud.</p></div>'; return; }
    const hit = test.got === test.guess, wrong = log.find(l => !l.right && found.f(l.q) === l.a) || { q: test.q, a: test.guess };
    const pre = stage === 'test' ? `<div class="guess">Next question: ${t.text(test.q)}<br>The AI predicts the child will answer <strong>${test.guess}</strong></div>`
      : hit ? `<div class="guess hit"><strong>Predicted: ${test.guess}. Answered: ${test.got}.</strong><br>The AI predicted this exact wrong answer before it was given.</div>`
      : `<div class="guess">Predicted: ${test.guess}. Answered: <strong>${test.got}</strong><br>The prediction missed, so treat this result with care and ask the child to explain.</div>`;
    $('result').innerHTML = `<div class="card find"><h2>${found.name}</h2><p>${found.what}</p>${pre}<h3>How to teach it</h3><p>${found.teach}</p><p class="note">${t.text(wrong.q)}${t.kind === 'choice' ? '' : ' ='} ${t.kind === 'choice' ? '(answered ' + wrong.a + ')' : wrong.a + ' is wrong.'} ${t.check(wrong.q, wrong.a)}</p><h3>Practice that targets this mistake</h3><ol class="prac">${test.practice.map(p => `<li>${t.kind === 'choice' ? p.a + ' or ' + p.b : t.text(p)}</li>`).join('')}</ol></div>`;
  }

  $('ask').addEventListener('submit', e => { e.preventDefault(); if (stage === 'end') return; const x = stage === 'test' ? test.q : q; if ($('who').value) answer(demoAnswer(x)); else if ($('box')) answer($('box').value); });
  $('ask').addEventListener('click', e => { if (e.target.dataset.v) answer(e.target.dataset.v); });

  // ------------------------------------------------------------------ whole class
  let sheet, kids;
  const NAMES = 'Aarav Diya Kabir Ananya Vivaan Ishaan Sara Rohan Tara Arjun Nila Dev Zoya Farhan Priya Omar Leela Kiran Maya Nikhil Riya Samir Anu Yash'.split(' ');
  const empty = () => ({ name: '', a: Array(8).fill('') });
  function example() {
    const r = W.rng(24), ids = t.rules.map(x => x.id), mix = [ids[0], ids[0], ids[0], ids[2], ids[2], ids[1], 'ok', 'ok'];
    kids = NAMES.map((name, i) => ({ name, a: sheet.map(x => W.simulate(t, mix[(i * 3) % 8], x, 0.06, r)) })); drawSheet();
  }
  function setupClass() { sheet = W.worksheet(t); example(); }
  function drawSheet() {
    $('groups').innerHTML = '';
    $('sheet').innerHTML = `<thead><tr><th>Name</th>${sheet.map(x => `<th>${t.kind === 'choice' ? x.a + ' or ' + x.b : t.text(x)}</th>`).join('')}</tr></thead><tbody>${kids.map((k, i) => `<tr><td><input data-i="${i}" data-c="0" value="${esc(k.name)}" aria-label="Name of child ${i + 1}"></td>${k.a.map((v, c) => `<td class="${mark(v, c)}"><input data-i="${i}" data-c="${c + 1}" value="${esc(v)}" aria-label="Child ${i + 1}, question ${c + 1}"></td>`).join('')}</tr>`).join('')}</tbody>`;
  }
  function mark(v, c) { if (!String(v).trim()) return ''; const a = W.read(t, v); return a === null ? 'unread' : a === t.right(sheet[c]) ? 'good' : 'bad'; }
  $('sheet').addEventListener('input', e => { const { i, c } = e.target.dataset; if (c === '0') kids[i].name = e.target.value; else { kids[i].a[c - 1] = e.target.value; e.target.parentNode.className = mark(e.target.value, c - 1); } $('groups').innerHTML = ''; });
  $('sheet').addEventListener('paste', e => {
    const text = (e.clipboardData || window.clipboardData).getData('text'); if (!/[\t\n]/.test(text.trim())) return;
    e.preventDefault(); const i0 = +e.target.dataset.i, c0 = +e.target.dataset.c;
    text.replace(/\r/g, '').replace(/\n+$/, '').split('\n').forEach((line, r) => { while (kids.length <= i0 + r) kids.push(empty()); line.split('\t').forEach((v, c) => { const col = c0 + c; if (col === 0) kids[i0 + r].name = v.trim(); else if (col <= 8) kids[i0 + r].a[col - 1] = v.trim(); }); });
    drawSheet();
  });
  function diagnose() {
    const use = kids.map((k, i) => ({ name: k.name.trim() || `Child ${i + 1}`, a: k.a.map((v, c) => (mark(v, c) === '' ? null : W.read(t, v))) })).filter(k => k.a.filter(v => v !== null).length >= 4);
    if (!use.length) { $('groups').innerHTML = '<p class="lead">Enter at least 4 answers for one child first.</p>'; return; }
    const { post } = W.diagnoseClass(t, sheet, use.map(k => k.a)), groups = {};
    post.forEach((p, n) => { const m = Math.max(...p), h = m >= 0.6 ? H[p.indexOf(m)] : H[H.length - 1]; (groups[h.id] ||= []).push(use[n].name); });
    const order = H.filter(h => groups[h.id]).sort((a, b) => rank(a) - rank(b) || groups[b.id].length - groups[a.id].length);
    const rules = order.filter(h => h.what), bad = document.querySelectorAll('#sheet .unread').length, skipped = kids.filter(k => k.name.trim() || k.a.some(v => String(v).trim())).length - use.length;
    $('groups').innerHTML = `<p class="lead">${rules.length ? `Teach ${rules.length} short ${rules.length === 1 ? 'lesson' : 'lessons'}, not ${use.length} separate ones.` : 'No shared wrong rule found.'}${skipped > 0 ? ` ${skipped} skipped: fewer than 4 readable answers.` : ''}${bad ? ` ${bad} ${bad === 1 ? 'answer was' : 'answers were'} not readable (outlined in red).` : ''}</p>` +
      order.map(h => `<div class="g ${h.what ? '' : h.id}"><h3>${h.id === 'other' ? 'Not clear yet' : h.name}: ${groups[h.id].length}</h3><p class="names">${groups[h.id].map(esc).join(', ')}</p><p>${h.what ? h.teach : h.id === 'ok' ? 'No wrong rule found. Ready to move on.' : 'Ask each child to explain one sum aloud.'}</p></div>`).join('');
  }
  const rank = h => (h.what ? 0 : h.id === 'other' ? 1 : 2);

  $('diagnose').onclick = diagnose; $('sample').onclick = example;
  $('clear').onclick = () => { kids = Array.from({ length: 5 }, empty); drawSheet(); };
  $('addRow').onclick = () => { kids.push(empty()); drawSheet(); };
  $('modes').onclick = e => { const m = e.target.dataset.m; if (!m) return; for (const b of $('modes').children) b.setAttribute('aria-pressed', b.dataset.m === m); $('one').hidden = m !== 'one'; $('class').hidden = m !== 'class'; $('whoBox').hidden = $('restart').hidden = m !== 'one'; };
  $('topic').onchange = e => { key = e.target.value; start(); setupClass(); };
  $('who').onchange = start; $('restart').onclick = start;
  start(); setupClass();
})();
