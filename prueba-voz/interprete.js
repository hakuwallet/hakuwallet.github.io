// Convierte una frase en español en { tipo, titulo, fecha, hora, repite, aviso }. Sin IA y sin enviar nada.
(function (raiz) {
  var DIAS = ['domingo', 'lunes', 'martes', 'miercoles', 'jueves', 'viernes', 'sabado'];
  var MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
  var NUM = { un: 1, uno: 1, una: 1, primero: 1, dos: 2, tres: 3, cuatro: 4, cinco: 5, seis: 6, siete: 7, ocho: 8, nueve: 9, diez: 10, once: 11, doce: 12, trece: 13, catorce: 14, quince: 15, dieciseis: 16, diecisiete: 17, dieciocho: 18, diecinueve: 19, veinte: 20, veintiuno: 21, veintidos: 22, veintitres: 23, veinticuatro: 24, veinticinco: 25, veintiseis: 26, veintisiete: 27, veintiocho: 28, veintinueve: 29, 'treinta y uno': 31, 'treinta y un': 31, treinta: 30, cuarenta: 40, 'cuarenta y cinco': 45, cincuenta: 50 };
  var N = '(\\d{1,2}|' + Object.keys(NUM).sort(function (a, b) { return b.length - a.length; }).join('|') + ')';
  var NN = '(?:' + N.slice(1);
  var D = '(' + DIAS.join('|') + ')', M = '(' + MESES.join('|') + '|setiembre)';
  function num(s) { return /^\d/.test(s) ? +s : NUM[s]; }
  function plano(s) { return s.normalize('NFC').replace(/[^\x00-\x7f]/g, function (c) { var p = c.normalize('NFD').charAt(0); return p.length === 1 ? p : ' '; }).toLowerCase(); }
  function suma(f, n) { return new Date(f.getFullYear(), f.getMonth(), f.getDate() + n); }
  function existe(a, m, d) { var f = new Date(a, m, d); return f.getMonth() === m ? f : null; }

  function interpretar(texto, ahora) {
    ahora = ahora || new Date();
    var orig = texto.normalize('NFC').replace(/\s+/g, ' ').trim(), t = plano(orig);
    var hoy = suma(ahora, 0), fecha = null, hora = null, repite = '', aviso = null, tipo = '', diaFijo = false;
    // Busca un patrón y lo retira del texto, dejando espacios para no mover las posiciones.
    function toma(re) {
      var m = new RegExp('(^|[^a-z0-9])(?:' + re + ')(?![a-z0-9])').exec(t);
      if (!m) return null;
      var i = m.index + m[1].length, l = m[0].length - m[1].length, b = Array(l + 1).join(' ');
      t = t.slice(0, i) + b + t.slice(i + l); orig = orig.slice(0, i) + b + orig.slice(i + l);
      return [m[0]].concat(m.slice(2));
    }
    var m;

    // Aviso previo: "una hora antes"
    if ((m = toma('(?:(?:y )?(?:avisame|recuerdame|con (?:un )?(?:aviso|recordatorio)(?: de)?) )?' + N + ' (minutos?|horas?|dias?) antes'))) aviso = num(m[1]) * (/^m/.test(m[2]) ? 1 : /^h/.test(m[2]) ? 60 : 1440);

    // Tipo
    if (/(^|\W)(recuerdame|recordarme|recuerda|recordatorio|avisame|hazme acordar|acuerdame)(?!\w)/.test(t)) tipo = 'recordatorio';
    else if (/^\W*(nota|anota|apunta|toma nota)(?!\w)/.test(t)) tipo = 'nota';
    else if (/(^|\W)(tarea|pendiente)(?!\w)/.test(t)) tipo = 'tarea';

    // Dentro de un rato: "en 20 minutos", "en media hora"
    if ((m = toma('(?:en|dentro de) (media hora|' + NN + ' (?:minutos?|horas?)(?: y media)?)'))) {
      var q = /^(.*?) (minuto|hora)/.exec(m[1]), min = m[1] === 'media hora' ? 30 : num(q[1]) * (q[2] === 'hora' ? 60 : 1) + (/y media$/.test(m[1]) ? 30 : 0);
      var f = new Date(ahora.getTime() + min * 60000); fecha = suma(f, 0); hora = [f.getHours(), f.getMinutes()];
    }

    // Hora. Va antes que la fecha para no confundir "de la mañana" con "mañana".
    var MOM = '(?: ?(a\\.? ?m\\.?|p\\.? ?m\\.?|(?:de|por|en) la (?:manana|tarde|noche|madrugada)|del? (?:mediodia|dia)))?';
    var MINS = '(?::(\\d{2})| y (media|cuarto|' + NN + ')| menos (cuarto|' + NN + ')|)';
    var minutos = function (s) { return s === 'media' ? 30 : s === 'cuarto' ? 15 : num(s); };
    function pon(h, mi, mom) {
      mom = (mom || '').replace(/[. ]/g, '');
      if (h > 23 || mi > 59) return;
      if (!mom && h >= 1 && h <= 12) {
        // Parte del día dicha aparte ("el viernes en la tarde a las 5")
        var s = toma('(?:de|por|en) la (?:manana|tarde|noche|madrugada)'); if (s) mom = s[0].replace(/[^a-z]/g, '');
      }
      if (h <= 12) {
        if (/^pm|tarde/.test(mom)) { if (h < 12) h += 12; }
        else if (/noche/.test(mom)) h = h === 12 ? 0 : h < 5 ? h : h + 12;
        else if (/^am|manana|madrugada/.test(mom)) { if (h === 12) h = 0; }
        else if (!mom && h >= 1 && h <= 6) h += 12;
      }
      hora = [h, mi];
    }
    if (!hora) {
      if ((m = toma('(?:a )?(un cuarto|' + NN + ')(?: minutos)? para las? ' + N + MOM))) { var hh = num(m[2]); pon(hh, 0, m[3]); if (hora) { var tot = (hora[0] * 60 + 1440 - (m[1] === 'un cuarto' ? 15 : num(m[1]))) % 1440; hora = [Math.floor(tot / 60), tot % 60]; } }
      else if ((m = toma('(?:a|para|desde|tipo|sobre) las? ' + N + MINS + MOM + '(?: en punto)?')) || (m = toma('(\\d{1,2}):(\\d{2})()()' + MOM)) || (m = toma('(\\d{1,2})()()() ?(a\\.? ?m\\.?|p\\.? ?m\\.?)'))) {
        pon(num(m[1]), m[2] ? +m[2] : m[3] ? minutos(m[3]) : 0, m[5]);
        if (hora && m[4]) { var r = (hora[0] * 60 + 1440 - minutos(m[4])) % 1440; hora = [Math.floor(r / 60), r % 60]; }
      }
      else if (toma('(?:al?|a el) ?medio ?dia')) hora = [12, 0];
      else if (toma('a (?:la )?media ?noche')) hora = [0, 0];
    }

    // Repetición
    if (toma('(?:todos los dias|cada dia|diariamente|a diario)')) repite = 'todos los días';
    else if (toma('(?:entre semana|de lunes a viernes)')) repite = 'de lunes a viernes';
    else if ((m = toma('(?:cada|todos los) ' + D + '(?:e?s)?')) || (m = toma('todos los (sabado|domingo)s'))) { var di = DIAS.indexOf(m[1]); repite = 'cada ' + DIAS[di]; fecha = prox(di); }
    else if ((m = toma('(?:el )?(?:dia )?' + N + ' de cada mes')) || (m = toma('cada mes el (?:dia )?' + N)) || (m = toma('todos los ' + N + ' de(?:l| cada) mes'))) { repite = 'cada mes'; fecha = delMes(num(m[1])); }
    else if (toma('(?:cada mes|todos los meses|mensualmente)')) repite = 'cada mes';
    else if (toma('(?:cada semana|todas las semanas|semanalmente)')) repite = 'cada semana';
    else if (toma('(?:cada ano|todos los anos)')) repite = 'cada año';

    function prox(d) { var n = (d - hoy.getDay() + 7) % 7; if (n === 0 && !(hora && (hora[0] * 60 + hora[1] > ahora.getHours() * 60 + ahora.getMinutes()) && repite)) n = 7; return suma(hoy, n); }
    function delMes(d) { for (var k = 0; k < 3; k++) { var f = existe(hoy.getFullYear(), (hoy.getMonth() + k), d) || (hoy.getMonth() + k > 11 ? existe(hoy.getFullYear() + 1, hoy.getMonth() + k - 12, d) : null); if (f && f >= hoy) return f; } return null; }

    // Fecha
    if (!fecha) {
      if (toma('pasado manana')) fecha = suma(hoy, 2);
      else if ((m = toma('(?:el )?(?:' + D + ',? )?(?:el )?(?:dia )?' + N + ' de ' + M + '(?: (?:de|del) (\\d{4}))?'))) {
        var me = m[3] === 'setiembre' ? 8 : MESES.indexOf(m[3]); fecha = existe(m[4] ? +m[4] : hoy.getFullYear(), me, num(m[2]));
        if (fecha && !m[4] && fecha < hoy) fecha = existe(hoy.getFullYear() + 1, me, num(m[2]));
        diaFijo = true;
      }
      else if ((m = toma('(?:el )?' + D + ' (?:de )?(?:la )?(?:proxima semana|semana (?:que viene|entrante|proxima))')) || (m = toma('(?:la )?(?:proxima semana|semana (?:que viene|entrante|proxima)) (?:el )?' + D))) {
        var w = DIAS.indexOf(m[1]), lunes = suma(hoy, 7 - (hoy.getDay() + 6) % 7); fecha = suma(lunes, (w + 6) % 7);
      }
      else if ((m = toma('(?:este |el )?(?:proximo )?' + D + '(?: (?:proximo|que viene))?(?: ' + N + ')?'))) {
        fecha = prox(DIAS.indexOf(m[1]));
        if (m[2]) fecha = delMes(num(m[2])) || fecha;
      }
      else if (toma('(?:el dia de )?manana')) fecha = suma(hoy, 1);
      else if (toma('(?:el dia de )?hoy')) fecha = hoy;
      else if (toma('esta (?:noche|tarde|manana)')) fecha = hoy;
      else if ((m = toma('(?:en|dentro de) ' + N + ' (dias?|semanas?)'))) fecha = suma(hoy, num(m[1]) * (/^s/.test(m[2]) ? 7 : 1));
      else if ((m = toma('el (?:dia )?' + N)) && num(m[1]) <= 31) { fecha = delMes(num(m[1])); diaFijo = true; }
      else if (toma('(?:la )?(?:proxima semana|semana (?:que viene|entrante|proxima))')) fecha = suma(hoy, 7 - (hoy.getDay() + 6) % 7);
    }
    if (!fecha && (hora || repite)) {
      fecha = hoy;
      if (hora && hora[0] * 60 + hora[1] <= ahora.getHours() * 60 + ahora.getMinutes()) fecha = suma(hoy, 1);
      if (repite === 'de lunes a viernes') while (fecha.getDay() % 6 === 0) fecha = suma(fecha, 1);
    }

    // Título: lo que queda, sin la orden inicial ni conectores sueltos
    var partes = orig.replace(/[.,;:¿?¡!]+(?=\s|$)/g, ' ').replace(/[¿¡]/g, ' ').replace(/\s+/g, ' ').trim(), antes;
    do {
      antes = partes;
      var p = plano(partes), x = /^(?:por favor|oye|hola|agendame|agendar|agenda|programame|programa|crea(?:me)?|pon(?:me)?|agrega(?:me)?|anota(?:me)?|apunta(?:me)?|toma nota|nota|recuerdame|recordarme|recuerda|avisame|hazme acordar|acuerdame|necesito|quiero|tengo(?: que)?|(?:un |una )?(?:recordatorio|tarea|pendiente|evento)|que|de|para|el|la|los|las|a|y|en|con|una|un)(?= |$)/.exec(p);
      if (x) partes = partes.slice(x[0].length).trim();
      p = plano(partes); x = / (?:a|el|la|las|los|de|del|para|en|y|por|que|con)$/.exec(p);
      if (x) partes = partes.slice(0, x.index).trim();
    } while (partes !== antes);
    if (!tipo) tipo = hora || /(^|\W)(cita|reunion|agenda\w*)(?!\w)/.test(plano(texto)) ? 'cita' : fecha ? 'recordatorio' : 'nota';
    return { tipo: tipo, titulo: partes ? partes.charAt(0).toUpperCase() + partes.slice(1) : '', fecha: fecha, hora: hora, repite: repite, aviso: aviso };
  }

  function dos(n) { return (n < 10 ? '0' : '') + n; }
  function clave(r) { return [r.fecha ? r.fecha.getFullYear() + '-' + dos(r.fecha.getMonth() + 1) + '-' + dos(r.fecha.getDate()) : '', r.hora ? dos(r.hora[0]) + ':' + dos(r.hora[1]) : '', r.repite, r.aviso || ''].join('|'); }
  var api = { interpretar: interpretar, clave: clave };
  if (typeof module !== 'undefined') module.exports = api; else raiz.Interprete = api;
})(this);
