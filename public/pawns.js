// Klasik piyonlar (24x24 beyaz simgeler) ve ortak piyon çizimi
window.PAWNS = {
  bardak: '<path d="M5 4h14l-2 16H7z" fill="#fff"/><path d="M5.4 7h13.2" stroke="#0004" stroke-width="1.6"/>',
  yildiz: '<path d="M12 2.5l2.9 6 6.6.8-4.9 4.5 1.3 6.5L12 17l-5.9 3.3 1.3-6.5L2.5 9.3l6.6-.8z" fill="#fff"/>',
  tac: '<path d="M3 18l-1-11 6 4 4-7 4 7 6-4-1 11z" fill="#fff"/><rect x="3" y="19" width="18" height="2.5" rx="1" fill="#fff"/>',
  kalp: '<path d="M12 21s-8.5-5.4-8.5-11.2C3.5 6.6 6 4.5 8.5 4.5c1.6 0 2.8.8 3.5 2 .7-1.2 1.9-2 3.5-2 2.5 0 5 2.1 5 5.3C20.5 15.6 12 21 12 21z" fill="#fff"/>',
  simsek: '<path d="M13.5 2L4.5 13.5h6L9 22l10-12.5h-6.2z" fill="#fff"/>',
  sapka: '<rect x="7" y="4" width="10" height="12" rx="1.5" fill="#fff"/><rect x="2.5" y="16" width="19" height="3.5" rx="1.7" fill="#fff"/><rect x="7" y="12.5" width="10" height="2" fill="#0004"/>',
  zar: '<rect x="3.5" y="3.5" width="17" height="17" rx="4" fill="#fff"/><g fill="#0007"><circle cx="8.5" cy="8.5" r="1.7"/><circle cx="12" cy="12" r="1.7"/><circle cx="15.5" cy="15.5" r="1.7"/></g>',
  ay: '<path d="M15.5 3.2A9 9 0 1 0 20.8 16 7.5 7.5 0 0 1 15.5 3.2z" fill="#fff"/>'
};
window.PAWN_NAMES = { bardak: 'Bardak', yildiz: 'Yıldız', tac: 'Taç', kalp: 'Kalp', simsek: 'Şimşek', sapka: 'Şapka', zar: 'Zar', ay: 'Ay' };
// p: {name, color, av}; returns HTML for a round token
window.tokHTML = function (p, cls) {
  const e = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const av = p.av || '', col = e(p.color);
  if (av.startsWith('img:/av/')) return `<span class="tok img ${cls || ''}" style="border-color:${col};background-image:url('${e(av.slice(4))}')" title="${e(p.name)}"></span>`;
  if (av.startsWith('icon:') && PAWNS[av.slice(5)]) return `<span class="tok ${cls || ''}" style="background:${col}" title="${e(p.name)}"><svg viewBox="0 0 24 24">${PAWNS[av.slice(5)]}</svg></span>`;
  return `<span class="tok ${cls || ''}" style="background:${col}" title="${e(p.name)}">${e((p.name[0] || '?').toUpperCase())}</span>`;
};
