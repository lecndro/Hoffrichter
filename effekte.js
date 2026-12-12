/* Kleine Bewegungen: Höhenlinien mit Tiefe, Startlogo leuchtet auf und wandert beim Scrollen in die Leiste. */
/* Vorgeladene Seiten: Animationen erst starten, wenn die Seite wirklich angezeigt wird */
function wennSichtbar(los) {
  if (document.prerendering) document.addEventListener('prerenderingchange', los, { once: true });
  else los();
}

/* Seitenüberschrift: die Linie zeichnet sich wie im Logo, Start und Öffnung unten rechts */
(function () {
  var feld = document.querySelector('.titelfeld');
  if (!feld) return;
  var ns = 'http://www.w3.org/2000/svg';
  var svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('class', 'rahmen');
  svg.setAttribute('aria-hidden', 'true');
  var linie = document.createElementNS(ns, 'path');
  svg.appendChild(linie);
  feld.appendChild(svg);
  var form = function () {
    var w = feld.offsetWidth, h = feld.offsetHeight, r = 24, o = 1.5;
    // wie im Logo: die untere Linie biegt in den Stiel ein, daneben eine kleine Lücke
    var zb = parseFloat(getComputedStyle(zweig).width), zh = parseFloat(getComputedStyle(zweig).height);
    var m = Math.min(zb / 480, zh / 600), stiel = w / 2 - 31 * m, bogen = 80 * m;
    linie.setAttribute('d', ['M', stiel + 16, h - o, 'L', w - r, h - o, 'Q', w - o, h - o, w - o, h - r,
      'L', w - o, r, 'Q', w - o, o, w - r, o, 'L', r, o, 'Q', o, o, o, r,
      'L', o, h - r, 'Q', o, h - o, r, h - o, 'L', stiel - bogen, h - o, 'Q', stiel, h - o, stiel, h - o - bogen].join(' '));
  };
  // Pflanze aus dem Logo unter der Überschrift
  var zweig = document.createElementNS(ns, 'svg');
  zweig.setAttribute('class', 'zweig');
  zweig.setAttribute('viewBox', '55 -20 480 600');
  zweig.setAttribute('aria-hidden', 'true');
  var teile_nr = 0;
  var teile = [
    'M264 500L264 420Q264 340 268 285',
    // drei Blätter wie im Logo: rechts unten, links, rechts oben
    'M264 560Q278 530 325 515L386 497Q409 490 410 468L412 398Q412 365 380 376L297 418Q275 428 266 415',
    'M264 455C205 462 160 432 120 398Q76 372 74 335L72 265Q70 230 105 237L225 270Q249 277 251 300L264 455',
    'M268 345Q290 330 345 310L475 262Q503 252 506 225L514 92Q515 50 478 63L303 140Q276 152 274 180L268 345'
  ].map(function (d) {
    var teil = document.createElementNS(ns, 'path');
    teil.setAttribute('d', d);
    teil.setAttribute('pathLength', '1');
    if (teile_nr++) teil.setAttribute('transform', 'translate(0 -60)');
    zweig.appendChild(teil);
    return teil;
  });
  feld.appendChild(zweig);
  form();
  if (window.ResizeObserver) new ResizeObserver(form).observe(feld);
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || !linie.animate) return;
  linie.style.visibility = 'hidden';
  teile.forEach(function (teil) { teil.style.visibility = 'hidden'; });
  // Eine durchgehende Bewegung: Die Linie läuft langsam aus, geht ohne Halt in den Stiel über,
  // und jedes Blatt entfaltet sich in dem Moment, in dem der Stiel bei ihm ankommt.
  // Erst beim Start sichtbar (kein fill nach vorne), sonst blitzen Punkte an den Linienenden auf.
  var zeichne = function (el, lang, dauer, start, kurve) {
    el.style.strokeDasharray = lang + ' ' + lang * 2;
    var bild = el.animate([{ strokeDashoffset: lang * 1.001, visibility: 'visible' }, { strokeDashoffset: 0, visibility: 'visible' }],
      { duration: dauer, delay: start, easing: kurve, fill: 'forwards' });
    bild.onfinish = function () { el.style.visibility = ''; el.style.strokeDasharray = ''; bild.cancel(); };
  };
  wennSichtbar(function () {
    form();
    zeichne(linie, linie.getTotalLength(), 1600, 300, 'cubic-bezier(.5,0,.5,.92)');
    zeichne(teile[0], 1, 260, 1890, 'linear');
    var blatt = 'cubic-bezier(.3,.45,.25,1)';
    zeichne(teile[1], 1, 850, 1900, blatt);
    zeichne(teile[2], 1, 950, 2030, blatt);
    zeichne(teile[3], 1, 1100, 2150, blatt);
  });
})();
(function () {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var maus = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  var wurzel = document.documentElement;

  /* ---------- Höhenlinien mit Tiefe (nur Maus) ---------- */
  if (maus) {
    var zx = 0, zy = 0, ax = 0, ay = 0, laeuft = false;
    var schritt = function () {
      ax += (zx - ax) * 0.08;
      ay += (zy - ay) * 0.08;
      wurzel.style.setProperty('--px', ax.toFixed(2));
      wurzel.style.setProperty('--py', ay.toFixed(2));
      if (Math.abs(zx - ax) > 0.05 || Math.abs(zy - ay) > 0.05) requestAnimationFrame(schritt);
      else laeuft = false;
    };
    addEventListener('pointermove', function (e) {
      zx = -(e.clientX / innerWidth - 0.5) * 22;
      zy = -(e.clientY / innerHeight - 0.5) * 22;
      if (!laeuft) { laeuft = true; requestAnimationFrame(schritt); }
    }, { passive: true });
  }

  /* ---------- Startlogo ---------- */
  var bereich = document.querySelector('.hero-start');
  var titel = bereich && bereich.querySelector('.logo-hero');
  var vorne = titel && titel.querySelector('img');
  var ziel = document.querySelector('.side .logo img');
  if (!titel || !vorne) return;
  var seite = ziel && ziel.closest('.logo');

  /* Leuchten: ein Lichtstrahl läuft vom Ende unten rechts der Linie des Symbols entlang, bis alles leuchtet */
  var koerper = document.createElement('span');
  koerper.className = 'leuchten an';
  titel.appendChild(koerper);
  vorne.classList.add('basis');
  koerper.appendChild(vorne);
  var licht = null;
  var ende = function () {
    if (licht && licht.parentNode) licht.parentNode.removeChild(licht);
    koerper.classList.remove('an');
    vorne.classList.remove('basis');
    vorne.style.opacity = '';
  };
  var heller = function (fertigAb) {
    var an = vorne.animate([{ opacity: 0.1 }, { opacity: 1 }], { duration: 650, easing: 'ease-in-out', fill: 'forwards' });
    if (fertigAb) an.onfinish = ende;
  };
  var wegBild = new Image();
  wegBild.onload = function () {
    try {
      var w = wegBild.naturalWidth, h = wegBild.naturalHeight;
      var z = document.createElement('canvas'); z.width = w; z.height = h;
      var g = z.getContext('2d', { willReadFrequently: true });
      g.drawImage(wegBild, 0, 0);
      var daten = g.getImageData(0, 0, w, h).data;
      var pos = [], weg = [], deck = [], laenge = 0;
      for (var i = 0, n = w * h; i < n; i++) {
        var wert = (daten[i * 4] << 8) | daten[i * 4 + 1];
        if (wert < 65535 && daten[i * 4 + 2] > 0) {
          pos.push(i); weg.push(wert / 20); deck.push(daten[i * 4 + 2]);
          if (wert / 20 > laenge) laenge = wert / 20;
        }
      }
      licht = document.createElement('canvas');
      licht.width = w; licht.height = h; licht.className = 'licht';
      licht.setAttribute('aria-hidden', 'true');
      koerper.appendChild(licht);
      var cx = licht.getContext('2d');
      var bild = cx.createImageData(w, h), px = bild.data;
      var weich = 30, kopf = 130, dauer = 2300, begin = performance.now() + 250, hell = false;
      var lauf = function (jetzt) {
        var t = (jetzt - begin) / dauer;
        if (t < 0) { requestAnimationFrame(lauf); return; }
        t = Math.min(1, t);
        var D = (t * t * (3 - 2 * t)) * (laenge + weich + 4);
        for (var k = 0; k < pos.length; k++) {
          var d = D - weg[k], o = pos[k] * 4;
          if (d <= 0) { px[o + 3] = 0; continue; }
          var l = d >= weich ? 1 : d / weich;
          var s = d >= kopf ? 0 : 1 - d / kopf; // Kopf des Lichtstrahls ist weißlicher
          px[o] = 248 + 2 * s; px[o + 1] = 222 + 6 * s; px[o + 2] = 140 + 18 * s;
          px[o + 3] = deck[k] * l;
        }
        cx.putImageData(bild, 0, 0);
        if (t >= 0.8 && !hell) { hell = true; heller(); }
        if (t < 1) requestAnimationFrame(lauf);
        else licht.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 550, delay: 150, fill: 'forwards' }).onfinish = ende;
      };
      requestAnimationFrame(lauf);
    } catch (fehler) { heller(true); }
  };
  wegBild.onerror = function () { heller(true); };
  wennSichtbar(function () {
    if (window.LOGO_WEG) wegBild.src = window.LOGO_WEG; else heller(true);
    setTimeout(ende, 9000);
  });

  /* Beim Scrollen wandert das Logo zur Leiste und erscheint dort über den Reitern */
  if (!ziel || !seite) return;
  var start = null, wartet = false;
  var messen = function () {
    titel.style.translate = ''; titel.style.scale = '';
    var r = vorne.getBoundingClientRect();
    start = { x: r.left + r.width / 2 + scrollX, y: r.top + r.height / 2 + scrollY, b: r.width };
  };
  var zeichnen = function () {
    wartet = false;
    if (!start) messen();
    var t = ziel.getBoundingClientRect();
    var strecke = Math.max(260, start.b * 0.95);
    var p = Math.min(1, Math.max(0, scrollY / strecke));
    var e = p * p * (3 - 2 * p);
    var sx = start.x - scrollX, sy = start.y - scrollY; // aktuelle Lage im Fenster
    var tx = t.left + t.width / 2, ty = t.top + t.height / 2;
    var gr = Math.max(0.12, t.width / start.b);
    titel.style.translate = ((tx - sx) * e).toFixed(1) + 'px ' + ((ty - sy) * e).toFixed(1) + 'px';
    titel.style.scale = (1 - (1 - gr) * e).toFixed(3);
    var weg = Math.min(1, Math.max(0, (p - 0.72) / 0.28));
    koerper.style.opacity = (1 - weg).toFixed(2);
    seite.style.opacity = weg.toFixed(2);
  };
  var anfrage = function () { if (!wartet) { wartet = true; requestAnimationFrame(zeichnen); } };
  addEventListener('scroll', anfrage, { passive: true });
  addEventListener('resize', function () { start = null; anfrage(); });
  addEventListener('load', function () { start = null; anfrage(); });
  anfrage();
})();

/* Drei Schritte am Handy: wie weit die Linie gelb ist, hängt von der Scrollhöhe ab */
(function () {
  var liste = document.querySelector('.steps');
  if (!liste) return;
  var schmal = window.matchMedia('(max-width: 800px)');
  var punkte = liste.querySelectorAll('li');
  var wartet = false;
  liste.classList.add('leuchtweg');
  var zeichnen = function () {
    wartet = false;
    if (!schmal.matches) return;
    var marke = window.innerHeight * 0.66;   // gedachte Lesehöhe im unteren Drittel
    punkte.forEach(function (li) {
      var r = li.getBoundingClientRect();
      li.classList.toggle('an', marke >= r.top + 22);
      // die Linie beginnt 52px unter dem Punkt und reicht 20px über den Eintrag hinaus
      var anteil = (marke - (r.top + 52)) / (r.height - 32);
      li.style.setProperty('--fuell', Math.max(0, Math.min(1, anteil)) * 100 + '%');
    });
  };
  var anfrage = function () { if (!wartet) { wartet = true; requestAnimationFrame(zeichnen); } };
  window.addEventListener('scroll', anfrage, { passive: true });
  window.addEventListener('resize', anfrage);
  zeichnen();
})();
