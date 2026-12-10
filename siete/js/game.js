'use strict';
// Siete Vidas: pantallas, mesa y flujo de la partida. Reglas en core.js, dibujos en art.js, sala online en net.js y mesa 3D en scene3d.js.
(() => {
  const C = window.SIETE, NET = window.SieteNet, A = window.SieteArt, $ = s => document.querySelector(s), app = $('#app');
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const FUR = [['#f3e6d2', '#5a4032'], ['#8d93a3', '#4d5263'], ['#ff9f43', '#c96a12'], ['#3a3a46', '#1c1c24']];
  const cat = (i, sad) => { const [a, b] = FUR[i % 4]; return '<svg viewBox="0 0 64 60" aria-hidden="true"><path d="M10 28 L12 4 L28 16 Q32 15 36 16 L52 4 L54 28 Q58 52 32 54 Q6 52 10 28Z" fill="' + a + '" stroke="#0f0b1a" stroke-width="2.5" stroke-linejoin="round"/><path d="M15 12 L16 22 L23 17Z M49 12 L48 22 L41 17Z" fill="' + b + '"/>' + (sad ? '<path d="M18 30l8 6M26 30l-8 6M38 30l8 6M46 30l-8 6" stroke="#0f0b1a" stroke-width="3" stroke-linecap="round"/>' : '<circle cx="23" cy="32" r="5.500" fill="#ffe27d" stroke="#0f0b1a" stroke-width="2"/><circle cx="41" cy="32" r="5.500" fill="#ffe27d" stroke="#0f0b1a" stroke-width="2"/><ellipse cx="23" cy="32" rx="1.800" ry="4" fill="#0f0b1a"/><ellipse cx="41" cy="32" rx="1.800" ry="4" fill="#0f0b1a"/>') + '<path d="M29 41l3 3 3-3z" fill="#e5788f"/><path d="M6 40l12 1M6 46l12-2M58 40l-12 1M58 46l-12-2" stroke="#0f0b1a" stroke-width="1.400"/></svg>'; };
  let myName = 'Gato', host = null, guest = null, G = null, V = null, lastSeq = 0, loadKey = '', chatOpen = false, timer = 0, timeLeft = 0, busyUntil = 0, botT = 0, queued = 0, holdT = 0, aiming = null, lvHold = {}, tickT = 0, limit = 0;
  try { const P = window.parent !== window && window.parent.GGAccount; if (P && P.profile) myName = P.profile.username; else myName = localStorage.getItem('siete_name') || myName; } catch (e) { /* nada */ }

  // ------------------------------------------------------------ sonido
  let ac = null, drone = null;
  function tone(f, d, type, v, at) { try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume(); const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + (at || 0); o.type = type || 'sine'; o.frequency.setValueAtTime(f, t); g.gain.setValueAtTime(v || 0.06, t); g.gain.exponentialRampToValueAtTime(0.0001, t + d); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + d + 0.02); } catch (e) { /* sin audio */ } }
  function ambient() { try { tone(1, 0.01); if (drone || !ac) return; drone = ac.createGain(); drone.gain.value = 0.022; for (const f of [55, 82.4, 110.7]) { const o = ac.createOscillator(); o.type = 'triangle'; o.frequency.value = f; o.connect(drone); o.start(); } drone.connect(ac.destination); } catch (e) { /* nada */ } }
  function noise(len, freq, vol) { try { tone(1, 0.01); const n = ac.sampleRate * len, b = ac.createBuffer(1, n, ac.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n); const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = b; f.type = 'bandpass'; f.frequency.value = freq; g.gain.value = vol; s.connect(f).connect(g).connect(ac.destination); s.start(); } catch (e) { /* sin audio */ } }
  const splash = () => { noise(0.6, 1800, 0.5); tone(90, 0.4, 'sine', 0.1); };
  const click = () => { tone(1400, 0.03, 'square', 0.09); tone(900, 0.04, 'square', 0.06, 0.05); };
  const heart = at => { tone(64, 0.15, 'sine', 0.2, at); tone(52, 0.16, 'sine', 0.15, (at || 0) + 0.16); };   // latido de suspenso
  const chime = up => { tone(up ? 660 : 330, 0.12, 'triangle', 0.08); tone(up ? 990 : 247, 0.2, 'triangle', 0.08, 0.12); };
  const buzz = p => { try { if (navigator.vibrate && (!navigator.userActivation || navigator.userActivation.hasBeenActive)) navigator.vibrate(p); } catch (e) { /* nada */ } };

  // ------------------------------------------------------------ pantallas de inicio
  const exit = () => { leave(); window.parent.postMessage({ gg: 'exit' }, location.origin); };
  function leave() { clearInterval(timer); clearInterval(tickT); aiming = null; clearTimeout(botT); clearTimeout(queued); if (host) host.close(); if (guest) guest.close(); host = guest = null; G = V = null; lastSeq = 0; loadKey = ''; }
  function home(msg) {
    leave(); if (window.Siete3D) window.Siete3D.hide();
    app.className = 'scr';
    app.innerHTML = '<button class="back" id="out">‹</button><div class="logo"><div class="moon"></div>' + cat(0) + '<h1>SIETE<br><span>VIDAS</span></h1><p>Una pistola de agua, cargas que no se ven y hasta 4 gatos que odian mojarse.</p></div>' + (msg ? '<p class="err">' + esc(msg) + '</p>' : '') +
      '<label class="lb">Tu nombre<input id="nm" maxlength="14" value="' + esc(myName) + '" autocomplete="off"></label><button class="b gold" id="make">Crear sala</button><div class="row"><input id="code" maxlength="5" placeholder="CÓDIGO" autocomplete="off"><button class="b" id="join">Unirme</button></div><button class="b" id="solo">Practicar contra bots</button><button class="lnk" id="how">¿Cómo se juega?</button>';
    const nm = () => { myName = NET.clean($('#nm').value); try { localStorage.setItem('siete_name', myName); } catch (e) { /* nada */ } ambient(); };
    $('#out').onclick = exit; $('#how').onclick = () => howTo();
    $('#make').onclick = () => { nm(); makeRoom(); };
    $('#solo').onclick = () => { nm(); practice(); };
    $('#join').onclick = () => { nm(); const c = $('#code').value.trim(); if (c.length < 5) { $('#code').focus(); return; } joinRoom(c); };
  }
  function howTo(after) {
    const caps = '<div class="how-caps">' + [1, 1, 0, 0, 0].map(w => '<i class="cap img">' + A.prop(w ? 'carga-agua' : 'carga-vacia') + '</i>').join('') + '</div>';
    const cards = [
      [caps, 'La pistola trae cargas con <b>agua</b> y <b>vacías</b>. Sabes cuántas hay de cada una, no el orden.'],
      ['<div class="how-art">' + A.prop('pistola') + '</div>', 'En tu turno disparas <b>a otro gato</b> o <b>a ti</b>. Si te disparas y sale vacía, <b>juegas otra vez</b>.'],
      ['<div class="how-items">' + A.item('monoculo') + A.item('hielo') + A.item('sardina') + '</div>', 'Desde la ronda 2 recibes <b>objetos</b>. Úsalos antes de disparar: ver la carga, mojar doble, curarte…'],
      ['<div class="how-art">' + A.icon('corona') + '</div>', 'Gana la ronda el último gato seco. <b>Gana la partida</b> quien gane 2 de las 3 rondas.'],
    ];
    let i = 0;
    const show = () => { const m = $('#modal'); m.hidden = false; m.innerHTML = '<div class="how">' + cards[i][0] + '<p>' + cards[i][1] + '</p><div class="dots">' + cards.map((_, k) => '<i class="' + (k === i ? 'on' : '') + '"></i>').join('') + '</div><button class="b gold">' + (i < cards.length - 1 ? 'Seguir' : '¡A jugar!') + '</button></div>'; m.querySelector('button').onclick = () => { if (++i < cards.length) show(); else { m.hidden = true; if (after) after(); } }; };
    show();
  }
  const once = fn => { let seen = false; try { seen = localStorage.getItem('siete_how2') === '1'; localStorage.setItem('siete_how2', '1'); } catch (e) { /* nada */ } if (seen) fn(); else howTo(fn); };
  function wait(t) { app.className = 'scr'; app.innerHTML = '<div class="logo"><div class="spin"></div><p>' + esc(t) + '</p></div>'; }
  async function makeRoom() {
    wait('Creando la sala…');
    host = new NET.Host(myName, hostEvents);
    try { await host.open(); lobby(); } catch (e) { home(e.message); }
  }
  function practice() { host = new NET.Host(myName, hostEvents); host.addBot(); host.addBot(); host.addBot(); once(startGame); }
  async function joinRoom(code) {
    wait('Entrando a la sala…');
    guest = new NET.Guest(myName, { onmsg: guestMsg, onerror: t => home(t) });
    try { await guest.join(code); } catch (e) { home(e.message); }
  }
  function link(code) { const b = location.href.replace(/siete\/index\.html.*$/, ''); return b + '?juego=siete&sala=' + code; }
  function lobby(seats, code) {
    const isHost = !!host, list = isHost ? host.seats : seats, c = isHost ? host.code : code;
    app.className = 'scr';
    app.innerHTML = '<button class="back" id="out">‹</button><h2>Sala</h2><div class="codebox"><small>Código</small><b>' + esc(c) + '</b></div>' + (isHost ? '<button class="b gold" id="inv">Invitar amigos</button>' : '') +
      '<ul class="seats">' + list.map((s, i) => '<li><span class="cat">' + cat(i) + '</span><b>' + esc(s.name) + '</b><small>' + (i === 0 ? 'Anfitrión' : s.bot ? 'Bot' : 'Listo') + '</small>' + (isHost && i ? '<button data-k="' + i + '">✕</button>' : '') + '</li>').join('') + Array.from({ length: NET.MAX - list.length }, () => '<li class="free">Silla libre</li>').join('') + '</ul>' +
      (isHost ? (list.length < NET.MAX ? '<button class="b" id="bot">Agregar bot</button>' : '') + '<button class="b gold" id="go"' + (list.length < 2 ? ' disabled' : '') + '>Empezar la partida</button>' : '<p class="muted">Esperando a que el anfitrión empiece…</p>');
    $('#out').onclick = () => home();
    if (!isHost) return;
    $('#inv').onclick = async () => { const u = link(c); try { if (navigator.share) { await navigator.share({ title: 'Siete Vidas', text: 'Únete a mi mesa', url: u }); return; } } catch (e) { if (e.name === 'AbortError') return; } try { await navigator.clipboard.writeText(u); toast('Enlace copiado'); } catch (e) { prompt('Copia este enlace:', u); } };
    const b = $('#bot'); if (b) b.onclick = () => host.addBot();
    $('#go').onclick = () => once(startGame);
    app.querySelectorAll('[data-k]').forEach(x => { x.onclick = () => host.kick(+x.dataset.k); });
  }
  const hostEvents = {
    onseats() { if (!host) return; host.lobby(); if (!host.started) lobby(); else broadcast(); },
    onact(i, a) { if (G) tryAct(i, a); },
    onchat(i, k) { sendChat(i, k); },
    onaim(i, to) { if (G && G.phase !== 'over' && i === G.turn && (to === null || (G.players[to] && !G.players[to].out))) aimAll(i, to); },
    onleave(i) { if (G) { toast(host.seats[i].name + ' se desconectó: juega un bot'); step(); } },
  };

  // ------------------------------------------------------------ tiempos de las animaciones (el anfitrión espera lo mismo que se ve)
  const ROUND_MS = 2800, LOAD_MS = 4700, GIFT_MS = 2900, END_MS = 3000;
  const actMs = L => (!L ? 400 : L.type === 'shot' ? 5000 : L.k === 'robo' ? 3900 : 2900);
  const gifts = v => v.per && v.gain.some((g, i) => g.length && !v.players[i].out);
  const introMs = (v, isRound) => (isRound ? ROUND_MS : 0) + LOAD_MS + (gifts(v) ? GIFT_MS : 0) + 200;

  // ------------------------------------------------------------ anfitrión: árbitro de la partida
  function startGame() {
    host.started = true; lastSeq = 0; loadKey = '';
    limit = host.seats.every((s, i) => i === 0 || s.bot) ? 0 : 60;              // contra bots no hay reloj: nadie juega por ti
    G = C.create(host.seats.map(s => ({ name: s.name })));
    busyUntil = Date.now() + introMs(C.view(G, 0), true);
    broadcast(); step();
  }
  function broadcast() {
    if (!G) return;
    host.seats.forEach((s, i) => { const v = C.view(G, i); v.limit = limit; if (s.me) show(v); else if (s.conn) host.send(i, { t: 'view', v }); });
  }
  const fallback = p => ({ t: 'shoot', to: C.alive(G).find(i => i !== p) });
  const pace = () => { const L = G.last, end = L && L.roundWin !== undefined; busyUntil = Date.now() + actMs(L) + (end ? END_MS : 0) + (G.phase !== 'over' && L && L.newLoad ? introMs(C.view(G, 0), end) : 0); };
  function tryAct(i, a) {
    if (!G || G.phase === 'over' || i !== G.turn) return;
    const w = busyUntil - Date.now();
    if (w > 0) { clearTimeout(queued); queued = setTimeout(() => tryAct(i, a), w + 30); return; }   // no se pierde: se juega al terminar la animación
    if (!C.act(G, i, a)) return;
    pace(); broadcast(); react(); step();
  }
  const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  function step() {
    clearInterval(timer); clearTimeout(botT); if (!G || G.phase === 'over') return;
    const p = G.turn, s = host.seats[p], delay = Math.max(0, busyUntil - Date.now());
    if (s.bot || s.away) {
      botT = setTimeout(() => {
        if (!G || G.turn !== p) return step();
        aimAll(p, null, 1);                                                      // se queda pensando
        botT = setTimeout(() => {
          if (!G || G.turn !== p) return step();
          const a = C.bot(G, p);
          if (a.t === 'shoot') { const decoys = shuffle(C.alive(G).filter(i => i !== a.to)), n = Math.random() < 0.35 ? 0 : Math.random() < 0.7 ? 1 : 2; botPlan(p, a, decoys.slice(0, n).concat(a.to)); }
          else botAct(p, a);
        }, 900 + Math.random() * 800);
      }, delay + 350);
      return;
    }
    if (!limit) return;
    timeLeft = limit;
    timer = setInterval(() => { if (Date.now() < busyUntil) return; if (--timeLeft <= 0) { clearInterval(timer); busyUntil = 0; tryAct(p, fallback(p)); } }, 1000);
  }
  // el bot apunta a uno, duda, cambia… y dispara
  function botPlan(p, a, plan) {
    if (!G || G.turn !== p) return step();
    if (plan.length) { aimAll(p, plan.shift()); botT = setTimeout(() => botPlan(p, a, plan), plan.length ? 700 + Math.random() * 400 : 1300 + Math.random() * 600); return; }
    botAct(p, a);
  }
  // práctica: si ya te mojaste, los bots terminan la ronda de golpe y ves solo el final
  function skipRound() {
    if (!host || !G || G.phase !== 'play' || Date.now() < busyUntil) return;
    clearTimeout(botT); clearTimeout(queued); clearInterval(timer);
    const r = G.round; let n = 0;
    while (G.phase === 'play' && G.round === r && n++ < 400) { const p = G.turn; if (!host.seats[p].bot && !host.seats[p].away) break; const a = C.bot(G, p); if (!C.act(G, p, a)) C.act(G, p, fallback(p)); }
    pace(); broadcast(); step();
  }
  function botAct(p, a) { busyUntil = 0; if (!C.act(G, p, a)) C.act(G, p, fallback(p)); pace(); broadcast(); react(); step(); }
  function aimAll(p, to, th) { const m = { t: 'aim', p, to, th: th ? 1 : 0 }; host.all(m); onAim(p, to, th); }
  // los bots comentan los disparos
  function react() {
    const L = G && G.last; if (!L || L.type !== 'shot') return; const seq = L.seq;
    const say = [[L.who, L.bad ? [1, 3] : L.self ? [0, 1] : [6]]]; if (L.bad && !L.self) say.push([L.to, [2, 6]]);
    say.forEach(([i, ks], n) => { const s = host.seats[i]; if (!s || !s.bot || Math.random() < 0.45) return; setTimeout(() => { if (G && G.last && G.last.seq === seq) sendChat(i, ks[Math.floor(Math.random() * ks.length)]); }, 3600 + n * 800); });
  }
  function sendChat(i, k) { if (!C.CHAT[k]) return; const m = { t: 'chat', p: i, i: k }; host.all(m); bubble(i, k); }

  // ------------------------------------------------------------ invitado
  function guestMsg(m) {
    if (!m) return;
    if (m.t === 'lobby') { if (!V) lobby(m.seats, m.code); }
    else if (m.t === 'view') show(m.v);
    else if (m.t === 'chat') bubble(m.p, m.i);
    else if (m.t === 'aim' && !(V && m.p === V.me)) onAim(m.p, m.to, m.th);
    else if (m.t === 'full') home(m.why);
    else if (m.t === 'end') home('El anfitrión cerró la sala.');
    else if (m.t === 'lost') toast('Conexión perdida. Reconectando…');
  }
  const send = a => { if (host) tryAct(V.me, a); else guest.send({ t: 'act', a }); };

  // ------------------------------------------------------------ mesa
  const at = (ms, fn) => { const v = V; setTimeout(() => { if (V === v) fn(); }, ms); };
  const hideGain = v => { const h = {}; v.gain.forEach((g, i) => { if (g.length) h[i] = g.length; }); return h; };
  function show(v) {
    const old = V, L = v.last, isNew = !!L && L.seq !== lastSeq, key = v.round + ':' + v.load, newLoad = key !== loadKey, newRound = !old || v.round !== old.round;
    V = v; aiming = null; loadKey = key; if (isNew) lastSeq = L.seq;
    const ended = isNew && L.roundWin !== undefined, keepOld = isNew && !!old && (ended || !!L.newLoad);
    lvHold = {}; if (isNew && L.dmg && old && !keepOld) { const h = L.type === 'shot' ? L.to : L.who; lvHold[h] = old.players[h].lives; }
    if (v.phase === 'over') {
      if (isNew && old) { table(old, {}); reveal(v, old); at(actMs(L), () => roundEnd(v)); at(actMs(L) + END_MS, () => finish(v)); } else finish(v);
      return;
    }
    let t = isNew ? actMs(L) : 150;
    if (keepOld) table(old, {}); else table(v, newLoad ? hideGain(v) : {});
    if (isNew) reveal(v, keepOld ? old : v);
    if (ended) { at(t, () => roundEnd(v)); t += END_MS; }
    if (newLoad) { const isR = newRound; at(t, () => { if (keepOld) table(v, hideGain(v)); loadIntro(v, isR); }); t += introMs(v, isR); }
    holdBar(t);
    if (v.turn === v.me && !v.players[v.me].out) at(t, () => yourTurn(!old || old.turn !== v.me || newLoad));
  }
  function yourTurn(banner) {
    if (banner) { impact('¡TU TURNO!', 'g', '', 1300); chime(true); buzz(30); }
    clearInterval(tickT); if (!V.limit) return;
    let left = V.limit;
    tickT = setInterval(() => { const el = $('#tm'); if (!V || V.turn !== V.me || V.phase === 'over' || !el) { clearInterval(tickT); return; } if (--left <= 10 && left >= 0) { el.hidden = false; el.innerHTML = A.icon('reloj') + left; if (left <= 5) tone(880, 0.04, 'square', 0.04); } }, 1000);
  }
  // Inicio de ronda y de carga: (ronda nueva: vidas y reglas) → se muestran las cargas → entran en la pistola → el maletín reparte objetos
  function loadIntro(v, isRound) {
    const el = $('#intro'), n = v.shown.n, bad = v.shown.bad, me = v.players[v.me], t0 = isRound ? ROUND_MS : 0;
    if (isRound) {
      el.innerHTML = '<div class="in-card"><p class="in-kick">Ronda ' + v.round + ' de ' + v.rounds + '</p><h2>' + (v.round === v.rounds ? 'Ronda final' : 'Ronda ' + v.round) + '</h2><div class="in-lives">' + A.hearts(me.max, me.max) + '<b>' + me.max + ' vidas</b></div>' +
        '<p class="in-sub">' + (v.per ? v.per + ' objetos nuevos en cada carga' : 'Sin objetos: solo la pistola') + '</p>' + (v.round === v.rounds ? '<p class="in-warn">' + A.icon('peligro') + 'Con 2 vidas o menos ya no te puedes curar</p>' : '') + '</div>';
      el.hidden = false; chime(true); tone(110, 0.6, 'triangle', 0.07);
    }
    at(t0, () => {
      const caps = Array.from({ length: n }, (_, i) => '<i class="cap img" style="animation-delay:' + (i * 0.16) + 's">' + A.prop(i < bad ? 'carga-agua' : 'carga-vacia') + A.prop('carga-vacia').replace('class="prop"', 'class="prop mixed"') + '</i>').join('');
      el.innerHTML = '<div class="in-card"><p class="in-kick">Carga nueva</p><div class="caps" id="caps">' + caps + '</div><p class="in-cnt" id="cnt">&nbsp;</p></div>'; el.hidden = false;
      for (let i = 0; i < n; i++) tone(520 + i * 40, 0.05, 'triangle', 0.05, i * 0.16);
    });
    at(t0 + 1500, () => { const c = $('#cnt'); if (c) c.innerHTML = '<b class="w">' + A.icon('agua') + bad + ' con agua</b><b class="e">' + A.icon('vacia') + (n - bad) + (n - bad === 1 ? ' vacía' : ' vacías') + '</b>'; tone(330, 0.2, 'triangle', 0.07); });
    at(t0 + 2900, () => { const c = $('#caps'); if (c) c.classList.add('mix'); for (let i = 0; i < 6; i++) tone(240 + (i % 2) * 80, 0.05, 'square', 0.03, i * 0.09); });
    at(t0 + 3700, () => { const c = $('#caps'); if (c) c.classList.add('load'); for (let i = 0; i < n; i++) tone(1200, 0.03, 'square', 0.05, i * 0.07); });
    at(t0 + LOAD_MS, () => { el.hidden = true; el.innerHTML = ''; });
    if (!gifts(v)) return;
    at(t0 + LOAD_MS + 100, () => {
      if (window.Siete3D) window.Siete3D.deal(v.gain);
      for (let i = 0; i < 4; i++) tone(180, 0.06, 'square', 0.05, i * 0.14);
      const g = v.gain[v.me] || [];
      at(900, () => { chime(true); if (g.length) caption(g[0], g.length > 1 ? 'Recibes ' + g.length + ' objetos' : 'Recibes un objeto', g.map(k => C.ITEMS[k].name).join(' · ')); });
      at(1500, () => app.querySelectorAll('.tray .it.new').forEach((b, i) => { b.style.animationDelay = (i * 0.12) + 's'; b.classList.add('in'); }));
    });
  }
  function roundEnd(v) {
    const w = v.last.roundWin, P = v.players[w], me = w === v.me;
    impact(me ? '¡GANASTE LA RONDA!' : P.name + ' gana la ronda', 'g', '', END_MS - 300); chime(me); if (me) buzz([40, 30, 40]);
  }
  function caption(art, name, desc) { const c = $('#cap'); c.innerHTML = '<span class="art">' + (C.ITEMS[art] ? A.item(art) : art.startsWith('p:') ? A.prop(art.slice(2)) : A.icon(art)) + '</span><div><b>' + esc(name) + '</b>' + (desc ? '<small>' + esc(desc) + '</small>' : '') + '</div>'; c.hidden = false; clearTimeout(c._t); c._t = setTimeout(() => { c.hidden = true; }, 2600); }
  const seatPos = (i, v) => { const n = v.players.length, r = (i - v.me + n) % n; return n === 2 ? ['me', 'top'][r] : n === 3 ? ['me', 'left', 'right'][r] : ['me', 'left', 'top', 'right'][r]; };
  const crowns = p => (p.wins ? '<span class="crowns">' + A.icon('corona').repeat(p.wins) + '</span>' : '');
  const heartsOf = (p, i, n, brk) => A.hearts(n, p.max, brk, p.danger);
  function seat(p, i, v) {
    const isMe = i === v.me, mini = !isMe && !p.out && p.items.length ? '<span class="mini">' + p.items.map(k => A.item(k)).join('') + '</span>' : '';
    return '<button class="seat ' + seatPos(i, v) + (i === v.turn && !p.out ? ' turn' : '') + (p.out ? ' out' : '') + (p.danger ? ' risky' : '') + '" data-p="' + i + '"><span class="cat">' + cat(p.cat, p.out) + '</span>' +
      '<b>' + esc(p.name) + crowns(p) + '</b><span class="lv">' + heartsOf(p, i, i in lvHold ? lvHold[i] : p.lives) + '</span>' + (p.tied ? '<span class="tied">' + A.item('ovillo') + 'Enredado</span>' : '') + mini + '<em class="bub" id="bub' + i + '"></em></button>';
  }
  function table(v, hide) {
    const me = v.players[v.me], myTurn = v.turn === v.me && !me.out && v.phase === 'play';
    app.className = 'table' + (window.Siete3D ? ' d3' : '');
    const info = v.bad === null ? '<span class="cnt q">' + A.icon('agua') + '?</span><span class="cnt q">' + A.icon('vacia') + '?</span>' : '<span class="cnt w">' + A.icon('agua') + v.bad + '</span><span class="cnt e">' + A.icon('vacia') + (v.left - v.bad) + '</span>';
    const pips = '<span class="pips">' + Array.from({ length: v.rounds }, (_, i) => '<i class="' + (i < v.round - 1 ? 'done' : i === v.round - 1 ? 'on' : '') + '"></i>').join('') + '</span>';
    const known = v.seen.find(x => x.i === 0), kBad = v.seen.filter(x => x.bad).length, unk = v.left - v.seen.length;
    const pct = v.bad === null ? null : unk > 0 ? Math.round(Math.max(0, v.bad - kBad) / unk * 100) : 0;
    const prob = known ? '<p class="prob ' + (known.bad ? 'w' : 'e') + '">' + A.icon(known.bad ? 'agua' : 'vacia') + (known.bad ? 'La de ahora trae agua' : 'La de ahora está vacía') + '</p>'
      : pct === null ? '<p class="prob">' + A.icon('agua') + 'El espejo revolvió la cuenta</p>' : '<p class="prob">' + A.icon('agua') + 'Agua <b>' + pct + ' %</b><i class="meter"><u style="width:' + pct + '%"></u></i></p>';
    const nNew = (hide && hide[v.me]) || 0, slots = v.per || me.items.length ? C.MAX_ITEMS : 0;
    const tray = slots ? '<div class="tray">' + Array.from({ length: slots }, (_, k) => { const it = me.items[k]; if (!it) return '<i class="it empty"></i>'; return '<button class="it' + (k >= me.items.length - nNew ? ' new' : '') + (myTurn ? '' : ' idle') + '" data-i="' + it + '" aria-label="' + esc(C.ITEMS[it].name) + '">' + A.item(it) + '</button>'; }).join('') + '</div>' : '';
    let bar;
    if (me.out) bar = '<p class="say">Te mojaste. Vuelves en la próxima ronda.</p>' + (host && !v.limit && v.phase === 'play' ? '<button class="b" id="skip">Adelantar la ronda</button>' : '');
    else if (myTurn) bar = '<div class="acts"><button class="b gold" data-a="aim">' + A.icon('mira') + 'A otro gato</button><button class="b self" data-a="self">' + A.icon('yo') + 'A mí</button></div><span class="tm" id="tm" hidden></span>';
    else bar = '<p class="say">Juega <b>' + esc(v.players[v.turn].name) + '</b>' + (v.dir < 0 ? ' ' + A.icon('sentido', 'rev') : '') + '</p>';
    const shellsRow = '<div class="plate"><div class="dishes">' + Array.from({ length: v.left }, (_, i) => { const s = v.seen.find(x => x.i === i); return '<i class="dish' + (i === 0 ? ' next' : '') + (s ? (s.bad ? ' kbad' : ' kgood') : '') + '">' + (s ? A.icon(s.bad ? 'agua' : 'vacia') : '') + '</i>'; }).join('') + '</div></div>';
    app.innerHTML = '<div class="top"><button class="back sm" id="out" aria-label="Salir">‹</button><b>Ronda ' + v.round + '</b>' + pips + '<span class="info">' + info + '</span><button class="back sm" id="chat" aria-label="Frases">' + A.icon('chat') + '</button></div>' +
      '<div class="board">' + shellsRow + v.players.map((p, i) => seat(p, i, v)).join('') + '</div><div class="bot' + (Date.now() < holdEnd ? ' wait' : '') + '">' + prob + tray + bar + '</div>' +
      '<div class="chatbox" id="cbox" hidden>' + C.CHAT.map((c, i) => '<button data-c="' + i + '">' + esc(c) + '</button>').join('') + '</div>';
    if (window.Siete3D) window.Siete3D.update(v, i => seatPos(i, v), hide);
    $('#out').onclick = () => confirmOut();
    const sk = $('#skip'); if (sk) sk.onclick = () => { sk.disabled = true; skipRound(); };
    $('#chat').onclick = () => { $('#cbox').hidden = !$('#cbox').hidden; };
    app.querySelectorAll('[data-c]').forEach(b => { b.onclick = () => { const k = +b.dataset.c; $('#cbox').hidden = true; if (host) sendChat(V.me, k); else guest.send({ t: 'chat', i: k }); }; });
    app.querySelectorAll('[data-a]').forEach(b => { b.onclick = () => { if (!canAct()) return; if (b.dataset.a === 'self') aimAt(V.me); else pickTarget(); }; });
    app.querySelectorAll('.tray .it[data-i]').forEach(b => { b.onclick = () => itemSheet(b.dataset.i); });
    app.querySelectorAll('.seat').forEach(b => { b.onclick = () => { const p = +b.dataset.p; if (canAct() && p !== V.me && !V.players[p].out) aimAt(p); }; });
  }
  // los botones aparecen cuando termina la animación en curso
  let holdEnd = 0;
  function holdBar(ms) { holdEnd = Date.now() + ms; const b = app.querySelector('.bot'); if (!b) return; b.classList.add('wait'); clearTimeout(holdT); holdT = setTimeout(() => { const x = app.querySelector('.bot'); if (x) x.classList.remove('wait'); }, ms); }
  const canAct = () => V && V.phase === 'play' && V.turn === V.me && !V.players[V.me].out && !app.querySelector('.bot.wait');
  const rivals = () => V.players.map((p, i) => i).filter(i => i !== V.me && !V.players[i].out);
  function pickTarget() {
    const r = rivals(); if (r.length === 1) return aimAt(r[0]);
    const a = app.querySelector('.bot .acts'); if (a) a.outerHTML = '<p class="say">Toca al gato que quieres mojar</p>';
    app.querySelectorAll('.seat').forEach(s => { const p = +s.dataset.p; if (p !== V.me && !V.players[p].out) s.classList.add('pick'); });
  }
  // apuntar: la pistola sube hacia ese gato (o hacia ti); todos lo ven. Se dispara manteniendo el gatillo
  function aimAt(p) {
    aiming = p; const self = p === V.me;
    if (host) aimAll(V.me, p); else { guest.send({ t: 'aim', to: p }); onAim(V.me, p); }
    app.querySelectorAll('.seat').forEach(s => { s.classList.remove('pick'); s.classList.toggle('aimed', +s.dataset.p === p && !self); });
    const b = app.querySelector('.bot'); b.classList.add('aiming');
    const slot = b.querySelector('.acts, .aimbar, .say');
    if (slot) slot.outerHTML = '<div class="aimbar"><button class="b lower" id="lower" aria-label="Bajar la pistola">✕</button><button class="trig' + (self ? ' self' : '') + '" id="trig"><u></u><span>' + A.prop('pistola') + 'Mantén para disparar</span><small>' + (self ? 'a ti mismo: si sale vacía, juegas otra vez' : 'a ' + esc(V.players[p].name)) + '</small></button></div>';
    if (self) selfGun(); else { const sg = $('#selfgun'); if (sg) sg.remove(); }
    const t = $('#trig'); let ht = 0;
    const fire = () => { ht = 0; t.classList.add('done'); buzz(45); const to = aiming; aiming = null; send({ t: 'shoot', to }); };
    const start = e => { e.preventDefault(); if (ht || t.classList.contains('done')) return; t.classList.add('hold'); const sg = $('#selfgun'); if (sg) sg.classList.add('hold'); heart(0); heart(0.5); buzz(12); ht = setTimeout(fire, 1000); };
    const stop = () => { if (!ht) return; clearTimeout(ht); ht = 0; t.classList.remove('hold'); const sg = $('#selfgun'); if (sg) sg.classList.remove('hold'); };
    t.addEventListener('pointerdown', start); ['pointerup', 'pointerleave', 'pointercancel'].forEach(ev => t.addEventListener(ev, stop));
    t.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && !e.repeat) start(e); }); t.addEventListener('keyup', stop);
    t.addEventListener('contextmenu', e => e.preventDefault());
    $('#lower').onclick = () => { aiming = null; if (host) aimAll(V.me, null); else { guest.send({ t: 'aim', to: null }); onAim(V.me, null); } table(V, {}); };
  }
  function selfGun(cls) { if ($('#selfgun')) return; app.insertAdjacentHTML('beforeend', '<div id="selfgun" class="' + (cls || '') + '">' + A.prop('pistola-frente') + '</div>'); }
  // alguien apunta (o piensa): todos lo ven en la mesa
  function onAim(p, to, th) {
    if (!V || V.turn !== p || V.phase === 'over') return;
    if (th) { say(p, '…', 1700, 'think'); return; }
    if (window.Siete3D && window.Siete3D.aim) window.Siete3D.aim(p, to);
    if (to === null || to === undefined) return;
    heart(0);
    if (to === V.me && p !== V.me) { buzz(25); caption('p:pistola-frente', '¡Te apunta!', V.players[p].name); }
    else if (to === p && p !== V.me) caption('yo', V.players[p].name + ' se apunta', 'Si sale vacía, juega otra vez');
  }
  // ficha de un objeto: dibujo grande, qué hace y cómo usarlo
  function itemSheet(k) {
    const T = C.ITEMS[k], m = $('#modal'), mine = canAct() && aiming === null, why = mine ? C.why(V, V.me, k) : null;
    let acts = '';
    if (!mine) acts = '<p class="muted">Úsalo en tu turno, antes de disparar.</p>';
    else if (why) acts = '<p class="why">' + A.icon('peligro') + esc(why) + '</p>';
    else if (k === 'ovillo') acts = rivals().filter(i => !V.players[i].tied).map(i => '<button class="b gold" data-to="' + i + '">Enredar a ' + esc(V.players[i].name) + '</button>').join('');
    else if (k === 'robo') acts = rivals().filter(i => V.players[i].items.some(x => x !== 'robo')).map(i => '<div class="steal"><b>' + esc(V.players[i].name) + '</b><div>' + V.players[i].items.map(x => x === 'robo' ? '' : '<button class="it" data-to="' + i + '" data-item="' + x + '"' + (C.why(V, V.me, x) ? ' disabled' : '') + ' aria-label="' + esc(C.ITEMS[x].name) + '">' + A.item(x) + '</button>').join('') + '</div></div>').join('') + '<p class="muted">Toca el objeto que quieres quitar: lo usas al instante.</p>';
    else acts = '<button class="b gold" data-use="1">Usar</button>';
    m.hidden = false;
    m.innerHTML = '<div class="sheet"><div class="art">' + A.item(k) + '</div><h3>' + esc(T.name) + '</h3><p>' + esc(T.desc) + '</p>' + acts + '<button class="lnk" id="no">Cerrar</button></div>';
    m.querySelector('#no').onclick = () => { m.hidden = true; };
    m.onclick = e => { if (e.target === m) m.hidden = true; };
    m.querySelectorAll('[data-use],[data-to]').forEach(b => { b.onclick = () => { m.hidden = true; const a = { t: 'item', k }; if (b.dataset.to !== undefined) a.to = +b.dataset.to; if (b.dataset.item) a.item = b.dataset.item; tone(520, 0.08, 'triangle', 0.06); send(a); }; });
  }
  function confirmOut() {
    const m = $('#modal'); m.hidden = false;
    m.innerHTML = '<div class="how"><h3>¿Salir de la mesa?</h3><p>' + (host ? 'Eres el anfitrión: la sala se cerrará para todos.' : 'Un bot jugará por ti.') + '</p><button class="b gold" id="yes">Salir</button><button class="lnk" id="no">Seguir jugando</button></div>';
    m.onclick = null; m.querySelector('#no').onclick = () => { m.hidden = true; }; m.querySelector('#yes').onclick = () => { m.hidden = true; home(); };
  }
  function reveal(v, base) {
    const L = v.last, S = window.Siete3D, P = v.players, name = i => P[i].name;
    if (L.type === 'item') {
      if (S) S.use(L);
      const eff = L.k === 'robo' ? L.item : L.k, off = L.k === 'robo' ? 1100 : 0;
      tone(620, 0.12, 'triangle', 0.07);
      if (L.k === 'robo') { noise(0.25, 3000, 0.25); caption('robo', 'Zarpazo', name(L.who) + ' le quita ' + C.ITEMS[eff].name + ' a ' + name(L.to)); }
      setTimeout(() => { if (V === v) effect(L, v, eff, base); }, off + 950);
      return;
    }
    if (S) S.shot(L);
    if (L.self && L.who === v.me) { selfGun('hold'); setTimeout(() => { const g = $('#selfgun'); if (g) g.remove(); }, 2250); }
    heart(0.2); heart(0.95); heart(1.5); heart(1.88);
    setTimeout(() => {
      if (V !== v) return;
      if (L.bad) { splash(); buzz(L.to === v.me ? [60, 40, 90] : 25); impact(L.dmg > 1 ? '¡SPLASH DOBLE!' : '¡SPLASH!', 'w', name(L.to) + ' −' + L.dmg + (L.out ? ' · fuera de la ronda' : ''), 2000); breakHearts(L.to, L, base); }
      else { click(); impact('CLIC', 'e', L.self ? 'Estaba vacía: ' + (L.who === v.me ? 'juegas' : 'juega') + ' otra vez' : 'Estaba vacía', 1800); }
      if (L.skip && L.skip.length) setTimeout(() => toast(L.skip.map(name).join(', ') + ' está enredado y pierde el turno', 2600), 2100);
    }, 2250);
  }
  // lo que pasa al usar cada objeto (texto mínimo: una palabra grande o una etiqueta)
  function effect(L, v, eff, base) {
    const P = v.players, who = P[L.who].name, mine = L.who === v.me, T = C.ITEMS[eff];
    if (eff === 'monoculo' || eff === 'bola') {
      const s = mine ? v.seen.find(x => x.i === L.pos) : null;
      if (s) impact(s.bad ? 'AGUA' : 'VACÍA', s.bad ? 'w' : 'e', L.pos ? 'La carga número ' + (L.pos + 1) : 'La carga de ahora', 2000);
      else caption(eff, T.name, eff === 'monoculo' ? who + ' miró la carga de ahora' : who + ' vio una carga del futuro');
      tone(880, 0.1, 'sine', 0.06);
    } else if (eff === 'pimienta') { noise(0.35, 900, 0.35); impact('¡ACHÍS!', 'o', 'Salió ' + (L.bad ? 'una con agua' : 'una vacía'), 1900); }
    else if (eff === 'espejo') { tone(1200, 0.25, 'sine', 0.05); caption(eff, T.name, 'La carga de ahora cambió'); }
    else if (eff === 'hielo') { tone(1500, 0.08, 'triangle', 0.05); caption(eff, T.name, 'El próximo disparo de ' + who + ' moja doble'); }
    else if (eff === 'ovillo') { caption(eff, T.name, who + ' enredó a ' + P[L.tie].name); }
    else if (eff === 'sardina') { chime(true); caption(eff, T.name, who + ' recupera 1 vida'); popHearts(L.who, v); }
    else if (eff === 'remolino') { caption(eff, T.name, 'Los turnos cambian de sentido'); }
    else if (eff === 'leche') {
      if (L.good) { chime(true); impact('¡QUÉ SUERTE!', 'g', L.heal ? who + ' +' + L.heal : 'Pero ya no se puede curar', 1900); popHearts(L.who, v); }
      else { tone(110, 0.4, 'sawtooth', 0.05); impact('¡PUAJ!', 'o', who + ' −1' + (L.out ? ' · fuera de la ronda' : ''), 1900); breakHearts(L.who, L, base); }
    }
  }
  function breakHearts(i, L, base) {
    delete lvHold[i]; const p = (base || V).players[i], el = app.querySelector('.seat[data-p="' + i + '"] .lv'); if (!el) return;
    el.innerHTML = A.hearts(L.lives, p.max, Math.max(0, Math.min(L.dmg, p.max - L.lives)), p.danger || (V.round === V.rounds && L.lives <= 2)); el.classList.remove('hurt'); void el.offsetWidth; el.classList.add('hurt');
  }
  function popHearts(i, v) { const p = v.players[i], el = app.querySelector('.seat[data-p="' + i + '"] .lv'); if (!el) return; el.innerHTML = A.hearts(p.lives, p.max, 0, p.danger); el.classList.remove('pop'); void el.offsetWidth; el.classList.add('pop'); }
  // palabra grande al centro (¡SPLASH!, CLIC, ¡TU TURNO!…)
  function impact(word, cls, sub, ms) { const f = $('#fx'); f.className = 'fx ' + cls; f.innerHTML = '<b>' + esc(word) + '</b>' + (sub ? '<small>' + esc(sub) + '</small>' : ''); f.hidden = false; clearTimeout(f._t); f._t = setTimeout(() => { f.hidden = true; }, ms || 1700); }
  function say(i, text, ms, cls) { const b = $('#bub' + i); if (!b) return; b.textContent = text; b.className = 'bub on' + (cls ? ' ' + cls : ''); clearTimeout(b._t); b._t = setTimeout(() => { b.className = 'bub'; }, ms || 2600); }
  function bubble(i, k) { say(i, C.CHAT[k], 2600); }
  function toast(t, ms) { const el = $('#toast'); el.textContent = t; el.hidden = false; clearTimeout(el._t); el._t = setTimeout(() => { el.hidden = true; }, ms || 2200); }
  function finish(v) {
    const win = v.players[v.winner], me = v.winner === v.me; clearInterval(timer); clearInterval(tickT); if (window.Siete3D) window.Siete3D.hide();
    $('#fx').hidden = true; $('#intro').hidden = true;
    app.className = 'scr';
    const rank = v.players.map((p, i) => ({ p, i })).sort((a, b) => b.p.wins - a.p.wins);
    app.innerHTML = '<div class="logo end"><span class="cat big">' + cat(win.cat) + '</span><h1>' + (me ? '¡Ganaste!' : esc(win.name) + '<br>ganó') + '</h1><p>' + (me ? 'Fuiste el gato más seco de la mesa.' : 'Fue el gato más seco de la mesa.') + '</p></div>' +
      '<ul class="seats rank">' + rank.map(({ p, i }) => '<li' + (i === v.winner ? ' class="win"' : '') + '><span class="cat">' + cat(p.cat) + '</span><b>' + esc(p.name) + '</b><span class="crowns">' + (p.wins ? A.icon('corona').repeat(p.wins) : '<small>0 rondas</small>') + '</span></li>').join('') + '</ul>' +
      (host ? '<button class="b gold" id="again">Otra partida</button>' : '<p class="muted">El anfitrión puede empezar otra partida.</p>') + '<button class="b" id="home">Salir</button>';
    chime(me);
    if (host) $('#again').onclick = () => { G = null; V = null; lastSeq = 0; loadKey = ''; host.started = false; host.seats = host.seats.filter(s => !s.away); if (host.seats.length < 2) return home(); startGame(); };
    $('#home').onclick = () => home();
  }

  const q = new URLSearchParams(location.search).get('sala');
  if (q) joinRoom(q); else home();
  window.SieteDebug = { get G() { return G; }, get V() { return V; }, send, get host() { return host; } };
})();
