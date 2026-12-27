const test = require('node:test'), assert = require('node:assert'), W = require('./engine.js');
const T = Object.values(W.TOPICS), S = W.TOPICS.subtraction, F = W.TOPICS.fractions, D = W.TOPICS.decimals;
const by = (t, id) => t.rules.find(r => r.id === id).f;

test('wrong subtraction rules match answers worked out by hand', () => {
  const q = { a: 302, b: 157 };
  assert.equal(S.right(q), '145'); assert.equal(by(S, 'flip')(q), '255'); assert.equal(by(S, 'nodec')(q), '255');
  assert.equal(by(S, 'nodec')({ a: 352, b: 127 }), '235'); assert.equal(by(S, 'flip')({ a: 352, b: 127 }), '235');
  assert.equal(by(S, 'flip')({ a: 341, b: 158 }), '217'); assert.equal(by(S, 'nodec')({ a: 341, b: 158 }), '293');
  assert.equal(by(S, 'zero9')(q), '245'); assert.equal(by(S, 'skip0')(q), '55'); assert.equal(by(S, 'zeroN')({ a: 340, b: 125 }), '225');
  assert.equal(by(S, 'write0')(q), '200'); assert.equal(by(S, 'add')(q), '459');
});
test('wrong fraction rules match answers worked out by hand', () => {
  const q = { a: 1, b: 4, c: 1, d: 6 };
  assert.equal(F.right(q), '5/12'); assert.equal(by(F, 'both')(q), '1/5'); assert.equal(by(F, 'keeptop')(q), '1/6');
  assert.equal(by(F, 'multbot')(q), '1/12'); assert.equal(by(F, 'bigbot')(q), '1/3'); assert.equal(by(F, 'one')(q), '1/3'); assert.equal(by(F, 'mult')(q), '1/24');
});
test('wrong decimal rules match answers worked out by hand', () => {
  const q = { a: '0.35', b: '0.7' }; assert.equal(D.right(q), '0.7'); assert.equal(by(D, 'longer')(q), '0.35'); assert.equal(by(D, 'shorter')(q), '0.7'); assert.equal(by(D, 'smaller')(q), '0.35');
  assert.equal(by(D, 'nozero')({ a: '0.04', b: '0.125' }), '0.04'); assert.equal(by(D, 'nozero')(q), '0.7');
});
test('every rule gives a readable answer on every question', () => { for (const t of T) for (const q of t.pool()) for (const h of W.hypotheses(t)) if (h.f) { const a = h.f(q); assert.equal(W.read(t, a), a, t.text(q) + ' ' + h.id + ' ' + a); } });
test('every wrong rule can be told apart from the others and from the right method', () => { for (const t of T) { const s = W.worksheet(t), H = W.hypotheses(t).filter(h => h.f); for (const a of H) for (const b of H) if (a !== b) assert.ok(s.filter(q => a.f(q) !== b.f(q)).length >= 2, `${t.name} ${a.id} ${b.id}`); } });
test('typed answers are read correctly', () => { assert.equal(W.read(F, ' 2 / 4 '), '1/2'); assert.equal(W.read(F, '1 1/2'), '3/2'); assert.equal(W.read(F, '1/0'), null); assert.equal(W.read(S, '045'), '45'); assert.equal(W.read(S, 'abc'), null); assert.equal(W.read(S, ''), null); assert.equal(W.read(D, '.7'), '0.7'); });
test('beliefs always add up to 1', () => { for (const t of T) { let b = W.prior(t); for (const q of t.pool().slice(0, 8)) { b = W.update(t, b, q, t.rules[0].f(q)); assert.ok(Math.abs(b.reduce((x, y) => x + y, 0) - 1) < 1e-9); } } });
test('a child with no careless errors is diagnosed correctly within 12 questions, for every rule', () => { for (const t of T) for (const h of W.hypotheses(t)) if (h.f) { const r = W.rng(5); let b = W.prior(t); const asked = []; while (asked.length < 12) { const q = W.nextQuestion(t, b, asked, r); asked.push(q); b = W.update(t, b, q, h.f(q)); } assert.equal(W.hypotheses(t)[b.indexOf(Math.max(...b))].id, h.id, t.name + ' ' + h.id); } });
test('random answers are reported as unknown, not forced into a rule', () => { const r = W.rng(9); let b = W.prior(S); const asked = []; for (let i = 0; i < 8; i++) { const q = W.nextQuestion(S, b, asked, r); asked.push(q); b = W.update(S, b, q, String(Math.floor(r() * 90) + 700)); } assert.equal(W.hypotheses(S)[b.indexOf(Math.max(...b))].id, 'other'); });
test('test and practice questions always expose the mistake', () => { for (const t of T) for (const h of t.rules) for (const q of W.practice(t, h.id, 4, W.rng(3))) assert.notEqual(h.f(q), t.right(q)); });
