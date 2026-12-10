'use strict';
// Siete Vidas: reglas (sin dibujo ni red, para poder simular partidas). Solo el anfitrión tiene el estado completo;
// cada jugador recibe view(G, p), que oculta las cargas que no conoce.
// La pistola trae cargas con agua y vacías: se sabe cuántas hay de cada una, no el orden.
// En tu turno usas los objetos que quieras y luego disparas: a otro gato o a ti mismo.
//   · Agua: el gato al que apuntaste pierde 1 vida (2 con hielo) y pasa el turno.
//   · Vacía contra otro gato: pasa el turno.  · Vacía contra ti: ¡sigues jugando!
// 3 rondas, cada una con más vidas; desde la ronda 2 cada carga reparte objetos. Gana la partida quien gane 2 rondas.
// En la última ronda, con 2 vidas o menos estás en zona de peligro: ya no te puedes curar.
(function (root) {
  const ROUNDS = [{ lives: 2, items: 0 }, { lives: 3, items: 2 }, { lives: 5, items: 3 }], MAX_ITEMS = 6, WIN = 2, DANGER = 2;
  const ITEMS = {
    monoculo: { name: 'Monóculo', desc: 'Ves si la carga de ahora trae agua.', w: 5 },
    sardina: { name: 'Sardina', desc: 'Recuperas 1 vida.', w: 4 },
    pimienta: { name: 'Pimienta', desc: 'Estornudas: la carga de ahora sale al aire y todos ven qué era.', w: 4 },
    hielo: { name: 'Hielo', desc: 'Tu próximo disparo moja doble: quita 2 vidas.', w: 3 },
    ovillo: { name: 'Ovillo', desc: 'Enredas a un gato: pierde su próximo turno.', w: 3, target: true },
    bola: { name: 'Bola de cristal', desc: 'Te muestra una carga del futuro.', w: 3 },
    espejo: { name: 'Espejo', desc: 'La carga de ahora se vuelve lo contrario.', w: 3 },
    robo: { name: 'Zarpazo', desc: 'Le quitas un objeto a otro gato y lo usas al instante.', w: 2, target: true },
    leche: { name: 'Leche vencida', desc: 'Pura suerte: +2 vidas o −1 vida.', w: 2 },
    remolino: { name: 'Remolino', desc: 'Los turnos cambian de sentido.', w: 2, multi: true },
  };
  const CHAT = ['¡Miau!', 'Jajaja', 'Grrr…', 'Te tengo', 'Te voy a mojar', '¡Buena!', 'Uy…', 'Suerte'];

  const shuffle = (a, R) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const alive = G => G.players.map((p, i) => i).filter(i => !G.players[i].out);
  const danger = (G, p) => G.round === ROUNDS.length && G.players[p].lives <= DANGER;
  function pickItem(G, R) {
    const multi = alive(G).length >= 3, k = Object.keys(ITEMS).filter(x => !ITEMS[x].multi || multi), tot = k.reduce((a, x) => a + ITEMS[x].w, 0);
    let v = R() * tot; for (const x of k) { v -= ITEMS[x].w; if (v <= 0) return x; } return k[0];
  }

  function create(players, R) {
    R = R || Math.random;
    const G = { players: players.map((p, i) => ({ name: p.name, cat: i, lives: 0, max: 0, items: [], tied: 0, out: false, wins: 0 })),
      round: 0, load: 0, queue: [], orig: [], flip: new Set(), idx: 0, know: [], turn: Math.floor(R() * players.length), dir: 1, saw: 0,
      phase: 'play', seq: 0, last: null, winner: null, gain: players.map(() => []), shown: null, skipped: [] };
    newRound(G, R); return G;
  }
  function newRound(G, R) {
    G.round++; const r = ROUNDS[G.round - 1];
    G.players.forEach(P => { P.lives = P.max = r.lives; P.items = []; P.tied = 0; P.out = false; });
    G.dir = 1; G.saw = 0; G.load = 0; newLoad(G, R);
  }
  function newLoad(G, R) {
    G.load++; const r = G.round, lo = [2, 3, 4][r - 1], hi = [4, 6, 8][r - 1], n = lo + Math.floor(R() * (hi - lo + 1));
    const bad = Math.max(1, Math.min(n - 1, Math.round(n * (0.35 + R() * 0.3))));
    G.queue = shuffle(Array.from({ length: n }, (_, i) => (i < bad ? 1 : 0)), R); G.orig = G.queue.slice(); G.flip = new Set(); G.idx = 0;
    G.know = G.players.map(() => new Set()); G.shown = { n, bad }; G.gain = G.players.map(() => []);
    const per = ROUNDS[r - 1].items;
    if (per) alive(G).forEach(p => { for (let k = 0; k < per && G.players[p].items.length < MAX_ITEMS; k++) { const t = pickItem(G, R); G.players[p].items.push(t); G.gain[p].push(t); } });
  }
  // pasa al siguiente gato vivo en el sentido actual; el que está enredado pierde ese turno
  function nextTurn(G) {
    const n = G.players.length; let t = G.turn; G.skipped = [];
    for (let guard = 0; guard < n * 3; guard++) {
      t = (t + G.dir + n) % n; const P = G.players[t];
      if (P.out) continue;
      if (P.tied) { P.tied = 0; G.skipped.push(t); continue; }
      break;
    }
    G.turn = t; G.saw = 0;
  }
  function hurt(G, p, n) {
    const P = G.players[p]; P.lives = Math.max(0, P.lives - n);
    if (P.lives === 0) { P.out = true; P.tied = 0; return { dmg: n, lives: 0, out: true }; }
    return { dmg: n, lives: P.lives };
  }
  // ¿terminó la ronda? Entonces suma la victoria y arranca la siguiente (o termina la partida)
  function endCheck(G, R, L) {
    const l = alive(G); if (l.length > 1) return false;
    const w = l[0]; G.players[w].wins++; L.roundWin = w;
    if (G.players[w].wins >= WIN || G.round >= ROUNDS.length) {
      const top = Math.max(...G.players.map(P => P.wins)), best = G.players.map((P, i) => i).filter(i => G.players[i].wins === top);
      G.phase = 'over'; G.winner = best.includes(w) ? w : best[0]; return true;
    }
    newRound(G, R); G.turn = (w + 1) % G.players.length; L.newLoad = 1; return true;
  }
  function afterHurt(G, R, L) { if (endCheck(G, R, L)) return; if (L.out && L.hitWho === G.turn) { nextTurn(G); L.skip = G.skipped; } }
  // ¿se puede usar este objeto ahora? Devuelve el motivo si no (para los botones y para validar a quien juega por red)
  function why(G, p, k, to) {
    const P = G.players[p], live = alive(G);
    if (k === 'sardina') { if (danger(G, p)) return 'Zona de peligro: ya no te puedes curar'; if (P.lives >= P.max) return 'Ya tienes todas tus vidas'; }
    if (k === 'hielo' && G.saw) return 'El hielo ya está en la pistola';
    if (k === 'remolino' && live.length < 3) return 'Solo sirve con 3 gatos o más';
    if (k === 'ovillo') { const ok = live.filter(i => i !== p && !G.players[i].tied); if (!ok.length) return 'No hay a quién enredar'; if (to !== undefined && !ok.includes(to)) return 'Ese gato no se puede enredar'; }
    if (k === 'robo' && !live.some(i => i !== p && G.players[i].items.some(x => x !== 'robo'))) return 'Nadie tiene objetos para quitar';
    return null;
  }
  // efecto del objeto k para el jugador p (ya validado)
  function apply(G, p, k, to, R, L) {
    const P = G.players[p];
    if (k === 'monoculo') { G.know[p].add(G.idx); L.pos = 0; }
    else if (k === 'sardina') { P.lives++; L.heal = 1; }
    else if (k === 'pimienta') { L.bad = !!G.queue[G.idx]; G.idx++; if (G.idx >= G.queue.length) { newLoad(G, R); L.newLoad = 1; } }
    else if (k === 'hielo') G.saw = 1;
    else if (k === 'ovillo') { G.players[to].tied = 1; L.tie = to; }
    else if (k === 'bola') { const rest = G.queue.length - G.idx, j = rest <= 1 ? G.idx : G.idx + 1 + Math.floor(R() * (rest - 1)); G.know[p].add(j); L.pos = j - G.idx; }
    else if (k === 'espejo') { G.queue[G.idx] ^= 1; if (G.flip.has(G.idx)) G.flip.delete(G.idx); else G.flip.add(G.idx); }
    else if (k === 'remolino') G.dir = -G.dir;
    else if (k === 'leche') {
      if (R() < 0.4) { const h = danger(G, p) ? 0 : Math.min(2, P.max - P.lives); P.lives += h; L.good = true; L.heal = h; }
      else { L.good = false; L.hitWho = p; Object.assign(L, hurt(G, p, 1)); }
    }
  }

  // Aplica una acción del jugador p. Devuelve false si no es válida (los datos de la red no son de fiar).
  function act(G, p, a, R) {
    R = R || Math.random;
    if (!a || G.phase !== 'play' || G.turn !== p || !G.players[p] || G.players[p].out) return false;
    if (a.t === 'shoot') {
      const to = a.to; if (!Number.isInteger(to) || !G.players[to] || G.players[to].out) return false;
      const bad = !!G.queue[G.idx], dmg = bad ? 1 + G.saw : 0; G.idx++; G.saw = 0;
      const L = { type: 'shot', who: p, to, bad, dmg, self: to === p, seq: ++G.seq };
      if (bad) Object.assign(L, hurt(G, to, dmg));
      G.last = L;
      if (endCheck(G, R, L)) return true;
      if (bad || to !== p) { nextTurn(G); L.skip = G.skipped; } else L.extra = true;
      if (G.idx >= G.queue.length) { newLoad(G, R); L.newLoad = 1; }
      return true;
    }
    if (a.t === 'item') {
      const P = G.players[p], i = P.items.indexOf(a.k); if (i < 0 || !ITEMS[a.k]) return false;
      const L = { type: 'item', who: p, k: a.k };
      if (a.k === 'robo') {
        const v = G.players[a.to]; if (!v || a.to === p || v.out) return false;
        const j = v.items.indexOf(a.item); if (j < 0 || a.item === 'robo') return false;
        let to2 = a.to2; if (a.item === 'ovillo' && !Number.isInteger(to2)) to2 = v.tied ? alive(G).find(x => x !== p && !G.players[x].tied) : a.to;
        if (why(G, p, a.item, a.item === 'ovillo' ? to2 : undefined)) return false;
        P.items.splice(i, 1); v.items.splice(j, 1); L.to = a.to; L.item = a.item; L.seq = ++G.seq;
        apply(G, p, a.item, to2, R, L); G.last = L; if (a.item === 'leche' && !L.good) afterHurt(G, R, L); return true;
      }
      if (why(G, p, a.k, a.k === 'ovillo' ? a.to : undefined)) return false;
      if (a.k === 'ovillo' && !Number.isInteger(a.to)) return false;
      P.items.splice(i, 1); L.seq = ++G.seq;
      apply(G, p, a.k, a.to, R, L); G.last = L; if (a.k === 'leche' && !L.good) afterHurt(G, R, L); return true;
    }
    return false;
  }

  function view(G, p) {
    const left = G.queue.length - G.idx, fuzzy = [...G.flip].some(i => i >= G.idx), seen = [];
    for (let i = G.idx; i < G.queue.length; i++) if (G.know[p] && G.know[p].has(i)) seen.push({ i: i - G.idx, bad: !!G.queue[i] });
    return { round: G.round, rounds: ROUNDS.length, load: G.load, left, bad: fuzzy ? null : G.queue.slice(G.idx).filter(Boolean).length, seen,
      turn: G.turn, dir: G.dir, saw: G.saw, phase: G.phase, winner: G.winner, last: G.last, me: p, gain: G.gain, shown: G.shown, per: ROUNDS[G.round - 1].items,
      players: G.players.map((x, i) => ({ name: x.name, cat: x.cat, lives: x.lives, max: x.max, items: x.items.slice(), tied: x.tied, out: x.out, wins: x.wins, danger: danger(G, i) })) };
  }

  // Bots. style: 'lista' (la normal), 'rival' (siempre dispara a otro, sin objetos), 'azar'.
  function bot(G, p, R, style) {
    R = R || Math.random; style = style || 'lista';
    const P = G.players[p], it = P.items, riv = alive(G).filter(i => i !== p), has = k => it.includes(k), kn = G.know[p];
    const cur = kn.has(G.idx) ? G.queue[G.idx] : null;
    let unk = 0, wUnk = 0; for (let i = G.idx; i < G.queue.length; i++) if (!kn.has(i)) { unk++; wUnk += G.orig[i]; }
    const pBad = cur !== null ? cur : unk ? wUnk / unk : 0;
    const weakest = () => { const m = Math.min(...riv.map(i => G.players[i].lives)), w = riv.filter(i => G.players[i].lives === m); return w[Math.floor(R() * w.length)]; };
    const shoot = to => ({ t: 'shoot', to }), use = (k, x) => Object.assign({ t: 'item', k }, x || {});
    if (style === 'rival') return shoot(weakest());
    if (style === 'azar') {
      if (it.length && R() < 0.35) { const k = it[Math.floor(R() * it.length)], o = riv[Math.floor(R() * riv.length)]; if (k === 'robo') { const it2 = G.players[o].items.filter(x => x !== 'robo'); if (it2.length) return use(k, { to: o, item: it2[0] }); } else if (!why(G, p, k, k === 'ovillo' ? o : undefined)) return use(k, { to: o }); }
      const all = alive(G); return shoot(all[Math.floor(R() * all.length)]);
    }
    const ok = k => has(k) && !why(G, p, k);
    const stealable = k => riv.find(i => G.players[i].items.includes(k));
    const steal = k => { if (!has('robo') || why(G, p, k)) return null; const o = stealable(k); return o === undefined ? null : use('robo', { to: o, item: k }); };
    const nextRival = () => { const n = G.players.length; for (let s = 1; s < n; s++) { const t = (p + G.dir * s + n * 2) % n; if (riv.includes(t) && !G.players[t].tied) return t; } return undefined; };
    if (ok('sardina')) return use('sardina');
    if (ok('leche') && P.lives <= P.max - 2 && P.lives >= 2 && !danger(G, p) && R() < 0.5) return use('leche');
    if (cur === null) {
      if (ok('monoculo')) return use('monoculo');
      const s = steal('monoculo'); if (s) return s;
      if (ok('bola') && G.queue.length - G.idx >= 3 && R() < 0.5) return use('bola');
    }
    if (cur === 1) {
      if (ok('hielo')) return use('hielo');
      { const s = !G.saw && steal('hielo'); if (s) return s; }
      if (ok('ovillo') && R() < 0.8) { const t = nextRival(); if (t !== undefined) return use('ovillo', { to: t }); }
      return shoot(weakest());
    }
    if (cur === 0) {
      if (ok('espejo')) return use('espejo');
      const s = steal('espejo'); if (s) return s;
      return shoot(p);
    }
    if (ok('pimienta') && pBad >= 0.3 && pBad <= 0.7 && R() < 0.55) return use('pimienta');
    if (ok('remolino') && R() < 0.1) return use('remolino');
    if (pBad > 0.5) { if (ok('hielo') && pBad >= 0.75) return use('hielo'); return shoot(weakest()); }
    if (pBad < 0.5) return shoot(p);
    return R() < 0.5 ? shoot(weakest()) : shoot(p);
  }

  const api = { ROUNDS, MAX_ITEMS, WIN, ITEMS, CHAT, create, act, view, bot, alive, why };
  if (typeof module !== 'undefined') module.exports = api; else root.SIETE = api;
})(typeof window !== 'undefined' ? window : globalThis);
