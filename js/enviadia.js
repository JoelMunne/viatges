/* =================== ENVIAR EL PLA D'UN DIA ===================
   Al calendari, dins de cada dia: el que hi ha, per hores, en un missatge de WhatsApp a punt per triar a qui s'envia.
   Només hi va el que cal per moure's (hores, adreça, on us trobeu): ni codis de reserva ni diners */
function emoCosa(x){ return x.k === 'T' ? tIcon(x.l.t.tipus) : x.k === 'L' ? tIcon(x.o.tipus) : x.k === 'A' ? '🏨' : /[^\x00-\x7f]/.test(x.o.ic || x.o.i || '') ? x.o.ic || x.o.i : '📍'; }
function textDia(n, E, Q){ var L = llocDia(n, Q), r = rang(), T = [], net = function(h){ var d = document.createElement('div'); d.innerHTML = String(h || '').replace(/<sup>/g, ' (').replace(/<\/sup>/g, ')'); return d.textContent.trim(); };
  E.forEach(function(x){ if (x.k === 'G') return; var h = net(x.hora), t = x.t, s = '', sota = [], o = x.k === 'T' ? x.l.t : x.o, m = o.mes || {};
    if (x.k === 'T') { s = x.fi ? '' : [o.companyia, x.l.num].filter(Boolean).join(' '); if (!x.fi && !x.l.torn) { if (m.checkin) sota.push('Cal ser-hi a les ' + m.checkin); if (m.sortida) sota.push('Surt de ' + m.sortida); } if (o.pla) sota.push('Encara per reservar'); }
    else if (x.k === 'A') { if (x.fi) { h = o.horaSortida ? 'fins a les ' + o.horaSortida : ''; t = 'Deixar ' + t; } else { var hi = dn(o.entrada) === n; if (hi) { h = o.horaEntrada ? 'des de les ' + o.horaEntrada : ''; if (o.adreca) sota.push(o.adreca); } t = (hi ? 'Entrada a ' : 'Dormiu a ') + t; if (o.pla) sota.push('Encara per reservar'); } }
    else if (x.k === 'X') { var a = llista('activitats').filter(function(y){ return cardId('X', y.id) === o.id; })[0]; if (a && a.puntTrobada) sota.push('Us trobeu a ' + a.puntTrobada); if (a && a.pla) sota.push('Encara per reservar'); }
    T.push(emoCosa(x) + ' ' + (h ? '*' + h + '*  ' : '') + t + (s ? ' (' + s + ')' : '') + sota.map(function(y){ return '\n      ' + y; }).join('')); });
  var d = fdL(n); return '*' + d.charAt(0).toUpperCase() + d.slice(1) + '*\n' + (L.nom ? L.nom + ', dia ' : 'Dia ') + (n - r[0] + 1) + ' de ' + (r[1] - r[0] + 1) + '\n\n' + T.join('\n') + '\n\nTot el viatge: ' + enllac(); }
/* només si aquell dia hi ha alguna cosa més que despeses */
function botoEnvia(n, E, Q){ if (!E.some(function(x){ return x.k !== 'G'; })) return ''; var u = (window.innerWidth < 1025 ? 'https://wa.me/?text=' : 'https://web.whatsapp.com/send?text=') + encodeURIComponent(textDia(n, E, Q));
  return '<a class="chipbtn cdr-w" target="_blank" rel="noopener noreferrer" href="' + esc(u) + '" title="Enviar el pla del dia per WhatsApp">' + ico('send') + 'Enviar</a>'; }
