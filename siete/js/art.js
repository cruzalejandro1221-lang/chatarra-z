'use strict';
// Siete Vidas: dibujos de objetos e íconos (SVG hechos a mano, sin emojis). Los usa la interfaz y también la mesa 3D como texturas.
(() => {
  const O = '#1a1026';                                                  // contorno
  const svg = (body, vb) => '<svg viewBox="' + (vb || '0 0 64 64') + '" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">' + body + '</svg>';
  const st = (w) => ' stroke="' + O + '" stroke-width="' + (w || 3) + '" stroke-linejoin="round" stroke-linecap="round"';
  const ITEM = {
    monoculo: '<path d="M41 40q9 6 6 14q-2 5-7 6"' + st(7) + ' fill="none"/><path d="M41 40q9 6 6 14q-2 5-7 6" fill="none" stroke="#e0a21c" stroke-width="3.5" stroke-linecap="round" stroke-dasharray="0.1 5.5"/>' +
      '<circle cx="28" cy="28" r="18" fill="#ffc629"' + st() + '/><circle cx="28" cy="28" r="12.5" fill="#bfe9ff"' + st(2.5) + '/><circle cx="28" cy="28" r="12.5" fill="#7fd0f5" opacity=".35"/>' +
      '<path d="M20 25a9 9 0 0 1 7-7.5" fill="none" stroke="#fff" stroke-width="3.2" stroke-linecap="round"/><circle cx="41" cy="40" r="3.6" fill="#ffc629"' + st(2.2) + '/>',
    sardina: '<path d="M47 32l11-10-2 10 2 10z" fill="#6f9fc2"' + st() + '/><path d="M6 32q14-17 33-11q8 3 11 11q-3 8-11 11Q20 49 6 32z" fill="#a9cde4"' + st() + '/>' +
      '<path d="M13 35q16 9 33 1" fill="none" stroke="#eef7fc" stroke-width="4" stroke-linecap="round"/><path d="M24 23q-4 9 0 17" fill="none"' + st(2.2) + '/>' +
      '<circle cx="15" cy="29" r="3.4" fill="#fff"' + st(2) + '/><circle cx="15.6" cy="29" r="1.5" fill="' + O + '"/><circle cx="32" cy="28" r="1.6" fill="#6f9fc2"/><circle cx="38" cy="29" r="1.6" fill="#6f9fc2"/><circle cx="35" cy="33" r="1.6" fill="#6f9fc2"/>',
    pimienta: '<circle cx="25" cy="6" r="2.3" fill="#7a7f8e"/><circle cx="32" cy="3.5" r="2" fill="#7a7f8e"/><circle cx="39" cy="6" r="2.3" fill="#7a7f8e"/>' +
      '<path d="M18 22h28l3 30a6 6 0 0 1-6 6H21a6 6 0 0 1-6-6z" fill="#eef1f6"' + st() + '/><path d="M19.6 37h24.8l1.5 15a4 4 0 0 1-4 4H22a4 4 0 0 1-4-4z" fill="#3b2a22"/>' +
      '<circle cx="26" cy="45" r="1.1" fill="#d8c6b4"/><circle cx="34" cy="49" r="1.1" fill="#d8c6b4"/><circle cx="39" cy="43" r="1.1" fill="#d8c6b4"/>' +
      '<path d="M22 11h20a4 4 0 0 1 4 4v7H18v-7a4 4 0 0 1 4-4z" fill="#5b5f6e"' + st() + '/><circle cx="26" cy="16" r="1.6" fill="' + O + '"/><circle cx="32" cy="16" r="1.6" fill="' + O + '"/><circle cx="38" cy="16" r="1.6" fill="' + O + '"/>' +
      '<path d="M23 27v7" stroke="#fff" stroke-width="3" stroke-linecap="round"/>',
    hielo: '<path d="M32 30L54 19v26L32 56z" fill="#5fc4e3"' + st() + '/><path d="M32 30L10 19v26l22 11z" fill="#9fe3f5"' + st() + '/><path d="M32 8l22 11-22 11-22-11z" fill="#e8fbff"' + st() + '/>' +
      '<path d="M15 26v11M20 29v4" stroke="#fff" stroke-width="2.8" stroke-linecap="round" opacity=".9"/><path d="M25 15l7-3.5" stroke="#fff" stroke-width="2.8" stroke-linecap="round"/><path d="M44 30l5-2.5" stroke="#e8fbff" stroke-width="2.4" stroke-linecap="round" opacity=".8"/>',
    ovillo: '<path d="M47 45q12 4 8 12q-3 5 4 6"' + st(7) + ' fill="none"/><path d="M47 45q12 4 8 12q-3 5 4 6" fill="none" stroke="#ff7eb3" stroke-width="3.2" stroke-linecap="round"/>' +
      '<circle cx="31" cy="31" r="20" fill="#ff7eb3"' + st() + '/><path d="M14 24q17-7 34 2M12 34q19-9 38 2M17 44q15-8 29 1" fill="none" stroke="#c4467f" stroke-width="2.6" stroke-linecap="round"/>' +
      '<path d="M25 12q-7 19 2 38" fill="none" stroke="#c4467f" stroke-width="2.6" stroke-linecap="round"/><path d="M21 19a14 14 0 0 1 8-6" fill="none" stroke="#ffd6e7" stroke-width="3" stroke-linecap="round"/>',
    bola: '<path d="M17 50h30l4 9H13z" fill="#ffc629"' + st() + '/><circle cx="32" cy="29" r="20" fill="#7b3fe4"' + st() + '/><circle cx="32" cy="29" r="13" fill="#a77cf6" opacity=".75"/>' +
      '<path d="M33 18l1.8 5 5 1.8-5 1.8-1.8 5-1.8-5-5-1.8 5-1.8z" fill="#fff"/><circle cx="24" cy="34" r="1.7" fill="#fff"/><circle cx="40" cy="36" r="1.3" fill="#fff"/>' +
      '<path d="M18 22a15 15 0 0 1 8-8" fill="none" stroke="#e6dbff" stroke-width="3" stroke-linecap="round"/>',
    espejo: '<path d="M29 42h6v16a3 3 0 0 1-6 0z" fill="#c96a12"' + st() + '/><ellipse cx="32" cy="24" rx="18" ry="20" fill="#ff9f43"' + st() + '/>' +
      '<ellipse cx="32" cy="24" rx="12.5" ry="14.5" fill="#d9f2ff"' + st(2.2) + '/><path d="M25 20h13l-3.5-3.5M39 28H26l3.5 3.5" fill="none" stroke="#2f8fe4" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/>' +
      '<path d="M23 14l4-3" stroke="#fff" stroke-width="2.8" stroke-linecap="round"/>',
    robo: '<path d="M51 6l-9 12M58 11l-9 12" stroke="#e5383b" stroke-width="3.4" stroke-linecap="round"/>' +
      '<path d="M18 44q0-13 14-13t14 13q0 9-14 9t-14-9z" fill="#f3e6d2"' + st() + '/>' +
      '<ellipse cx="13" cy="31" rx="5.5" ry="6.5" fill="#f3e6d2"' + st(2.6) + '/><ellipse cx="23" cy="22" rx="5.5" ry="6.8" fill="#f3e6d2"' + st(2.6) + '/><ellipse cx="38" cy="22" rx="5.5" ry="6.8" fill="#f3e6d2"' + st(2.6) + '/><ellipse cx="48" cy="31" rx="5.5" ry="6.5" fill="#f3e6d2"' + st(2.6) + '/>' +
      '<path d="M32 36q-8 0-8 7t8 6q8 1 8-6t-8-7z" fill="#ff9fb6"/><ellipse cx="13" cy="32" rx="2.6" ry="3" fill="#ff9fb6"/><ellipse cx="23" cy="23" rx="2.6" ry="3.2" fill="#ff9fb6"/><ellipse cx="38" cy="23" rx="2.6" ry="3.2" fill="#ff9fb6"/><ellipse cx="48" cy="32" rx="2.6" ry="3" fill="#ff9fb6"/>' +
      '<path d="M22 15q1-6 4-8q0 5-1.5 8.5z" fill="#fff"' + st(1.8) + '/><path d="M37 15q1-6 4-8q0 5-1.5 8.5z" fill="#fff"' + st(1.8) + '/><path d="M11 24q0-6 3-8.5q1 5 0 8.5z" fill="#fff"' + st(1.8) + '/><path d="M48 24q1-6 4-8q0 5-1.5 8.5z" fill="#fff"' + st(1.8) + '/>',
    leche: '<path d="M50 15q4-4 0-8M55 20q4-4 0-8" fill="none" stroke="#7cc95c" stroke-width="2.6" stroke-linecap="round"/>' +
      '<rect x="18" y="22" width="28" height="36" rx="3" fill="#f7f9fc"' + st() + '/><path d="M20 22l12-12 12 12z" fill="#e3e8f0"' + st() + '/><path d="M28 10V5h8v5" fill="#e3e8f0"' + st(2.4) + '/>' +
      '<rect x="18" y="34" width="28" height="12" fill="#2f8fe4"/><path d="M27 40a5 5 0 0 0 10 0l-5-6z" fill="#fff"/>' +
      '<path d="M19.5 23.5h25v4q-2 6-4 0q-3 9-6 0q-2 5-4.5 0q-2.5 7-5 0q-1.5 4-5.5 0z" fill="#8bd36b"' + st(2) + '/><rect x="18" y="22" width="28" height="36" rx="3" fill="none"' + st() + '/>',
    remolino: '<path d="M14.3 28.9A18 18 0 0 1 41 16.4"' + st(10) + ' fill="none"/><path d="M14.3 28.9A18 18 0 0 1 41 16.4" fill="none" stroke="#35c9a0" stroke-width="5.5" stroke-linecap="round"/><path d="M47.6 20.2L38.3 21.2l5.5-9.6z" fill="#35c9a0"' + st(2.6) + '/>' +
      '<path d="M49.7 35.1A18 18 0 0 1 23 47.6"' + st(10) + ' fill="none"/><path d="M49.7 35.1A18 18 0 0 1 23 47.6" fill="none" stroke="#35c9a0" stroke-width="5.5" stroke-linecap="round"/><path d="M16.4 43.8L25.8 42.8l-5.5 9.6z" fill="#35c9a0"' + st(2.6) + '/>',
  };
  const ICON = {
    agua: '<path d="M12 2.5S5 10.6 5 15a7 7 0 0 0 14 0c0-4.4-7-12.5-7-12.5z" fill="#4fb6ff"' + st(2) + '/><path d="M9 14.5a3.5 3.5 0 0 0 2 3.2" fill="none" stroke="#e6f6ff" stroke-width="1.8" stroke-linecap="round"/>',
    vacia: '<path d="M6.5 18a4 4 0 0 1-.6-7.9A5.5 5.5 0 0 1 16.5 8.6 4.5 4.5 0 0 1 18 18z" fill="#d5dae4"' + st(2) + '/><path d="M9 11.5a3 3 0 0 1 3-2" fill="none" stroke="#fff" stroke-width="1.6" stroke-linecap="round"/>',
    corazon: '<path d="M12 20.5C5.5 15.3 2.5 12.4 2.5 8.8A4.3 4.3 0 0 1 12 6.6a4.3 4.3 0 0 1 9.5 2.2c0 3.6-3 6.5-9.5 11.7z" fill="#ff5a6e"' + st(1.8) + '/><path d="M6.2 8.6a2 2 0 0 1 2-1.8" fill="none" stroke="#ffc2cb" stroke-width="1.6" stroke-linecap="round"/>',
    hueco: '<path d="M12 20.5C5.5 15.3 2.5 12.4 2.5 8.8A4.3 4.3 0 0 1 12 6.6a4.3 4.3 0 0 1 9.5 2.2c0 3.6-3 6.5-9.5 11.7z" fill="rgba(255,255,255,.14)" stroke="rgba(255,255,255,.28)" stroke-width="1.6"/>',
    roto: '<path d="M12 20.5C5.5 15.3 2.5 12.4 2.5 8.8A4.3 4.3 0 0 1 12 6.6a4.3 4.3 0 0 1 9.5 2.2c0 3.6-3 6.5-9.5 11.7z" fill="#c0163c"' + st(1.8) + '/><path d="M12 6.8l-1.6 4 2.6 2-1.8 4.2" fill="none" stroke="' + O + '" stroke-width="1.6" stroke-linejoin="round"/>',
    corona: '<path d="M3 18L4.6 7.5l4.6 4.2L12 5.5l2.8 6.2 4.6-4.2L21 18z" fill="#ffc629"' + st(1.8) + '/><circle cx="12" cy="14.5" r="1.6" fill="#e5383b"/>',
    mira: '<circle cx="12" cy="12" r="8" fill="none" stroke="currentColor" stroke-width="2.4"/><circle cx="12" cy="12" r="2.2" fill="currentColor"/><path d="M12 1.5v5M12 17.5v5M1.5 12h5M17.5 12h5" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/>',
    pistola: '<path d="M3 8.5h13.5a2 2 0 0 1 2 2V13H3z" fill="#ff7a1a"' + st(1.6) + '/><path d="M18.5 10h3v2.4h-3z" fill="#ffc629"' + st(1.4) + '/><path d="M5 13h4.5l-1.3 7H4.4z" fill="#2f8fe4"' + st(1.6) + '/><circle cx="9.5" cy="7.4" r="3" fill="#8fdcff"' + st(1.4) + '/>',
    yo: '<path d="M5 12L6 3.5l4.6 3.6h2.8L18 3.5 19 12q1 8-7 8.5Q4 20 5 12z" fill="#f3e6d2"' + st(1.8) + '/><circle cx="9.3" cy="12" r="1.5" fill="' + O + '"/><circle cx="14.7" cy="12" r="1.5" fill="' + O + '"/><path d="M11 15.2h2l-1 1.1z" fill="#e5788f"/>',
    chat: '<path d="M4 5h16a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-8l-5 4v-4H4a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2z" fill="currentColor" opacity=".9"/><circle cx="8" cy="11" r="1.4" fill="#2a1c3c"/><circle cx="12" cy="11" r="1.4" fill="#2a1c3c"/><circle cx="16" cy="11" r="1.4" fill="#2a1c3c"/>',
    sentido: '<path d="M5 12a7 7 0 0 1 12-5" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/><path d="M17.5 3v4.5H13" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>',
    reloj: '<circle cx="12" cy="13" r="8" fill="none" stroke="currentColor" stroke-width="2.4"/><path d="M12 9v4.5l3 2M9.5 2.5h5" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/>',
    peligro: '<path d="M12 3l10 17H2z" fill="#e5383b"' + st(1.8) + '/><path d="M12 9v5" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/><circle cx="12" cy="17" r="1.3" fill="#fff"/>',
  };
  const item = k => (ITEM[k] ? '<img class="itm" src="img/items/' + k + '.webp" alt="" draggable="false">' : '');
  const prop = k => '<img class="prop" src="img/props/' + k + '.webp" alt="" draggable="false">';
  const icon = (k, cls) => '<i class="ic' + (cls ? ' ' + cls : '') + '">' + svg(ICON[k] || '', '0 0 24 24') + '</i>';
  // corazones como fila de íconos: vivos, perdidos (huecos) y, si hace falta, los que se están rompiendo
  const hearts = (n, max, brk, risky) => { let s = ''; for (let i = 0; i < max; i++) s += i < n ? icon(risky ? 'roto' : 'corazon') : i < n + (brk || 0) ? icon('corazon', 'brk') : icon('hueco'); return '<span class="hearts">' + s + '</span>'; };
  window.SieteArt = { item, prop, icon, hearts, ITEM, svg: (k) => svg(ITEM[k] || '') };
})();
