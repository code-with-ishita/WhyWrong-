/*
 * WhyWrong engine. Pure functions, no page code. Runs in the browser
 * (window.WhyWrong) and in Node (require) for the tests and the benchmark.
 *
 * The idea: a child who gets sums wrong is often following a wrong rule
 * consistently. Each known wrong rule is written here as a small program that
 * produces the exact answer that rule gives. Bayesian inference then works
 * backwards from a child's answers to the rule most likely to have made them.
 */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.WhyWrong = api;
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const SLIP = 0.1;       // chance that a child makes a one-off careless error
  const MANY = 30;        // rough number of answers a careless error could produce
  const gcd = (a, b) => (b ? gcd(b, a % b) : a), lcm = (a, b) => a * b / gcd(a, b);
  const digits = (n, len) => String(n).padStart(len, '0').split('').map(Number).reverse(); // units first
  const join = d => Number(d.slice().reverse().join(''));
  const frac = (n, d) => { const g = gcd(n, d); return d / g === 1 ? String(n / g) : `${n / g}/${d / g}`; };

  // ---------------------------------------------------------------- subtraction
  function columns(q, col) { // applies a rule to each column without any borrowing
    const L = String(q.a).length, A = digits(q.a, L), B = digits(q.b, L);
    return String(join(A.map((x, i) => col(x, B[i]))));
  }
  function borrowing(q, take, special) { // column subtraction with a pluggable way to borrow
    const L = String(q.a).length, A = digits(q.a, L), B = digits(q.b, L), out = [];
    for (let i = 0; i < L; i++) {
      const s = special && special(A[i], B[i], q, i);
      if (s !== undefined && s !== null) { out.push(s); continue; }
      if (A[i] < B[i]) { take(A, i); A[i] += 10; }
      out.push(Math.max(0, A[i] - B[i]));
    }
    return String(join(out));
  }
  const properBorrow = (A, i) => { let j = i + 1; while (A[j] === 0) A[j++] = 9; A[j]--; };

  const subtraction = {
    name: 'Subtraction', kind: 'number', hint: 'Whole number',
    text: q => `${q.a} − ${q.b}`,
    right: q => String(q.a - q.b),
    pool() {
      const out = [];
      for (let a = 201; a < 1000; a += 7) for (let b = 113; b < a - 20; b += 31) if (b % 10) out.push({ a, b });
      for (const a of [302, 405, 503, 604, 706, 801, 900, 500, 700]) for (const b of [118, 127, 156, 189, 234, 268, 279]) out.push({ a, b });
      return out.filter(q => q.a > q.b + 20);
    },
    check: (q, wrong) => `Check by adding: ${wrong} + ${q.b} = ${Number(wrong) + q.b}, not ${q.a}.`,
    rules: [
      { id: 'flip', name: 'Takes the smaller digit from the larger', what: 'When the top digit is smaller, the child turns the column upside down instead of borrowing.', teach: 'Use ten-rods and ones. Ask: "You have 2 ones and must give away 7. What can you do?" Exchange one ten for ten ones, then write it as borrowing.', f: q => columns(q, (x, y) => Math.abs(x - y)) },
      { id: 'nodec', name: 'Borrows, but forgets to pay it back', what: 'The child adds 10 to the column, but does not reduce the next column by 1.', teach: 'Each time they borrow, have them cross out the next digit and write the new one before subtracting.', f: q => borrowing(q, () => {}) },
      { id: 'zero9', name: 'Turns 0 into 9 and stops', what: 'When borrowing from a zero, the child changes it to 9 but does not reduce the digit to its left.', teach: 'Break 302 into 2 hundreds, 9 tens and 12 ones with blocks, so they see that a hundred was used.', f: q => borrowing(q, (A, i) => { if (A[i + 1] === 0) A[i + 1] = 9; else A[i + 1]--; }) },
      { id: 'skip0', name: 'Skips over the zero when borrowing', what: 'The child borrows from the digit beyond the zero and leaves the zero unchanged.', teach: 'Exchange one step at a time: one hundred becomes ten tens, then one ten becomes ten ones. The zero must become 9.', f: q => borrowing(q, (A, i) => { let j = i + 1; while (A[j] === 0) j++; if (j < A.length) A[j]--; }) },
      { id: 'zeroN', name: 'Thinks 0 − 5 is 5', what: 'When the top digit is 0, the child copies the bottom digit.', teach: 'Ask: "You have no sweets. Can you give away 5?" Then show why a borrow is needed first.', f: q => borrowing(q, properBorrow, (x, y, qq, i) => (digits(qq.a, 3)[i] === 0 ? y : null)) },
      { id: 'write0', name: 'Writes 0 when the top digit is smaller', what: 'The child thinks the column "can\'t be done" and writes 0.', teach: 'Agree that you can\'t take 7 from 2 ones, then ask where more ones could come from.', f: q => columns(q, (x, y) => Math.max(0, x - y)) },
      { id: 'add', name: 'Adds instead of subtracting', what: 'The child reads the minus sign as a plus.', teach: 'Have them circle the sign and say it aloud before starting.', f: q => String(q.a + q.b) },
    ],
  };

  // ------------------------------------------------------------------ fractions
  const fractions = {
    name: 'Adding fractions', kind: 'fraction', hint: 'For example 3/4',
    text: q => `${q.a}/${q.b} + ${q.c}/${q.d}`,
    right: q => frac(q.a * q.d + q.c * q.b, q.b * q.d),
    pool() {
      const out = [];
      for (let b = 2; b <= 8; b++) for (let d = 2; d <= 8; d++) for (let a = 1; a < b; a++) for (let c = 1; c < d; c++)
        if (b !== d && gcd(a, b) === 1 && gcd(c, d) === 1) out.push({ a, b, c, d });
      return out;
    },
    check: q => { const L = lcm(q.b, q.d); return `With the same denominator: ${q.a * L / q.b}/${L} + ${q.c * L / q.d}/${L} = ${q.a * L / q.b + q.c * L / q.d}/${L}.`; },
    rules: [
      { id: 'both', name: 'Adds the tops and adds the bottoms', what: 'The child treats a fraction as two separate whole numbers.', teach: 'Try 1/2 + 1/2 their way. It gives 2/4, which is still a half. Use a folded strip of paper to show it should be a whole.', f: q => frac(q.a + q.c, q.b + q.d) },
      { id: 'keeptop', name: 'Changes the bottoms but not the tops', what: 'The child finds the common denominator, but leaves both numerators unchanged.', teach: 'Fold a strip showing 1/2 into quarters. Ask how many quarters now cover the same part.', f: q => frac(q.a + q.c, lcm(q.b, q.d)) },
      { id: 'multbot', name: 'Adds the tops and multiplies the bottoms', what: 'The child mixes the rule for adding with the rule for multiplying.', teach: 'Compare the answer with the fractions being added. A sum cannot be smaller than one of its parts.', f: q => frac(q.a + q.c, q.b * q.d) },
      { id: 'bigbot', name: 'Adds the tops and keeps the larger bottom', what: 'The child picks the larger denominator without converting the fractions.', teach: 'Draw both fractions on equal bars. Ask whether the pieces are the same size before adding.', f: q => frac(q.a + q.c, Math.max(q.b, q.d)) },
      { id: 'one', name: 'Converts only the first fraction', what: 'The child finds the common denominator and converts one fraction, but not the other.', teach: 'Have them write both converted fractions on a new line before adding anything.', f: q => { const L = lcm(q.b, q.d); return frac(q.a * L / q.b + q.c, L); } },
      { id: 'mult', name: 'Multiplies instead of adding', what: 'The child uses the multiplication rule: top times top, bottom times bottom.', teach: 'Have them circle the sign, then estimate: should the answer be more or less than the first fraction?', f: q => frac(q.a * q.c, q.b * q.d) },
    ],
  };

  // ------------------------------------------------------------------- decimals
  const tail = s => s.split('.')[1];
  const pick = (q, score) => (score(q.a) > score(q.b) ? q.a : q.b);
  const decimals = {
    name: 'Comparing decimals', kind: 'choice', hint: 'The larger number',
    text: q => `Which is larger: ${q.a} or ${q.b}?`,
    right: q => pick(q, Number),
    pool() {
      const v = ['0.3', '0.5', '0.7', '0.8', '0.12', '0.25', '0.35', '0.46', '0.62', '0.81', '0.04', '0.06', '0.09', '0.125', '0.375', '0.408', '0.612', '0.704', '0.053', '0.086'], out = [];
      for (const a of v) for (const b of v) if (a !== b && tail(a).length !== tail(b).length) out.push({ a, b });
      return out;
    },
    check: q => { const n = Math.max(tail(q.a).length, tail(q.b).length), p = s => '0.' + tail(s).padEnd(n, '0'); return `Give both the same length: ${p(q.a)} and ${p(q.b)}. Now compare.`; },
    rules: [
      { id: 'longer', name: 'Thinks the longer decimal is larger', what: 'The child reads the digits after the point as a whole number, so 0.35 seems larger than 0.7 because 35 is more than 7.', teach: 'Use money. 0.7 of a rupee is 70 paise and 0.35 is 35 paise. Then write 0.70 and 0.35.', f: q => pick(q, s => tail(s).length) },
      { id: 'shorter', name: 'Thinks the shorter decimal is larger', what: 'The child knows thousandths are smaller than tenths, so decides that any longer decimal must be smaller.', teach: 'Place 0.3 and 0.81 on a number line. More digits means more detail, not a smaller number.', f: q => pick(q, s => -tail(s).length) },
      { id: 'nozero', name: 'Ignores a zero after the point', what: 'The child reads 0.04 as if it were 0.4.', teach: 'Use a place-value chart with columns for tenths and hundredths. Say 0.04 as "no tenths, four hundredths".', f: q => pick(q, s => Number('0.' + tail(s).replace(/^0+/, '')) + 1e-6 * Number(s)) },
      { id: 'smaller', name: 'Chooses the smaller number', what: 'The child compares correctly, but answers the opposite question.', teach: 'Have them underline the word "larger" and read the question aloud.', f: q => pick(q, s => -Number(s)) },
    ],
  };

  const TOPICS = { subtraction, fractions, decimals };

  /** Every explanation the AI considers: no problem, each wrong rule, or something it does not know. */
  const hypotheses = t => [{ id: 'ok', name: 'Understands it', f: t.right }, ...t.rules, { id: 'other', name: 'Something else' }];
  const prior = t => hypotheses(t).map(h => (h.id === 'ok' ? 0.3 : h.id === 'other' ? 0.1 : 0.6 / t.rules.length));

  /** Turns what someone typed into a standard form, or null if it is not a possible answer. */
  function read(t, s) {
    s = String(s === null || s === undefined ? '' : s).trim().replace(/\s*\/\s*/g, '/');
    if (t.kind === 'number') return /^\d{1,6}$/.test(s) ? String(Number(s)) : null;
    if (t.kind === 'choice') return /^0?\.\d{1,4}$/.test(s) ? (s[0] === '.' ? '0' + s : s) : null;
    let m = s.match(/^(\d{1,4})$/); if (m) return String(Number(m[1]));
    m = s.match(/^(\d{1,4})\/(\d{1,4})$/); if (m) return +m[2] ? frac(+m[1], +m[2]) : null;
    m = s.match(/^(\d{1,3})\s+(\d{1,4})\/(\d{1,4})$/); if (m) return +m[3] ? frac(+m[1] * +m[3] + +m[2], +m[3]) : null;
    return null;
  }

  /** Chance of this answer if this explanation were true. */
  function likelihood(t, h, q, ans, slip) {
    const others = t.kind === 'choice' ? 1 : MANY;
    if (h.id === 'other') return t.kind === 'choice' ? 0.5 : ans === t.right(q) ? 0.4 : 0.6 / MANY;
    return h.f(q) === ans ? 1 - slip : slip / others;
  }
  const norm = p => { const s = p.reduce((a, b) => a + b, 0); return p.map(x => x / s); };
  const entropy = p => -p.reduce((a, x) => a + (x > 0 ? x * Math.log2(x) : 0), 0);

  /** Bayes' rule: updates the belief in each explanation after one answer. */
  const update = (t, belief, q, ans, slip = SLIP) => norm(hypotheses(t).map((h, i) => belief[i] * likelihood(t, h, q, ans, slip)));

  // Each rule's answer to each question never changes, so work it out once per topic
  const cache = new Map();
  function table(t) {
    if (!cache.has(t)) {
      const H = hypotheses(t);
      cache.set(t, t.pool().map(q => { const a = H.map(h => (h.f ? h.f(q) : null)), seen = [...new Set(a.filter(x => x !== null))]; return { q, key: t.text(q), like: seen.map(ans => H.map(h => likelihood(t, h, q, ans, SLIP))) }; }));
    }
    return cache.get(t);
  }

  /** Expected drop in uncertainty, in bits, from asking this question. */
  function gain(belief, row, now) {
    let after = 0, covered = 0;
    for (const like of row.like) {
      let p = 0, e = 0;
      for (let i = 0; i < like.length; i++) p += belief[i] * like[i];
      for (let i = 0; i < like.length; i++) { const x = belief[i] * like[i] / p; if (x > 0) e -= x * Math.log2(x); }
      covered += p; after += p * e;
    }
    return now - after - Math.max(0, 1 - covered) * now;
  }

  /** Active learning: chooses the question whose answer should teach us the most. */
  function nextQuestion(t, belief, asked, rand = Math.random) {
    const done = new Set(asked.map(t.text)), now = entropy(belief); let best = null, top = -Infinity;
    for (const row of table(t)) { if (done.has(row.key)) continue; const g = gain(belief, row, now) + rand() * 0.02; if (g > top) { top = g; best = row.q; } }
    return best;
  }

  /** A new question where this wrong rule gives an answer that no other explanation gives. */
  function testQuestion(t, id, asked, rand = Math.random) {
    const done = new Set(asked.map(t.text)), rule = t.rules.find(r => r.id === id);
    const c = t.pool().filter(q => !done.has(t.text(q)) && rule.f(q) !== t.right(q));
    const uniq = c.filter(q => t.rules.every(r => r === rule || r.f(q) !== rule.f(q)));
    const from = uniq.length ? uniq : c; return from[Math.floor(rand() * from.length)];
  }
  function practice(t, id, n, rand = Math.random) {
    const out = []; while (out.length < n) out.push(testQuestion(t, id, out, rand)); return out;
  }

  /** One fixed worksheet for a whole class, chosen so that every pair of explanations is told apart. */
  function worksheet(t, n = 8) {
    const r = rng(8), pool = t.pool().map(q => [r(), q]).sort((a, b) => a[0] - b[0]).map(x => x[1]); // mixed, so the sums look varied
    const H = hypotheses(t).filter(h => h.f), ans = pool.map(q => H.map(h => h.f(q))), pairs = [];
    for (let i = 0; i < H.length; i++) for (let j = 0; j < i; j++) pairs.push([i, j, 0]);
    const used = [];
    while (used.length < n) {
      let best = -1, top = -1;
      pool.forEach((q, k) => { if (used.includes(k)) return; let s = 0; for (const [i, j, c] of pairs) if (ans[k][i] !== ans[k][j]) s += 1 / (4 ** c); if (s > top + 1e-9) { top = s; best = k; } });
      used.push(best); for (const p of pairs) if (ans[best][p[0]] !== ans[best][p[1]]) p[2]++;
    }
    return used.map(k => pool[k]);
  }

  /**
   * Diagnoses a class together with the EM algorithm. It learns from the answers
   * themselves how common each mistake is in this class and how careless the
   * class is, and uses that to judge the unclear cases.
   */
  function diagnoseClass(t, sheet, students) {
    const H = hypotheses(t), p0 = prior(t); let w = p0.slice(), slip = SLIP, post = [];
    for (let it = 0; it < 40; it++) {
      post = students.map(s => norm(H.map((h, i) => sheet.reduce((p, q, k) => (s[k] === null || s[k] === undefined ? p : p * likelihood(t, h, q, s[k], slip)), w[i]))));
      w = norm(H.map((_, i) => 4 * p0[i] + post.reduce((a, p) => a + p[i], 0)));
      let miss = 2, all = 20;
      students.forEach((s, n) => sheet.forEach((q, k) => { if (s[k] === null || s[k] === undefined) return; H.forEach((h, i) => { if (h.f) { all += post[n][i]; if (h.f(q) !== s[k]) miss += post[n][i]; } }); }));
      slip = Math.min(0.3, Math.max(0.02, miss / all));
    }
    return { post, weights: w, slip };
  }

  function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

  /** A simulated child: follows one rule, with careless errors. Used for the demo class and benchmark. */
  function simulate(t, id, q, slip, rand) {
    const h = hypotheses(t).find(x => x.id === id), a = h.f(q);
    if (rand() >= slip) return a;
    if (t.kind === 'choice') return a === q.a ? q.b : q.a;
    if (t.kind === 'number') return String(Math.max(0, Number(a) + (rand() < 0.5 ? 1 : -1) * (rand() < 0.5 ? 1 : 10)));
    const [n, d] = a.split('/').map(Number); return frac(n + 1, d || 1);
  }

  return { TOPICS, SLIP, hypotheses, prior, read, likelihood, update, entropy, nextQuestion, testQuestion, practice, worksheet, diagnoseClass, simulate, rng };
});
