'use strict';
// Siete Vidas: pantallas, mesa y flujo de la partida. Reglas en core.js, sala online en net.js.
(() => {
  const C = window.SIETE, NET = window.SieteNet, $ = s => document.querySelector(s), app = $('#app');
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const FUR = [['#f3e6d2', '#5a4032'], ['#8d93a3', '#4d5263'], ['#ff9f43', '#c96a12'], ['#3a3a46', '#1c1c24']];
  const cat = (i, sad) => { const [a, b] = FUR[i % 4]; return '<svg viewBox="0 0 64 60" aria-hidden="true"><path d="M10 28 L12 4 L28 16 Q32 15 36 16 L52 4 L54 28 Q58 52 32 54 Q6 52 10 28Z" fill="' + a + '" stroke="#0f0b1a" stroke-width="2.5" stroke-linejoin="round"/><path d="M15 12 L16 22 L23 17Z M49 12 L48 22 L41 17Z" fill="' + b + '"/>' + (sad ? '<path d="M18 30l8 6M26 30l-8 6M38 30l8 6M46 30l-8 6" stroke="#0f0b1a" stroke-width="3" stroke-linecap="round"/>' : '<circle cx="23" cy="32" r="5.500" fill="#ffe27d" stroke="#0f0b1a" stroke-width="2"/><circle cx="41" cy="32" r="5.500" fill="#ffe27d" stroke="#0f0b1a" stroke-width="2"/><ellipse cx="23" cy="32" rx="1.800" ry="4" fill="#0f0b1a"/><ellipse cx="41" cy="32" rx="1.800" ry="4" fill="#0f0b1a"/>') + '<path d="M29 41l3 3 3-3z" fill="#e5788f"/><path d="M6 40l12 1M6 46l12-2M58 40l-12 1M58 46l-12-2" stroke="#0f0b1a" stroke-width="1.400"/></svg>'; };
  let myName = 'Gato', host = null, guest = null, G = null, V = null, seatNames = [], lastSeq = 0, serving = null, chatOpen = false, timer = 0, timeLeft = 0, busyUntil = 0, botT = 0, round = 0, prevTools = null, queued = 0, holdT = 0, aiming = null, lvHold = {}, tickT = 0;
  try { const A = window.parent !== window && window.parent.GGAccount; if (A && A.profile) myName = A.profile.username; else myName = localStorage.getItem('siete_name') || myName; } catch (e) { /* nada */ }

  // ------------------------------------------------------------ sonido
  let ac = null, drone = null;
  function tone(f, d, type, v, at) { try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume(); const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + (at || 0); o.type = type || 'sine'; o.frequency.setValueAtTime(f, t); g.gain.setValueAtTime(v || 0.06, t); g.gain.exponentialRampToValueAtTime(0.0001, t + d); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + d + 0.02); } catch (e) { /* sin audio */ } }
  function ambient() { try { tone(1, 0.01); if (drone || !ac) return; drone = ac.createGain(); drone.gain.value = 0.022; for (const f of [55, 82.4, 110.7]) { const o = ac.createOscillator(); o.type = 'triangle'; o.frequency.value = f; o.connect(drone); o.start(); } drone.connect(ac.destination); } catch (e) { /* nada */ } }
  const sting = bad => { if (bad) { try { tone(1, 0.01); const n = ac.sampleRate * 0.6, b = ac.createBuffer(1, n, ac.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n); const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = b; f.type = 'bandpass'; f.frequency.value = 1800; g.gain.value = 0.5; s.connect(f).connect(g).connect(ac.destination); s.start(); } catch (e) { /* sin audio */ } tone(90, 0.4, 'sine', 0.1); } else { tone(1400, 0.03, 'square', 0.09); tone(900, 0.04, 'square', 0.06, 0.05); } };
  const heart = at => { tone(64, 0.15, 'sine', 0.2, at); tone(52, 0.16, 'sine', 0.15, (at || 0) + 0.16); };   // latido de suspenso
  const buzz = p => { try { if (navigator.vibrate && (!navigator.userActivation || navigator.userActivation.hasBeenActive)) navigator.vibrate(p); } catch (e) { /* nada */ } };

  // ------------------------------------------------------------ pantallas de inicio
  const exit = () => { leave(); window.parent.postMessage({ gg: 'exit' }, location.origin); };
  function leave() { clearInterval(timer); clearInterval(tickT); aiming = null; clearTimeout(botT); clearTimeout(queued); if (host) host.close(); if (guest) guest.close(); host = guest = null; G = V = null; lastSeq = 0; }
  function home(msg) {
    leave(); if (window.Siete3D) window.Siete3D.hide();
    app.className = 'scr';
    app.innerHTML = '<button class="back" id="out">‹</button><div class="logo"><div class="moon"></div>' + cat(0) + '<h1>SIETE<br><span>VIDAS</span></h1><p>Una mesa, una pistola de agua y hasta 4 gatos que odian mojarse… y tus amigos mienten.</p></div>' + (msg ? '<p class="err">' + esc(msg) + '</p>' : '') +
      '<label class="lb">Tu nombre<input id="nm" maxlength="14" value="' + esc(myName) + '" autocomplete="off"></label><button class="b gold" id="make">Crear sala</button><div class="row"><input id="code" maxlength="5" placeholder="CÓDIGO" autocomplete="off"><button class="b" id="join">Unirme</button></div><button class="b" id="solo">Practicar contra bots</button><button class="lnk" id="how">¿Cómo se juega?</button>';
    const nm = () => { myName = NET.clean($('#nm').value); try { localStorage.setItem('siete_name', myName); } catch (e) { /* nada */ } ambient(); };
    $('#out').onclick = exit; $('#how').onclick = () => howTo();
    $('#make').onclick = () => { nm(); makeRoom(); };
    $('#solo').onclick = () => { nm(); practice(); };
    $('#join').onclick = () => { nm(); const c = $('#code').value.trim(); if (c.length < 5) { $('#code').focus(); return; } joinRoom(c); };
  }
  function howTo(after) {
    const cards = [['💦', 'La pistola tiene varias cargas. Sabes <b>cuántas</b> traen agua, no el orden.'], ['🎯', 'En tu turno <b>toca a un gato</b> para apuntarle y <b>mantén el gatillo</b>. Si trae agua, lo mojas.'], ['💥', 'Si está <b>vacía</b>, te revienta a ti. Mira la probabilidad antes de apretar.'], ['🎁', 'O abre la <b>caja sorpresa</b> en vez de disparar. Gana el último gato seco.']];
    let i = 0;
    const show = () => { const m = $('#modal'); m.hidden = false; m.innerHTML = '<div class="how" id="hw"><div class="big">' + cards[i][0] + '</div><p>' + cards[i][1] + '</p><div class="dots">' + cards.map((_, k) => '<i class="' + (k === i ? 'on' : '') + '"></i>').join('') + '</div><button class="b gold">' + (i < cards.length - 1 ? 'Seguir' : 'Entendido') + '</button></div>'; m.querySelector('button').onclick = () => { if (++i < cards.length) show(); else { m.hidden = true; if (after) after(); } }; };
    show();
  }
  const once = fn => { let seen = false; try { seen = localStorage.getItem('siete_how') === '1'; localStorage.setItem('siete_how', '1'); } catch (e) { /* nada */ } if (seen) fn(); else howTo(fn); };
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
    onaim(i, to) { if (G && G.phase !== 'over' && i === actor() && (to === null || (to !== i && G.players[to] && !G.players[to].out))) aimAll(i, to); },
    onleave(i) { if (G) { toast(host.seats[i].name + ' se desconectó: juega un bot'); step(); } },
  };

  // ------------------------------------------------------------ anfitrión: árbitro de la partida
  function startGame() {
    host.started = true; round = 0; prevTools = null; G = C.create(host.seats.map(s => ({ name: s.name })));
    busyUntil = Date.now() + introMs(C.view(G, 0));
    broadcast(); step();
  }
  function broadcast() {
    if (!G) return;
    host.seats.forEach((s, i) => { const v = C.view(G, i); if (s.me) show(v); else if (s.conn) host.send(i, { t: 'view', v }); });
  }
  const actor = () => G.turn;
  const fallback = p => ({ t: 'shoot', to: C.alive(G).find(i => i !== p) });
  const pace = r0 => { busyUntil = Date.now() + ((G.last && ACT[G.last.type]) || 600) + (G.round !== r0 && G.phase !== 'over' ? introMs(C.view(G, 0)) : 0); };
  function tryAct(i, a) {
    if (!G || G.phase === 'over' || i !== actor()) return;
    const wait = busyUntil - Date.now();
    if (wait > 0) { clearTimeout(queued); queued = setTimeout(() => tryAct(i, a), wait + 30); return; }   // no se pierde: se juega al terminar la animación
    const r0 = G.round;
    if (!C.act(G, i, a)) return;
    pace(r0);
    broadcast(); react(); step();
  }
  function step() {
    clearInterval(timer); clearTimeout(botT); if (!G || G.phase === 'over') return;
    const p = actor(), s = host.seats[p], delay = Math.max(0, busyUntil - Date.now());
    if (s.bot || s.away) {
      botT = setTimeout(() => {
        if (!G || actor() !== p) return step();
        const a = C.bot(G, p), plan = [];
        if (a.t === 'shoot') { const others = shuffle(C.alive(G).filter(i => i !== p && i !== a.to)), n = Math.random() < 0.3 ? 0 : Math.random() < 0.65 ? 1 : 2; plan.push(...others.slice(0, n), a.to); }
        aimAll(p, null, 1);
        botT = setTimeout(() => botPlan(p, a, plan), 1100 + Math.random() * 600);
      }, delay + 500);
      return;
    }
    timeLeft = 40;
    timer = setInterval(() => { if (Date.now() < busyUntil) return; if (--timeLeft <= 0) { clearInterval(timer); busyUntil = 0; tryAct(p, fallback(p)); } }, 1000);
  }
  const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  // el bot apunta a uno, duda, cambia… y dispara
  function botPlan(p, a, plan) {
    if (!G || actor() !== p) return step();
    if (plan.length) { aimAll(p, plan.shift()); botT = setTimeout(() => botPlan(p, a, plan), plan.length ? 750 + Math.random() * 400 : 1250 + Math.random() * 600); return; }
    busyUntil = 0; const r0 = G.round; if (!C.act(G, p, a)) C.act(G, p, fallback(p)); pace(r0); broadcast(); react(); step();
  }
  function aimAll(p, to, th) { const m = { t: 'aim', p, to, th: th ? 1 : 0 }; host.all(m); onAim(p, to, th); }
  // los bots reaccionan con un emoji después de un disparo
  function react() {
    const L = G && G.last; if (!L || L.type !== 'shot') return; const seq = L.seq;
    [[L.who, L.bad ? [1, 6] : [2, 7]], [L.to, L.bad ? [2, 4] : [1, 6]]].forEach(([i, ks], n) => {
      const s = host.seats[i]; if (!s || !s.bot || Math.random() < 0.4) return;
      setTimeout(() => { if (G && G.last && G.last.seq === seq) sendChat(i, ks[Math.floor(Math.random() * ks.length)]); }, 3700 + n * 800);
    });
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
  function show(v) {
    const old = V, isNew = v.last && v.last.seq !== lastSeq, newRound = v.round !== round; V = v; round = v.round; serving = null; aiming = null;
    lvHold = {}; if (isNew && v.last.type === 'shot' && old && old.players[v.last.hit]) lvHold[v.last.hit] = old.players[v.last.hit].lives;
    if (v.phase === 'over') { if (isNew) { lastSeq = v.last.seq; reveal(v); setTimeout(() => finish(v), ACT[v.last.type] || 400); } else finish(v); return; }
    table(v, newRound);
    const waitAct = isNew ? (ACT[v.last.type] || 400) : 150;
    if (isNew) { lastSeq = v.last.seq; reveal(v); }
    if (newRound) setTimeout(() => roundIntro(v), waitAct);
    const ready = waitAct + (newRound ? introMs(v) : 0);
    holdBar(ready);
    const mine = v.turn === v.me && !v.players[v.me].out;
    if (mine && (isNew || newRound || !old)) setTimeout(() => { if (V === v) yourTurn(!old || old.turn !== v.me || newRound); }, ready);
  }
  function yourTurn(banner) {
    if (banner) { impact('¡TU TURNO!', 'g', '', 1300); tone(660, 0.12, 'triangle', 0.08); tone(990, 0.18, 'triangle', 0.08, 0.12); buzz(30); }
    let left = 40; clearInterval(tickT);
    tickT = setInterval(() => { const el = $('#tm'); if (!V || V.turn !== V.me || V.phase === 'over' || !el) { clearInterval(tickT); return; } if (--left <= 10 && left >= 0) { el.hidden = false; el.textContent = '⏳ ' + left; if (left <= 5) tone(880, 0.04, 'square', 0.04); } }, 1000);
  }
  // Inicio de ronda: se muestran las cargas y entran en la pistola; luego cada gato abre su caja y deja el objeto en la mesa.
  const CAPS_MS = 5200, BOX_MS = 2600, ACT = { shot: 5000, box: 2800, tool: 3000 };
  const introMs = v => CAPS_MS + v.players.filter((p, i) => !p.out && v.gain[i] && v.gain[i].length).length * BOX_MS + 300;
  function roundIntro(v) {
    const el = $('#intro'), n = v.left, bad = v.bad, dark = bad === null, ev = v.event ? C.EVENTS[v.event] : null;
    const caps = Array.from({ length: n }, (_, i) => '<i class="cap ' + (dark ? 'q' : i < bad ? 'w' : 'e') + '" style="animation-delay:' + (i * 0.16) + 's">' + (dark ? '?' : i < bad ? '💧' : '') + '</i>').join('');
    el.innerHTML = '<div class="in-card"><h2>Ronda ' + v.round + '</h2>' + (ev ? '<p class="in-ev">' + ev.icon + ' ' + esc(ev.name) + '</p>' : '') + '<div class="caps" id="caps">' + caps + '</div><p class="in-cnt" id="cnt">&nbsp;</p></div>';
    el.hidden = false;
    const at = (ms, fn) => setTimeout(() => { if (V) fn(); }, ms);
    for (let i = 0; i < n; i++) at(i * 160, () => tone(520 + i * 40, 0.05, 'triangle', 0.05));
    at(1500, () => { const c = $('#cnt'); if (c) c.innerHTML = dark ? '¿ ?' : '<b class="w">' + bad + ' 💧</b> &nbsp; <b class="e">' + (n - bad) + ' vacías</b>'; tone(330, 0.2, 'triangle', 0.07); });
    at(3300, () => { const c = $('#caps'); if (c) c.classList.add('mix'); for (let i = 0; i < 6; i++) tone(240 + (i % 2) * 80, 0.05, 'square', 0.03, i * 0.09); });
    at(4100, () => { const c = $('#caps'); if (c) c.classList.add('load'); for (let i = 0; i < n; i++) tone(1200, 0.03, 'square', 0.05, i * 0.07); });
    at(CAPS_MS, () => { el.hidden = true; el.innerHTML = ''; });
    let t = CAPS_MS + 100;
    v.players.forEach((p, i) => { const g = v.gain[i] || []; if (p.out || !g.length) return; at(t, () => boxShow(i, g[g.length - 1])); t += BOX_MS; });
  }
  function boxShow(i, k) {
    const T = C.TOOLS[k]; if (window.Siete3D) window.Siete3D.box(i, T.icon);
    for (let n = 0; n < 5; n++) tone(180, 0.06, 'square', 0.05, n * 0.14);
    setTimeout(() => { tone(523, 0.14, 'triangle', 0.08); tone(784, 0.2, 'triangle', 0.08, 0.1); caption(T.icon, T.name, T.desc); }, 850);
  }
  function caption(icon, name, desc) { const c = $('#cap'); c.innerHTML = '<span>' + icon + '</span><div><b>' + esc(name) + '</b>' + (desc ? '<small>' + esc(desc) + '</small>' : '') + '</div>'; c.hidden = false; clearTimeout(c._t); c._t = setTimeout(() => { c.hidden = true; }, 2400); }
  const seatPos = (i, v) => { const n = v.players.length, r = (i - v.me + n) % n; return n === 2 ? ['me', 'top'][r] : n === 3 ? ['me', 'left', 'right'][r] : ['me', 'left', 'top', 'right'][r]; };
  function table(v, fresh) {
    const mine = v.players[v.me], actorNow = v.turn, myTurn = actorNow === v.me && !mine.out;
    app.className = 'table' + (v.bonus ? ' red' : '') + (window.Siete3D ? ' d3' : '');
    const dishes = Array.from({ length: v.left }, (_, i) => { const s = v.seen.find(x => x.i === i); return '<i class="dish' + (i === 0 ? ' next' : '') + (s ? (s.bad ? ' kbad' : ' kgood') : '') + '" title="Plato ' + (i + 1) + '">' + (s ? (s.bad ? '☠' : '✓') : '') + '</i>'; }).join('');
    const seats = v.players.map((p, i) => '<button class="seat ' + seatPos(i, v) + (i === actorNow ? ' turn' : '') + (p.out ? ' out' : '') + '" data-p="' + i + '"><span class="cat">' + cat(p.cat, p.out) + '</span><b>' + esc(p.name) + '</b><span class="lv">' + hearts(i in lvHold ? lvHold[i] : p.lives) + (p.shield ? ' ☂️' : '') + '</span>' + '<em class="bub" id="bub' + i + '"></em></button>').join('');
    const info = v.bad === null ? '<span class="cnt q">❔ ' + v.left + '</span>' : '<span class="cnt w">💧 ' + v.bad + '</span><span class="cnt e">💨 ' + (v.left - v.bad) + '</span>';
    const canBox = v.boxes > 0 && mine.tools.length < C.MAX_TOOLS;
    const known = v.seen.find(x => x.i === 0), kBad = v.seen.filter(x => x.bad).length, unk = v.left - v.seen.length;
    const pNext = v.bad === null ? null : unk > 0 ? Math.round(Math.max(0, v.bad - kBad) / unk * 100) : 0;
    const prob = known ? '<p class="prob ' + (known.bad ? 'w' : 'e') + '">' + (known.bad ? '💧 Trae agua' : '💥 Está vacía') + '</p>' : pNext === null ? '<p class="prob">💧 ¿?</p>' : '<p class="prob">💧 <b>' + pNext + ' %</b><i class="meter"><u style="width:' + pNext + '%"></u></i></p>';
    let bar = '';
    if (mine.out) bar = '<p class="say">👻</p>';
    else if (myTurn) bar = '<div class="acts"><button class="b gold" data-a="pick">🎯 Apuntar</button><button class="b" data-a="box"' + (canBox ? '' : ' disabled') + '>🎁 Caja ×' + v.boxes + '</button></div><span class="tm" id="tm" hidden></span>';
    else bar = '<p class="say">Juega <b>' + esc(v.players[v.turn].name) + '</b></p>';
    const tools = (mine.tools || []).map((k, i) => { const T = C.TOOLS[k]; return '<button class="tool" data-t="' + k + '" aria-label="' + T.name + '"' + (myTurn && !T.passive ? '' : ' disabled') + '>' + T.icon + '</button>'; }).join('');
    app.innerHTML = '<div class="top"><button class="back sm" id="out">‹</button><b>Ronda ' + v.round + '</b><span class="info">' + info + '</span><button class="back sm" id="chat">💬</button></div><div class="board"><div class="candle"></div><div class="plate"><div class="dishes">' + dishes + '</div><div class="cloche" id="cloche"></div>' + (v.event ? '<p class="evt">' + C.EVENTS[v.event].icon + ' ' + C.EVENTS[v.event].name + '</p>' : '') + '</div>' + seats + '</div><div class="bot">' + prob + '<div class="tools">' + tools + '</div>' + bar + '</div><div class="chatbox" id="cbox" hidden>' + C.CHAT.map((c, i) => '<button data-c="' + i + '">' + esc(c) + '</button>').join('') + '</div>';
    if (window.Siete3D) { const hide = {}; if (fresh) v.gain.forEach((g, i) => { if (g.length) hide[i] = 1 + (g.length > 1 ? 1 : 0); }); else if (v.last && v.last.type === 'box' && v.last.seq !== lastSeq) hide[v.last.who] = 1; window.Siete3D.update(v, i => seatPos(i, v), hide); }
    $('#out').onclick = () => confirmOut();
    $('#chat').onclick = () => { $('#cbox').hidden = !$('#cbox').hidden; };
    app.querySelectorAll('[data-c]').forEach(b => { b.onclick = () => { const k = +b.dataset.c; $('#cbox').hidden = true; if (host) sendChat(V.me, k); else guest.send({ t: 'chat', i: k }); }; });
    app.querySelectorAll('[data-a]').forEach(b => { b.onclick = () => { const a = b.dataset.a; if (a === 'pick') pickTarget(); else send({ t: a }); }; });
    app.querySelectorAll('.tool').forEach(b => { b.onclick = () => toolInfo(b.dataset.t); });
    app.querySelectorAll('.seat').forEach(b => { b.onclick = () => { const p = +b.dataset.p; if (!canAim() || p === V.me || V.players[p].out) return; aimAt(p); }; });
  }
  // los botones aparecen cuando termina la animación en curso
  function holdBar(ms) { const b = app.querySelector('.bot'); if (!b) return; b.classList.add('wait'); clearTimeout(holdT); holdT = setTimeout(() => { const x = app.querySelector('.bot'); if (x) x.classList.remove('wait'); }, ms); }
  const canAim = () => V && V.phase !== 'over' && V.turn === V.me && !V.players[V.me].out && !app.querySelector('.bot.wait');
  const rivals = () => V.players.map((p, i) => i).filter(i => i !== V.me && !V.players[i].out);
  function pickTarget() {
    const r = rivals(); if (r.length === 1) return aimAt(r[0]);
    serving = 'pick'; const a = app.querySelector('.bot .acts'); if (a) a.outerHTML = '<p class="say">🎯 Toca a un gato</p>';
    app.querySelectorAll('.seat').forEach(s => { const p = +s.dataset.p; if (p !== V.me && !V.players[p].out) s.classList.add('pick'); });
  }
  // apuntar: la pistola sube hacia ese gato (todos lo ven) y se dispara manteniendo el gatillo
  function aimAt(p) {
    aiming = p; serving = null;
    if (host) aimAll(V.me, p); else { guest.send({ t: 'aim', to: p }); onAim(V.me, p); }
    app.querySelectorAll('.seat').forEach(s => { s.classList.remove('pick'); s.classList.toggle('aimed', +s.dataset.p === p); });
    const slot = app.querySelector('.bot .acts, .bot .aimbar, .bot .say');
    const html = '<div class="aimbar"><button class="b lower" id="lower" aria-label="Bajar la pistola">✕</button><button class="trig" id="trig"><u></u><span>🔫 Mantén para disparar</span><small>a ' + esc(V.players[p].name) + '</small></button></div>';
    if (slot) slot.outerHTML = html;
    const t = $('#trig'); let ht = 0;
    const fire = () => { ht = 0; t.classList.add('done'); buzz(45); const to = aiming; aiming = null; send({ t: 'shoot', to }); };
    const start = e => { e.preventDefault(); if (ht || t.classList.contains('done')) return; t.classList.add('hold'); heart(0); heart(0.5); buzz(12); ht = setTimeout(fire, 1000); };
    const stop = () => { if (!ht) return; clearTimeout(ht); ht = 0; t.classList.remove('hold'); };
    t.addEventListener('pointerdown', start); ['pointerup', 'pointerleave', 'pointercancel'].forEach(ev => t.addEventListener(ev, stop));
    t.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && !e.repeat) start(e); }); t.addEventListener('keyup', stop);
    t.addEventListener('contextmenu', e => e.preventDefault());
    $('#lower').onclick = () => { aiming = null; if (host) aimAll(V.me, null); else { guest.send({ t: 'aim', to: null }); onAim(V.me, null); } table(V, false); };
  }
  // alguien apunta (o piensa): todos lo ven en la mesa
  function onAim(p, to, th) {
    if (!V || V.turn !== p || V.phase === 'over') return;
    if (th) { say(p, '🤔', 1800); return; }
    if (window.Siete3D && window.Siete3D.aim) window.Siete3D.aim(p, to);
    if (to === null || to === undefined) return;
    heart(0);
    if (to === V.me && p !== V.me) { buzz(25); caption('😱', '¡Te apunta!', V.players[p].name); }
  }
  function toolInfo(k) {
    const T = C.TOOLS[k], m = $('#modal'), rivals = V.players.map((p, i) => i).filter(i => i !== V.me && !V.players[i].out && V.players[i].tools.length); m.hidden = false;
    m.innerHTML = '<div class="how"><div class="big">' + T.icon + '</div><h3>' + T.name + '</h3><p>' + T.desc + '</p>' + (k === 'robo' ? rivals.map(i => '<button class="b gold" data-to="' + i + '">Robar a ' + esc(V.players[i].name) + '</button>').join('') : '<button class="b gold" data-to="">Usar</button>') + '<button class="lnk" id="no">Cerrar</button></div>';
    m.querySelector('#no').onclick = () => { m.hidden = true; };
    m.querySelectorAll('[data-to]').forEach(b => { b.onclick = () => { m.hidden = true; const a = { t: 'tool', k }; if (b.dataset.to !== '') a.to = +b.dataset.to; send(a); }; });
  }
  function confirmOut() {
    const m = $('#modal'); m.hidden = false;
    m.innerHTML = '<div class="how"><h3>¿Salir de la mesa?</h3><p>' + (host ? 'Eres el anfitrión: la sala se cerrará para todos.' : 'Un bot jugará por ti.') + '</p><button class="b gold" id="yes">Salir</button><button class="lnk" id="no">Seguir jugando</button></div>';
    m.querySelector('#no').onclick = () => { m.hidden = true; }; m.querySelector('#yes').onclick = () => { m.hidden = true; home(); };
  }
  function reveal(v) {
    const L = v.last, S = window.Siete3D;
    if (L.type === 'box') { if (L.k) boxShow(L.who, L.k); return; }
    if (L.type === 'tool' && L.k === 'olfato') {                      // mirilla: la siguiente carga sube y brilla (solo quien la usó ve el color)
      const s = L.who === v.me ? v.seen.find(x => x.i === 0) : null; if (S && S.peek) S.peek(); tone(620, 0.12, 'triangle', 0.07);
      setTimeout(() => { if (s) impact(s.bad ? '💧 TRAE AGUA' : '💨 VACÍA', s.bad ? 'w' : 'e', 'La siguiente carga', 1900); else caption('🔎', 'Mirilla', esc(v.players[L.who].name) + ' vio la siguiente carga'); }, 900);
      return;
    }
    if (L.type === 'tool') { const T = C.TOOLS[L.k]; if (S) S.zoom(L.who, T.icon); tone(620, 0.12, 'triangle', 0.07); setTimeout(() => caption(T.icon, T.name, L.k === 'tirar' ? (L.bad ? 'Traía agua' : 'Estaba vacía') : T.desc), 500); return; }
    if (S) S.shot(L);
    heart(0.2); heart(0.95); heart(1.5); heart(1.88);
    setTimeout(() => tone(1400, 0.03, 'square', 0.09), 2150);
    setTimeout(() => {
      sting(true); buzz(L.hit === v.me ? [60, 40, 90] : 25);
      const who = v.players[L.hit].name, sub = L.blocked ? who + ' se cubrió' : (L.bad ? '' : 'Contragolpe · ') + who + ' −' + L.dmg + ' ♥' + (L.saved ? ' · 🔔 Séptima vida' : L.out ? ' · fuera' : '');
      impact(L.blocked ? '¡CUBIERTO!' : L.bad ? '¡SPLASH!' : '¡PUM!', L.blocked ? 'g' : L.bad ? 'w' : 'o', sub, 1900);
      breakHearts(L.hit, v);
    }, L.bad ? 2300 : 2650);
  }
  function banner(e) { const m = $('#ban'); m.innerHTML = '<div><span>' + e.icon + '</span><b>' + esc(e.name) + '</b><small>' + esc(e.desc) + '</small></div>'; m.hidden = false; tone(110, 0.6, 'triangle', 0.08); clearTimeout(m._t); m._t = setTimeout(() => { m.hidden = true; }, 2300); }
  const hearts = (n, lost) => '♥'.repeat(Math.max(0, n)) + (lost ? '<i class="brk">' + '♥'.repeat(lost) + '</i>' : '') + '<u>' + '♥'.repeat(Math.max(0, C.LIVES - n - (lost || 0))) + '</u>';
  function breakHearts(i, v) {
    const was = i in lvHold ? lvHold[i] : v.players[i].lives; delete lvHold[i];
    const el = app.querySelector('.seat[data-p="' + i + '"] .lv'); if (!el) return;
    el.innerHTML = hearts(v.players[i].lives, Math.max(0, was - v.players[i].lives)) + (v.players[i].shield ? ' ☂️' : ''); el.classList.remove('hurt'); void el.offsetWidth; el.classList.add('hurt');
  }
  // palabra grande al centro (¡SPLASH!, ¡TU TURNO!…)
  function impact(word, cls, sub, ms) { const f = $('#fx'); f.className = 'fx ' + cls; f.innerHTML = '<b>' + esc(word) + '</b>' + (sub ? '<small>' + esc(sub) + '</small>' : ''); f.hidden = false; clearTimeout(f._t); f._t = setTimeout(() => { f.hidden = true; }, ms || 1700); }
  function say(i, text, ms) { const b = $('#bub' + i); if (!b) return; b.textContent = text; b.classList.add('on'); clearTimeout(b._t); b._t = setTimeout(() => b.classList.remove('on'), ms || 2600); }
  function bubble(i, k) { const b = $('#bub' + i); if (!b) return; b.textContent = C.CHAT[k]; b.classList.add('on'); clearTimeout(b._t); b._t = setTimeout(() => b.classList.remove('on'), 2600); }
  function toast(t, ms) { const el = $('#toast'); el.textContent = t; el.hidden = false; clearTimeout(el._t); el._t = setTimeout(() => { el.hidden = true; }, ms || 2200); }
  function finish(v) {
    const win = v.players[v.winner], me = v.winner === v.me; clearInterval(timer); clearInterval(tickT); if (window.Siete3D) window.Siete3D.hide();
    app.className = 'scr';
    app.innerHTML = '<div class="logo end"><span class="cat big">' + cat(win.cat) + '</span><h1>' + (me ? '¡Ganaste!' : esc(win.name) + '<br>ganó') + '</h1><p>' + (me ? 'Fuiste el último gato seco.' : 'Fue el último gato seco.') + ' Duraron ' + v.round + (v.round === 1 ? ' ronda' : ' rondas') + '.</p></div>' + (host ? '<button class="b gold" id="again">Otra partida</button>' : '<p class="muted">El anfitrión puede empezar otra partida.</p>') + '<button class="b" id="home">Salir</button>';
    tone(me ? 660 : 200, 0.5, 'triangle', 0.08);
    if (host) $('#again').onclick = () => { G = null; V = null; lastSeq = 0; host.started = false; host.seats = host.seats.filter(s => !s.away); if (host.seats.length < 2) return home(); startGame(); };
    $('#home').onclick = () => home();
  }

  const q = new URLSearchParams(location.search).get('sala');
  if (q) joinRoom(q); else home();
  window.SieteDebug = { get G() { return G; }, get V() { return V; }, send, get host() { return host; } };
})();
