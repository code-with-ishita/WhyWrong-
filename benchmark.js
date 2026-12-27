// Simulated children with careless errors. Compares the AI's chosen questions with random ones,
// and class diagnosis with and without learning from the class. Run: npm run benchmark
const W = require('./engine.js'), N = 60;
const top = b => b.indexOf(Math.max(...b)), pct = x => (100 * x).toFixed(1) + '%';
for (const t of Object.values(W.TOPICS)) {
  const H = W.hypotheses(t), ids = H.filter(h => h.f).map(h => h.id), out = {};
  for (const mode of ['chosen', 'random']) {
    const r = W.rng(42), hit = {}; let n = 0;
    for (const id of ids) for (let k = 0; k < N; k++) {
      let b = W.prior(t); const asked = []; n++;
      for (let i = 1; i <= 10; i++) {
        const pool = t.pool(), q = mode === 'chosen' ? W.nextQuestion(t, b, asked, r) : pool[Math.floor(r() * pool.length)];
        asked.push(q); b = W.update(t, b, q, W.simulate(t, id, q, 0.1, r));
        if (H[top(b)].id === id) hit[i] = (hit[i] || 0) + 1;
      }
    }
    out[mode] = [4, 6, 8, 10].map(i => pct((hit[i] || 0) / n));
  }
  console.log(`\n${t.name}: correct diagnosis after 4, 6, 8, 10 questions (10% careless errors)`); console.log('  AI-chosen:', out.chosen.join('  ')); console.log('  random:   ', out.random.join('  '));
  const sheet = W.worksheet(t), r = W.rng(7); let a = 0, b = 0, n = 0;
  for (let c = 0; c < 100; c++) {
    const pop = ['ok', ids[1 + Math.floor(r() * (ids.length - 1))], ids[1 + Math.floor(r() * (ids.length - 1))]];
    const truth = Array.from({ length: 30 }, () => pop[Math.floor(r() * 3)]), kids = truth.map(id => sheet.map(q => W.simulate(t, id, q, 0.15, r)));
    const em = W.diagnoseClass(t, sheet, kids).post;
    kids.forEach((s, i) => { let p = W.prior(t); sheet.forEach((q, k) => { p = W.update(t, p, q, s[k]); }); n++; a += H[top(p)].id === truth[i]; b += H[top(em[i])].id === truth[i]; });
  }
  console.log(`  class of 30, 8-question worksheet, 15% careless: each child alone ${pct(a / n)}, learning from the class ${pct(b / n)}`);
}
