// Simula partidas de Siete Vidas. Comprueba que pensar sirve: la bot "lista" (usa objetos y se dispara cuando conviene)
// debe ganarle a "rival" (siempre dispara a otro) y a "azar". Uso: node tools/siete-sim.cjs [partidas]
const C = require('../siete/js/core.js');
const N = Number(process.argv[2] || 1000), styles = ['lista', 'rival', 'azar'];
let seed = 7; const R = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
const use = {}; let bad = 0;
function play(st) {
  const G = C.create(st.map((s, i) => ({ name: 'p' + i })), R); let acts = 0;
  while (G.phase !== 'over' && acts < 4000) {
    const p = G.turn, a = C.bot(G, p, R, st[p]);
    if (C.act(G, p, a, R)) { if (a.t === 'item') use[a.k] = (use[a.k] || 0) + 1; }
    else { bad++; C.act(G, p, { t: 'shoot', to: C.alive(G).find(i => i !== p) }, R); }
    acts++;
  }
  if (G.phase !== 'over') throw new Error('partida sin fin');
  return { w: G.winner, rounds: G.round, acts };
}
console.log('Duelo 1 contra 1 frente a "lista" (' + N + ' partidas; 50 % sería parejo):');
for (const s of styles) { let w = 0; for (let i = 0; i < N; i++) { const a = i % 2, st = a ? ['lista', s] : [s, 'lista']; if (play(st).w === a) w++; } console.log(' ', s.padEnd(6), (w / N * 100).toFixed(1) + ' %'); }
console.log('Mesa de 4: un jugador con esa estrategia y 3 "lista" (25 % sería parejo):');
let rounds = 0, acts = 0, games = 0;
for (const s of styles) { let w = 0; for (let i = 0; i < N; i++) { const a = i % 4, st = ['lista', 'lista', 'lista', 'lista']; st[a] = s; const r = play(st); if (r.w === a) w++; rounds += r.rounds; acts += r.acts; games++; } console.log(' ', s.padEnd(6), (w / N * 100).toFixed(1) + ' %'); }
console.log('Promedio por partida de 4:', (rounds / games).toFixed(2), 'rondas,', (acts / games).toFixed(0), 'acciones');
console.log('Objetos usados:', Object.entries(use).sort((a, b) => b[1] - a[1]).map(([k, n]) => k + ' ' + n).join(', '));
console.log('Acciones rechazadas de bots:', bad);
