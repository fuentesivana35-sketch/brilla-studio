/* Brilla Studio · escenas animadas. Concepto: «tú pones la luz».
   Todo aquí es un añadido: la página ya está completa sin este archivo. Cada escena va en su propio
   try/catch, se pausa cuando no se ve y respeta prefers-reduced-motion. */
(() => {
  'use strict';
  const d = document, raiz = d.documentElement, C = window.BRILLA || {};
  const $ = (s, r = d) => r.querySelector(s);
  const $$ = (s, r = d) => [...r.querySelectorAll(s)];
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const rnd = (a, b) => a + Math.random() * (b - a);
  const suave = k => k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
  const reducir = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const celular = matchMedia('(max-width: 760px)').matches;
  const CLARO = '#ECE6D3', OSCURO = '#221712', PLATA = '#C0BFB2';

  const crear = (tag, clase, html) => { const e = d.createElement(tag); if (clase) e.className = clase; if (html) e.innerHTML = html; return e; };
  const correr = (nombre, fn) => { try { fn(); } catch (err) { console.warn('Brilla: se omite la escena ' + nombre, err); } };
  /* Cada escena se prepara en su propia tarea: juntas ocupaban el hilo principal de golpe y en celular
     retrasaban la respuesta a los toques (TBT). */
  let cola = Promise.resolve();
  const ceder = () => new Promise(r => { if (window.scheduler && scheduler.yield) scheduler.yield().then(r); else setTimeout(r); });
  const escena = (nombre, fn) => { cola = cola.then(ceder).then(() => correr(nombre, fn)); };
  const alVer = (el, fn, opciones = { threshold: .25 }) => {
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { io.disconnect(); fn(); } }, opciones);
    io.observe(el);
  };
  /* ciclo de animación que solo corre mientras el elemento está en pantalla y la pestaña visible */
  const ciclo = (el, fn) => {
    let visible = false, corriendo = false;
    const paso = t => { if (!visible || d.hidden) { corriendo = false; return; } fn(t); requestAnimationFrame(paso); };
    const arrancar = () => { if (!corriendo && visible && !d.hidden) { corriendo = true; requestAnimationFrame(paso); } };
    new IntersectionObserver(([e]) => { visible = e.isIntersecting; arrancar(); }).observe(el);
    d.addEventListener('visibilitychange', arrancar);
  };
  const lienzo = (c, w, h, fijo) => {
    const dpr = fijo || Math.min(devicePixelRatio || 1, celular ? 1.5 : 2);
    c.width = Math.round(w * dpr); c.height = Math.round(h * dpr);
    const x = c.getContext('2d'); x.setTransform(dpr, 0, 0, dpr, 0, 0);
    return x;
  };
  /* un reflejo: rectángulo pequeño de borde definido */
  const reflejo = (x, px, py, w, h, giro, color, alfa) => {
    x.save(); x.translate(px, py); x.rotate(giro); x.globalAlpha = alfa; x.fillStyle = color;
    x.fillRect(-w / 2, -h / 2, w, h); x.restore();
  };

  /* Puntos sobre las letras reales: los reflejos se juntan justo donde está el texto. */
  const puntosDeTexto = (base, elementos, cuantos) => {
    const b0 = base.getBoundingClientRect(), cajas = elementos.map(e => e.getBoundingClientRect()), c = d.createElement('canvas');
    const o = { left: Math.min(...cajas.map(r => r.left)) - 8, top: Math.min(...cajas.map(r => r.top)) - 24 };
    c.width = Math.ceil(Math.max(...cajas.map(r => r.right)) - o.left + 16); c.height = Math.ceil(Math.max(...cajas.map(r => r.bottom)) - o.top + 24);
    const dx = o.left - b0.left, dy = o.top - b0.top;
    const x = c.getContext('2d', { willReadFrequently: true });
    x.textBaseline = 'middle'; x.fillStyle = '#000';
    for (const el of elementos) {
      const s = getComputedStyle(el);
      x.font = `${s.fontWeight} ${s.fontSize} ${s.fontFamily}`;
      if ('letterSpacing' in x) x.letterSpacing = s.letterSpacing === 'normal' ? '0px' : s.letterSpacing;
      const nodos = d.createTreeWalker(el, NodeFilter.SHOW_TEXT);
      for (let n = nodos.nextNode(); n; n = nodos.nextNode()) {
        const re = /\S+/g; let m;
        while ((m = re.exec(n.data))) {
          const r = d.createRange(); r.setStart(n, m.index); r.setEnd(n, m.index + m[0].length);
          const q = r.getBoundingClientRect();
          x.fillText(s.textTransform === 'uppercase' ? m[0].toUpperCase() : m[0], q.left - o.left, q.top - o.top + q.height / 2);
        }
      }
    }
    const datos = x.getImageData(0, 0, c.width, c.height).data, todos = [];
    for (let py = 0; py < c.height; py += 3) for (let px = 0; px < c.width; px += 3) if (datos[(py * c.width + px) * 4 + 3] > 128) todos.push([px + dx, py + dy]);
    for (let i = todos.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [todos[i], todos[j]] = [todos[j], todos[i]]; }
    return todos.slice(0, cuantos);
  };

  /* ════════ 2 · TU NEGOCIO EN PORTADA: el nombre funciona con o sin animación ════════ */
  const comp = $('[data-comp]'), campo = $('#tu-nombre'), rango = comp && $('input[type=range]', comp);
  const cotiza = comp && $('.cn-cta', comp);
  const mensajeNombre = n => n
    ? `Hola, Brilla Studio. Quiero cotizar la página de mi negocio: «${n}». (Página: Brilla · Tu negocio en portada)`
    : (C.mensajes || {}).negocio;
  let ajustarNombre = () => {};
  correr('nombre', () => {
    if (!campo || !comp) return;
    /* texto simple: sin caracteres de control y con longitud limitada */
    const limpiar = v => Array.from(v.replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u202a-\u202e\u2066-\u2069]/g, '').replace(/\s+/g, ' ').trim()).slice(0, 28).join('');
    const nombres = () => $$('.cn-nombre', comp);
    ajustarNombre = () => {
      const original = $('.comp-capa .cn-nombre', comp);
      let t = 10.5;
      nombres().forEach(e => { e.style.fontSize = t + 'cqw'; });
      const cabe = () => original.scrollWidth <= original.clientWidth + 1 && original.offsetHeight <= parseFloat(getComputedStyle(original).lineHeight) * 2 + 2;
      while (!cabe() && t > 5) { t -= .5; original.style.fontSize = t + 'cqw'; }
      nombres().forEach(e => { e.style.fontSize = t + 'cqw'; });
    };
    campo.addEventListener('input', () => {
      const n = limpiar(campo.value);
      nombres().forEach(e => { e.textContent = n || 'TU NEGOCIO'; });
      ajustarNombre();
      if (C.whatsapp && cotiza) cotiza.href = 'https://wa.me/' + C.whatsapp + '?text=' + encodeURIComponent(mensajeNombre(n));
    });
  });

  if (reducir || !window.BRILLA_LISTA) { raiz.classList.remove('apertura', 'en-apertura'); return; }
  raiz.classList.add('anim');

  /* ════════ 1 · APERTURA (máx. 3 s, primera visita de la sesión, se salta con un toque o scroll) ════════ */
  const cine = $('.cine'), palco = cine && $('.cine-palco', cine);
  const posBola = (w, h) => { /* bola del primer cuadro del video (1920×1080) con object-fit: cover */
    const e = Math.max(w / 1920, h / 1080);
    return { x: (w - 1920 * e) / 2 + 958 * e, y: (h - 1080 * e) / 2 + 204 * e, r: 148 * e };
  };
  escena('apertura', () => {
    if (!raiz.classList.contains('apertura')) return;
    const fin = () => { raiz.classList.remove('apertura', 'en-apertura'); };
    if (!palco || scrollY > 40) return fin();
    const capa = crear('div', 'apertura-capa'), c = crear('canvas');
    capa.setAttribute('aria-hidden', 'true'); capa.appendChild(c); d.body.appendChild(capa);
    raiz.classList.add('en-apertura');
    raiz.classList.remove('apertura');
    const W = innerWidth, H = innerHeight, x = lienzo(c, W, H, celular ? 1 : 0), B = posBola(W, palco.clientHeight);
    const foto = new Image(); foto.src = 'img/bola.webp';
    let terminado = false, puntos = null, t0 = 0;
    const eventos = ['pointerdown', 'touchstart', 'wheel', 'keydown', 'scroll'];
    const terminar = () => {
      if (terminado) return; terminado = true;
      eventos.forEach(ev => removeEventListener(ev, terminar));
      capa.classList.add('fuera'); fin();
      setTimeout(() => capa.remove(), 500);
    };
    eventos.forEach(ev => addEventListener(ev, terminar, { passive: true }));
    setTimeout(terminar, 3000); /* tope absoluto */

    const lluvia = Array.from({ length: celular ? 70 : 320 }, () => {
      const a = rnd(0, Math.PI * 2), v = rnd(.25, 1);
      return { a, v, w: rnd(4, 11), h: rnd(2.5, 5), g: rnd(-1.2, 1.2), al: rnd(.45, 1) };
    });
    const N = celular ? 380 : 900;
    const paso = ahora => {
      if (terminado) return;
      if (!t0) t0 = ahora;
      const t = (ahora - t0) / 1000;
      x.clearRect(0, 0, W, H);
      /* el hilo baja y la bola se dibuja en contorno fino */
      const hilo = suave(clamp(t / .45)), trazo = suave(clamp((t - .2) / .7)), aFoto = clamp((t - 1.05) / .35);
      const desvanece = 1 - clamp((t - 1.75) / .45);
      x.strokeStyle = CLARO; x.lineWidth = 1.2; x.globalAlpha = desvanece;
      x.beginPath(); x.moveTo(B.x, 0); x.lineTo(B.x, (B.y - B.r) * hilo); x.stroke();
      x.globalAlpha = (1 - aFoto) * desvanece;
      if (trazo > 0) {
        const fin2 = -Math.PI / 2 + Math.PI * 2 * trazo;
        x.beginPath(); x.arc(B.x, B.y, B.r, -Math.PI / 2, fin2); x.stroke();
        for (const k of [.25, .55, .83]) { x.beginPath(); x.ellipse(B.x, B.y, B.r * k, B.r, 0, -Math.PI / 2, fin2); x.stroke(); }
        for (const k of [-.66, -.34, 0, .34, .66]) {
          const an = B.r * Math.sqrt(1 - k * k);
          x.beginPath(); x.moveTo(B.x - an, B.y + B.r * k); x.lineTo(B.x - an + 2 * an * trazo, B.y + B.r * k); x.stroke();
        }
      }
      /* un rayo de sol la toca */
      const rayo = clamp((t - .85) / .3), rayoFuera = 1 - clamp((t - 1.35) / .35);
      if (rayo > 0 && rayoFuera > 0) {
        const ex = B.x - B.r * .55, ey = B.y - B.r * .35;
        x.globalAlpha = .3 * rayoFuera; x.fillStyle = CLARO; x.beginPath();
        x.moveTo(0, ey - H * .42); x.lineTo(0, ey - H * .3);
        x.lineTo(ex * rayo, ey - H * .3 * (1 - rayo) + 14); x.lineTo(ex * rayo, ey - H * .42 * (1 - rayo) - 14);
        x.closePath(); x.fill();
      }
      if (aFoto > 0 && foto.complete && foto.naturalWidth) {
        x.globalAlpha = aFoto * desvanece; x.drawImage(foto, B.x - B.r, B.y - B.r, B.r * 2, B.r * 2);
      }
      /* cientos de reflejos barren el cuarto y se juntan en el titular */
      const barre = clamp((t - 1.15) / .65), junta = clamp((t - 1.7) / .7);
      if (barre > 0) {
        if (!puntos) puntos = puntosDeTexto(palco, $$('#h-hero .ln', palco), N);
        const alcance = Math.hypot(W, H) * .72, sale = 1 - clamp((t - 2.55) / .35);
        lluvia.forEach(p => {
          const e = 1 - Math.pow(1 - barre, 3), ang = p.a + barre * .5;
          reflejo(x, B.x + Math.cos(ang) * alcance * p.v * e, B.y + Math.sin(ang) * alcance * p.v * e * .8, p.w, p.h, p.g, CLARO, p.al * (1 - junta) * sale);
        });
        x.globalAlpha = sale; x.fillStyle = CLARO; x.beginPath();
        puntos.forEach((q, i) => {
          const p = lluvia[i % lluvia.length], e = suave(clamp(junta * 1.25 - (i % 25) / 100));
          if (e <= 0) return;
          const e0 = 1 - Math.pow(1 - barre, 3), ang = p.a + .5 + (i % 7) * .09;
          const ox = B.x + Math.cos(ang) * alcance * p.v * e0, oy = B.y + Math.sin(ang) * alcance * p.v * e0 * .8;
          x.rect(ox + (q[0] - ox) * e - 2.1, oy + (q[1] - oy) * e - 1.5, 4.2, 3);
        });
        x.fill();
      }
      if (t > 2.4) capa.classList.add('revela');
      requestAnimationFrame(paso);
    };
    /* en tarea aparte: en el mismo cuadro se sumaba a las medidas de app.js */
    (d.fonts ? d.fonts.ready : Promise.resolve()).then(() => requestAnimationFrame(() => setTimeout(() => {
      if (terminado) return;
      puntos = puntosDeTexto(palco, $$('#h-hero .ln', palco), N);
      requestAnimationFrame(paso);
    }))).catch(terminar);
  });

  /* ════════ 1b · REFLEJOS DE LA PORTADA: siguen al cursor o al dedo, con inercia ════════ */
  escena('reflejos de portada', () => {
    if (!palco) return;
    const c = crear('canvas', 'cine-reflejos'); c.setAttribute('aria-hidden', 'true');
    palco.insertBefore(c, $('.momento', palco));
    let W = 0, H = 0, x = null, mx = 0, my = 0, sx = 0, sy = 0;
    const pts = Array.from({ length: celular ? 22 : 62 }, () => ({ x: Math.random(), y: Math.random() * .76, w: rnd(4, 10), h: rnd(3, 6), g: rnd(-.5, .5), z: rnd(.25, 1), f: rnd(0, 6.3) }));
    const medir = () => { W = palco.clientWidth; H = palco.clientHeight; x = lienzo(c, W, H); };
    addEventListener('resize', medir);
    const apunta = (px, py) => { mx = px / innerWidth - .5; my = py / innerHeight - .5; };
    palco.addEventListener('pointermove', e => apunta(e.clientX, e.clientY), { passive: true });
    palco.addEventListener('touchmove', e => apunta(e.touches[0].clientX, e.touches[0].clientY), { passive: true });
    ciclo(palco, t => {
      if (raiz.classList.contains('en-apertura')) return;
      if (!x) medir();
      sx += (mx - sx) * .055; sy += (my - sy) * .055;
      x.clearRect(0, 0, W, H);
      for (const p of pts) {
        const px = p.x * W + sx * 190 * p.z + Math.sin(t * .00022 + p.f) * 14, py = p.y * H + sy * 120 * p.z + Math.cos(t * .00019 + p.f) * 8;
        reflejo(x, px, py, p.w * p.z + 2, p.h * p.z + 1, p.g + sx * .4, CLARO, .18 + .42 * p.z * (.6 + .4 * Math.sin(t * .0007 + p.f)));
      }
    });
  });

  /* ════════ 1c · LA HOJA DE LA LIBRETA SE VUELVE EL FONDO DE LA SIGUIENTE SECCIÓN ════════ */
  escena('hoja', () => {
    if (!palco) return;
    cine.dataset.fin = '.83';
    const hoja = crear('div', 'cine-hoja'); hoja.setAttribute('aria-hidden', 'true'); palco.appendChild(hoja);
    const top = $('.top');
    /* esquinas de la página en blanco en el último cuadro, en fracciones de 1920×1080 */
    const PAG = [[.246, .435], [.523, .485], [.435, .911], [.065, .806]];
    let activo = false, pend = false;
    const pintar = () => {
      pend = false;
      const r = cine.getBoundingClientRect(), W = palco.clientWidth, H = palco.clientHeight;
      const p = clamp(-r.top / ((r.height - innerHeight) || 1)), q = clamp((p - .84) / .15);
      if (q === 0 && !activo) return;
      activo = q > 0;
      const e = Math.max(W / 1920, H / 1080), fw = 1920 * e, fh = 1080 * e, ox = (W - fw) / 2, oy = (H - fh) / 2;
      const cx = ox + .32 * fw, cy = oy + .66 * fh; /* centro de la página en blanco */
      const z = suave(clamp(q / .7)), esc = 1 + z * (celular ? 1.2 : 1.6);
      const X = clamp(cx + (ox - cx) * esc + (W / 2 - cx) * z, W - fw * esc, 0), Y = clamp(cy + (oy - cy) * esc + (H / 2 - cy) * z, H - fh * esc, 0);
      cine.zoom = q ? { x: (X - ox) / W, y: (Y - oy) / H, s: esc, ox: ox / W, oy: oy / H } : null;
      cine.dispatchEvent(new Event('brilla:zoom'));
      const pts = PAG.map(([a, b]) => [X + a * fw * esc, Y + b * fh * esc]);
      const abre = suave(clamp((q - .35) / .65)), esq = [[0, 0], [W, 0], [W, H], [0, H]];
      const final = pts.map((v, i) => [v[0] + (esq[i][0] - v[0]) * abre, v[1] + (esq[i][1] - v[1]) * abre]);
      hoja.style.clipPath = 'polygon(' + final.map(v => `${v[0].toFixed(1)}px ${v[1].toFixed(1)}px`).join(',') + ')';
      hoja.style.opacity = clamp((q - .12) / .5).toFixed(3);
      cine.classList.toggle('en-hoja', q > .05);
      if (r.bottom > 64) top.dataset.t = q > .72 ? 'claro' : 'oscuro';
    };
    const pedir = () => { if (!pend) { pend = true; requestAnimationFrame(pintar); } };
    addEventListener('scroll', pedir, { passive: true }); addEventListener('resize', pedir); pedir();
  });

  /* ════════ 2b · EL COMPARADOR SE DIVIDE EN CUADRITOS DE ESPEJO ════════ */
  escena('espejos del comparador', () => {
    if (!comp) return;
    alVer(comp, () => {
      const COLS = 6, FILAS = 5, caja = crear('div', 'mosaico'), piezas = [];
      caja.setAttribute('aria-hidden', 'true');
      const capaV = $('.comp-vieja', comp), capaN = $('.comp-nueva', comp);
      for (let f = 0; f < FILAS; f++) for (let k = 0; k < COLS; k++) {
        const t = crear('div', 'tesela'), giro = crear('div', 'tesela-giro');
        for (const [orig, clase] of [[capaV, 'cara-v'], [capaN, 'cara-n']]) {
          const cara = crear('div', 'cara ' + clase), dentro = orig.cloneNode(true);
          dentro.removeAttribute('aria-hidden');
          dentro.style.cssText = `width:${COLS * 100}%;height:${FILAS * 100}%;left:${-k * 100}%;top:${-f * 100}%`;
          cara.appendChild(dentro); giro.appendChild(cara);
        }
        const luz = crear('i'); giro.appendChild(luz); t.appendChild(giro); caja.appendChild(t);
        piezas.push({ giro, luz, x: (k + .5) / COLS * 100, desfase: ((f * 7 + k * 3) % 5 - 2) * 1.4 });
      }
      comp.insertBefore(caja, $('.comp-asa', comp));
      let reposo = 0;
      const poner = () => {
        const p = parseFloat(comp.style.getPropertyValue('--p') || 50);
        let medio = false;
        for (const s of piezas) {
          const t = clamp((s.x + s.desfase - p) / 14 + .5);
          if (t > .001 && t < .999) medio = true;
          s.giro.style.transform = `rotateY(${(t * 180).toFixed(1)}deg)`;
          s.luz.style.opacity = (Math.sin(t * Math.PI) * .75).toFixed(2);
        }
        comp.classList.toggle('en-espejos', medio);
        clearTimeout(reposo); if (medio) reposo = setTimeout(() => comp.classList.remove('en-espejos'), 450);
      };
      new MutationObserver(poner).observe(comp, { attributes: true, attributeFilter: ['style'] });
      poner(); ajustarNombre();
    }, { rootMargin: '200px 0px' });
  });

  escena('portada impresa', () => {
    if (!campo || !comp) return;
    let espera = 0, anim = 0;
    const luz = crear('div', 'sol', '<b></b><b></b>' + Array.from({ length: 9 }, () => `<i style="left:${rnd(4, 92).toFixed(0)}%;top:${rnd(5, 90).toFixed(0)}%;transform:rotate(${rnd(-50, 50).toFixed(0)}deg)"></i>`).join(''));
    luz.setAttribute('aria-hidden', 'true'); comp.appendChild(luz);
    const abrir = () => comp.classList.remove('impresa');
    const imprimir = () => { clearTimeout(espera); if (campo.value.trim()) comp.classList.add('impresa'); };
    const aPortada = () => {
      cancelAnimationFrame(anim);
      const ini = +rango.value, t0 = performance.now();
      const paso = t => { const k = clamp((t - t0) / 700), v = ini * (1 - suave(k)); rango.value = v; comp.style.setProperty('--p', v.toFixed(1)); if (k < 1) anim = requestAnimationFrame(paso); };
      anim = requestAnimationFrame(paso);
    };
    campo.addEventListener('input', () => {
      clearTimeout(espera); abrir();
      if (+rango.value > 0) { rango.dispatchEvent(new Event('input')); aPortada(); }
      espera = setTimeout(imprimir, 1800);
    });
    campo.addEventListener('change', imprimir);
    campo.addEventListener('keydown', e => { if (e.key === 'Enter') { imprimir(); campo.blur(); } });
    rango.addEventListener('pointerdown', () => { cancelAnimationFrame(anim); abrir(); });
  });

  /* ════════ 3 · LOS 10 ESTRENOS: la bola y sus diez espejos ════════ */
  escena('bola de demos', () => {
    const sec = $('#demos'), lista = sec && $('.tabs-demo', sec);
    if (!lista) return;
    const tabs = $$('[role=tab]', lista), N = tabs.length;
    const nombres = tabs.map(t => t.firstChild.textContent.trim()), claves = tabs.map(t => t.dataset.demo);
    const sala = crear('div', 'sala');
    sala.innerHTML = '<div class="bola-foto"><i class="hilo"></i><img src="img/bola.webp" alt="" width="300" height="300" loading="lazy"><span class="facetas"></span></div>';
    const facetas = $('.facetas', sala);
    facetas.innerHTML = Array.from({ length: 14 }, (_, i) => `<b style="top:${12 + (i * 37) % 76}%;--f:${(i * .137 % 1).toFixed(3)}"></b>`).join('');
    const espejos = claves.map((k, i) => {
      const b = crear('button', 'espejo', `<img src="img/mini-${k}.webp" alt="" width="240" height="150" loading="lazy" decoding="async"><span>${nombres[i]}</span>`);
      b.type = 'button'; b.tabIndex = -1; b.setAttribute('aria-hidden', 'true'); b.dataset.i = i;
      sala.appendChild(b); return b;
    });
    const rayo = crear('i', 'rayo'); rayo.setAttribute('aria-hidden', 'true'); sala.appendChild(rayo);
    const pista = crear('p', 'pista', 'Arrastra de lado y elige un espejo.');
    const selector = $('.selector', sec);
    selector.before(sala, pista);

    let giro = 0, vel = 0, meta = 0, arrastra = false, x0 = 0, y0 = 0, ux = 0, movido = 0, W = 0;
    const PASO = 360 / N;
    const pintar = () => {
      const R = Math.min(W * .43, 440);
      espejos.forEach((b, i) => {
        const a = (i * PASO + giro) * Math.PI / 180, z = Math.cos(a), k = (z + 1) / 2;
        b.style.transform = `translate(-50%,-50%) translate(${(Math.sin(a) * R).toFixed(1)}px,${((z - 1) * (celular ? 58 : 82)).toFixed(1)}px) scale(${(.46 + .54 * Math.pow(k, 1.6)).toFixed(3)})`;
        b.style.zIndex = z > .15 ? 4 + Math.round(k * 10) : 1;
        b.style.opacity = (.3 + .7 * k).toFixed(2);
        b.classList.toggle('frente', z > .95);
      });
      facetas.style.setProperty('--g', (((-giro / 360) % 1 + 1) % 1).toFixed(4));
    };
    let visible = false, rueda = false;
    const mover = () => {
      if (rueda) return; rueda = true;
      const paso = () => {
        if (!arrastra) {
          if (Math.abs(vel) > .25) { giro += vel; vel *= .93; meta = Math.round(giro / PASO) * PASO; }
          else { vel = 0; giro += (meta - giro) * .12; }
        }
        pintar();
        if (visible && (arrastra || vel || Math.abs(meta - giro) > .05)) requestAnimationFrame(paso);
        else { rueda = false; if (!vel && !arrastra) { giro = meta; pintar(); } }
      };
      requestAnimationFrame(paso);
    };
    new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      if (visible) { W = sala.clientWidth; sala.classList.add('baja'); pintar(); mover(); }
    }, { threshold: .15 }).observe(sala);
    addEventListener('resize', () => { if (visible) { W = sala.clientWidth; pintar(); } });

    sala.addEventListener('pointerdown', e => { if (e.button) return; arrastra = true; movido = 0; x0 = ux = e.clientX; y0 = e.clientY; vel = 0; });
    sala.addEventListener('pointermove', e => {
      if (!arrastra) return;
      const dx = e.clientX - ux; ux = e.clientX;
      movido = Math.max(movido, Math.abs(e.clientX - x0));
      if (movido > 6) {
        if (!sala.hasPointerCapture(e.pointerId)) sala.setPointerCapture(e.pointerId);
        giro += dx * .32; vel = dx * .32; mover();
      }
    });
    const soltar = () => { if (!arrastra) return; arrastra = false; vel = clamp(vel, -14, 14); meta = Math.round((giro + vel * 6) / PASO) * PASO; mover(); };
    sala.addEventListener('pointerup', soltar);
    sala.addEventListener('pointercancel', () => { arrastra = false; vel = 0; meta = Math.round(giro / PASO) * PASO; mover(); });
    sala.addEventListener('click', e => {
      const b = e.target.closest('.espejo');
      if (!b || movido > 6) return;
      lista.elegir(tabs[+b.dataset.i], 'espejo');
    });

    const girarA = i => {
      const destino = -i * PASO;
      meta = destino + Math.round((giro - destino) / 360) * 360; vel = 0; mover();
    };

    /* cada demo entra con su propia identidad; sus colores solo viven dentro de la proyección */
    const trozos = (n, fn) => Array.from({ length: n }, (_, i) => fn(i)).join('');
    const ENTRADAS = {
      'quedo': capa => { capa.innerHTML = trozos(6, () => '<b></b>'); $$('b', capa).forEach((b, i) => b.animate([{ opacity: 1, backgroundColor: '#1d120b' }, { opacity: .9, backgroundColor: '#c97a35', offset: .45 }, { opacity: 0, backgroundColor: '#c97a35' }], { duration: 620, delay: 90 + [4, 5, 2, 3, 0, 1][i] * 130, fill: 'both' })); },
      'bloom-baby': capa => {
        capa.innerHTML = trozos(14, i => `<b style="left:${(i % 7) * 14.3 + (i > 6 ? 7 : 0) + 3}%;--c:${['#f4a6c0', '#f26a3d', '#8c1f45', '#fff4e6'][i % 4]};--a:${i > 6 ? 30 : 55}%"><i></i></b>`);
        capa.animate([{ backgroundColor: '#173b2a' }, { backgroundColor: '#173b2a', offset: .55 }, { backgroundColor: 'transparent' }], { duration: 1400, fill: 'both' });
        $$('b', capa).forEach((b, i) => b.animate([{ transform: 'translateY(110%)' }, { transform: 'translateY(0)', offset: .55 }, { transform: 'translateY(0)', opacity: 1, offset: .75 }, { transform: 'translateY(30%)', opacity: 0 }], { duration: 1300, delay: (i % 5) * 35, easing: 'ease-out', fill: 'both' }));
      },
      'marometa': (capa, marco) => { marco.animate([{ transform: 'rotate(0deg) scale(.92)' }, { transform: 'rotate(360deg) scale(1)' }], { duration: 1200, easing: 'cubic-bezier(.6,0,.25,1)' }); },
      'copete': capa => {
        capa.innerHTML = '<svg viewBox="0 0 100 130" preserveAspectRatio="none"><path fill="#f6a9c8" d="M0 0H100V96q-4 0-5 6t-5 6q-5 0-5-9t-6-9q-5 0-6 18t-8 18q-7 0-7-20t-7-13q-5 0-6 14t-8 14q-7 0-7-16t-6-12q-5 0-6 10t-8 10q-6 0-6-9t-10-8Z"/></svg>';
        $('svg', capa).animate([{ transform: 'translateY(0)' }, { transform: 'translateY(6%)', offset: .2 }, { transform: 'translateY(102%)' }], { duration: 1400, easing: 'cubic-bezier(.55,0,.4,1)', fill: 'both' });
      },
      'chapuzon': capa => {
        capa.innerHTML = '<svg viewBox="0 0 100 120" preserveAspectRatio="none"><path fill="#2356e8" d="M0 8q12.5-9 25 0t25 0 25 0 25 0V120H0Z"/></svg>';
        $('svg', capa).animate([{ transform: 'translateY(100%)' }, { transform: 'translateY(-6%)', offset: .45 }, { transform: 'translateY(-6%)', offset: .55 }, { transform: 'translateY(100%)' }], { duration: 1450, easing: 'ease-in-out', fill: 'both' });
      },
      'inked-touch': (capa, marco) => {
        capa.innerHTML = trozos(10, i => `<b style="left:${(i % 5) * 24 - 8}%;top:${i > 4 ? 45 : -8}%"></b>`);
        capa.animate([{ backgroundColor: '#140d0c' }, { backgroundColor: 'transparent' }], { duration: 650, fill: 'both' });
        $$('b', capa).forEach((b, i) => b.animate([{ transform: 'translate(0,0) scale(1)', opacity: .85 }, { transform: `translate(${(i % 5 - 2) * 75}%,${i > 4 ? 60 : -60}%) scale(1.5)`, opacity: 0 }], { duration: 900, delay: (i % 4) * 40, easing: 'ease-out', fill: 'both' }));
        $('video', marco).animate([{ clipPath: 'circle(0% at 50% 55%)' }, { clipPath: 'circle(8% at 50% 55%)', offset: .35 }, { clipPath: 'circle(90% at 50% 55%)' }], { duration: 1400, easing: 'ease-in', fill: 'backwards' });
      },
      'modo-dental': capa => {
        capa.innerHTML = '<svg viewBox="0 0 200 120">' + trozos(11, i => { const a = (20 + i * 14) * Math.PI / 180, c = Math.cos(a), s = Math.sin(a); return `<line x1="${100 - c * 52}" y1="${32 + s * 40}" x2="${100 - c * 68}" y2="${32 + s * 56}"/>`; }) + '</svg>';
        capa.animate([{ backgroundColor: '#1b46f5' }, { backgroundColor: '#1b46f5', offset: .72 }, { backgroundColor: 'transparent' }], { duration: 1450, fill: 'both' });
        $$('line', capa).forEach((l, i) => l.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 120, delay: 60 + i * 65, fill: 'both' }));
        $('svg', capa).animate([{ opacity: 1 }, { opacity: 1, offset: .75 }, { opacity: 0 }], { duration: 1450, fill: 'both' });
      },
      'club-2000': capa => {
        capa.innerHTML = trozos(4, i => `<b style="left:${5 + i * 23.5}%;background-image:url(img/club-2000-escritorio.webp);background-position:${i * 33}% 60%"></b>`);
        capa.animate([{ backgroundColor: '#ff2d87' }, { backgroundColor: '#ff2d87', offset: .7 }, { backgroundColor: 'transparent' }], { duration: 1450, fill: 'both' });
        $$('b', capa).forEach((b, i) => b.animate([{ transform: `translateY(-260%) rotate(${[-24, 18, -12, 22][i]}deg)` }, { transform: `translateY(0) rotate(${[-7, 5, -3, 8][i]}deg)`, offset: .55 }, { transform: `translateY(0) rotate(${[-7, 5, -3, 8][i]}deg)`, opacity: 1, offset: .72 }, { transform: 'translateY(0) rotate(0deg)', opacity: 0 }], { duration: 1300, delay: i * 45, easing: 'cubic-bezier(.3,.8,.4,1)', fill: 'both' }));
      },
      'matiz': capa => {
        capa.innerHTML = '<i></i><b></b>';
        $('i', capa).animate([{ transform: 'scaleY(0)', opacity: 1 }, { transform: 'scaleY(1)', offset: .25 }, { transform: 'scaleY(1)', opacity: 1, offset: .6 }, { transform: 'scaleY(1)', opacity: 0 }], { duration: 1100, fill: 'both' });
        $('b', capa).animate([{ transform: 'translateY(100%)' }, { transform: 'translateY(100%)', offset: .15 }, { transform: 'translateY(0)', opacity: 1, offset: .7 }, { transform: 'translateY(0)', opacity: 0 }], { duration: 1450, easing: 'ease-in-out', fill: 'both' });
      },
      'velara': capa => {
        capa.innerHTML = '<svg viewBox="0 0 160 100" preserveAspectRatio="xMidYMid slice"><defs><mask id="faros"><rect width="160" height="100" fill="#fff"/><ellipse cx="48" cy="56" rx="11" ry="5" fill="#000"/><ellipse cx="112" cy="56" rx="11" ry="5" fill="#000"/></mask></defs><rect width="160" height="100" fill="#07101f" mask="url(#faros)"/></svg>';
        $$('ellipse', capa).forEach(e => e.animate([{ rx: '0px', ry: '0px' }, { rx: '11px', ry: '4px', offset: .25 }, { rx: '11px', ry: '4px', offset: .45 }, { rx: '120px', ry: '95px' }], { duration: 1400, easing: 'ease-in', fill: 'both' }));
      }
    };

    /* controles solo si el navegador no deja reproducir solo; una pausa a medias no cuenta */
    const sinPermiso = v => err => { if (err && err.name === 'NotAllowedError') v.controls = true; };
    /* proyección: el video se crea y se descarga solo al elegir la demo */
    const ver = new IntersectionObserver(es => es.forEach(e => {
      const v = e.target; if (!v.src) return;
      if (e.isIntersecting && !v.closest('[hidden]')) v.play().catch(sinPermiso(v));
      else v.pause();
    }), { threshold: .2 });
    const proyectar = clave => {
      const panel = $('#pan-' + clave), i = claves.indexOf(clave);
      $$('.proyector video', sec).forEach(v => v.pause());
      let marco = $('.py-marco', panel);
      if (!marco) {
        const enlace = $('.link-sec', panel).href;
        const p = crear('div', 'proyector', `<p class="py-cab"><span>EDICIÓN ESPECIAL</span><span>${nombres[i]}</span></p>`);
        marco = crear('a', 'py-marco');
        marco.href = enlace; marco.target = '_blank'; marco.rel = 'noopener';
        marco.setAttribute('aria-label', `Abrir ${nombres[i]} en otra pestaña`);
        const v = crear('video');
        v.muted = true; v.loop = true; v.playsInline = true; v.preload = 'none';
        v.setAttribute('muted', ''); v.setAttribute('playsinline', ''); v.setAttribute('aria-hidden', 'true');
        const t = celular ? 'm' : 'd';
        v.poster = `video/${clave}-${t}.webp`; v.src = `video/${clave}-${t}.mp4`;
        marco.append(v, crear('span', 'py-entra e-' + clave));
        p.appendChild(marco); panel.prepend(p);
        panel.classList.add('proyectada');
        ver.observe(v);
      }
      const v = $('video', marco), capa = $('.py-entra', marco);
      capa.getAnimations({ subtree: true }).forEach(a => a.cancel());
      capa.innerHTML = '';
      try { v.currentTime = 0; } catch (e) { /* aún sin datos */ }
      v.play().catch(sinPermiso(v));
      (ENTRADAS[clave] || (() => {}))(capa, marco);
      clearTimeout(capa._t); capa._t = setTimeout(() => { capa.innerHTML = ''; capa.getAnimations().forEach(a => a.cancel()); }, 1500);
    };
    d.addEventListener('brilla:demo', e => {
      const { clave, origen } = e.detail, i = claves.indexOf(clave);
      if (i < 0) return;
      girarA(i);
      rayo.classList.remove('sale'); void rayo.offsetWidth; rayo.classList.add('sale');
      proyectar(clave);
      if (origen === 'espejo') $('.demo-escena', sec).scrollIntoView({ block: 'start', behavior: 'smooth' });
    });
  });

  /* ════════ 4 · CUATRO MOMENTOS: la tira de película corre de lado ════════ */
  escena('cuatro momentos', () => {
    const sec = $('#escenas'), riel = sec && $('.riel', sec), cinta = sec && $('.cinta', sec);
    if (!cinta) return;
    const cuadros = $$('.cuadro', cinta);
    const VINETAS = [
      '<i class="v-foto"></i><i class="v-t"></i><i class="v-t c"></i><i class="v-b"></i>',
      '<i class="v-card"></i><i class="v-card"></i><i class="v-card"></i>',
      '<i class="v-ava"></i><i class="v-t"></i><i class="v-t c"></i><i class="v-ok"></i><i class="v-ok"></i><i class="v-ok"></i>',
      '<i class="v-msg"></i><i class="v-msg der"></i><i class="v-b wa"></i>'
    ];
    cuadros.forEach((c, i) => { const v = crear('span', 'vineta v' + (i + 1), VINETAS[i]); v.setAttribute('aria-hidden', 'true'); c.prepend(v); });
    sec.classList.add('corre');
    let pend = false, visible = false;
    const pintar = () => {
      pend = false;
      const pin = $('.pin', sec), r = $('.pista-h', sec).getBoundingClientRect();
      const p = clamp((64 - r.top) / ((r.height - pin.offsetHeight) || 1));
      const max = Math.max(0, cinta.scrollWidth - riel.clientWidth);
      cinta.style.transform = `translate3d(${(-p * max).toFixed(1)}px,0,0)`;
      const hasta = r.top > innerHeight * .5 ? -1 : Math.round(p * (cuadros.length - 1) + .25);
      cuadros.forEach((c, k) => c.classList.toggle('activo', k <= hasta));
    };
    const pedir = () => { if (visible && !pend) { pend = true; requestAnimationFrame(pintar); } };
    new IntersectionObserver(([e]) => { visible = e.isIntersecting; pedir(); }).observe(sec);
    addEventListener('scroll', pedir, { passive: true }); addEventListener('resize', pedir);
  });

  /* ════════ 5 · SITIO O LANDING: las piezas del celular se reacomodan ════════ */
  escena('piezas', () => {
    const paneles = $$('#tipos .tabpanel');
    if (paneles.length < 2) return;
    let previo = null;
    const leer = p => $$('.wire b', p).map(b => ({ x: b.offsetLeft, y: b.offsetTop, w: b.offsetWidth, h: b.offsetHeight }));
    const acomodar = p => {
      const piezas = $$('.wire b', p), ahora = leer(p);
      if (previo) piezas.forEach((b, i) => {
        const a = previo[i] || previo[previo.length - 1], n = ahora[i];
        b.animate([{ transform: `translate(${a.x - n.x}px,${a.y - n.y}px) scale(${a.w / (n.w || 1)},${a.h / (n.h || 1)})`, transformOrigin: '0 0' }, { transform: 'none', transformOrigin: '0 0' }], { duration: 650, delay: i * 30, easing: 'cubic-bezier(.3,.8,.2,1)', fill: 'backwards' });
      });
      previo = ahora;
    };
    alVer($('#tipos .tabpanels'), () => { previo = leer(paneles.find(p => !p.hidden)); });
    paneles.forEach(p => new MutationObserver(() => { if (!p.hidden) acomodar(p); }).observe(p, { attributes: true, attributeFilter: ['hidden'] }));
  });

  /* ════════ 6 · QUÉ RECIBES: cada punto agrega una pieza a la página ════════ */
  escena('armado', () => {
    const sec = $('#recibes'), puntos = sec && $$('.recuadro li', sec), col = sec && $('.recibes>div:last-child', sec);
    if (!col) return;
    const hoja = crear('div', 'armado', '<div class="ar-pc"><i class="ar p1"></i><i class="ar p2"><b></b></i><i class="ar p3"><b></b><b></b><b></b></i><i class="ar p4"><b></b><b></b><b></b></i><i class="ar p5"><b></b><b></b></i></div><i class="ar p6"><b></b><b></b><b></b></i><i class="ar p7"><b></b><b></b></i>');
    hoja.setAttribute('aria-hidden', 'true'); col.appendChild(hoja);
    const pon = i => { const p = $('.p' + (i + 1), hoja); if (p) p.classList.add('on'); };
    if (matchMedia('(min-width: 860px)').matches) {
      const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { pon(puntos.indexOf(e.target)); io.unobserve(e.target); } }), { rootMargin: '0px 0px -30% 0px' });
      puntos.forEach(li => io.observe(li));
    } else alVer(hoja, () => puntos.forEach((_, i) => setTimeout(() => pon(i), i * 230)), { threshold: .5 });
  });

  /* ════════ 7 · CÓMO TRABAJAMOS: la luz recorre la libreta y aparece un trazo por paso ════════ */
  escena('libreta', () => {
    const marco = $('#pasos .arte'), lis = $$('#pasos .pasos li');
    if (!marco) return;
    const NS = 'http://www.w3.org/2000/svg', svg = d.createElementNS(NS, 'svg');
    svg.setAttribute('viewBox', '0 0 1600 1073'); svg.setAttribute('class', 'trazos'); svg.setAttribute('aria-hidden', 'true');
    svg.innerHTML = '<g transform="matrix(.84 .36 -.6 .94 1335 130)">'
      + '<rect class="luz" x="0" y="-10" width="280" height="90"/>'
      + '<g class="tz"><path pathLength="1" d="M20 10H260M20 30H110"/></g>'
      + '<g class="tz"><path pathLength="1" d="M10 -8H270V462H10Z"/></g>'
      + '<g class="tz"><path pathLength="1" d="M30 52H250V190H30ZM30 190l70-70 45 45 40-55 65 80"/></g>'
      + '<g class="tz"><path pathLength="1" d="M30 225H230M30 250H250M30 275H190"/></g>'
      + '<g class="tz"><path pathLength="1" d="M30 305H130V370H30ZM150 305H250V370H150Z"/></g>'
      + '<g class="tz boton"><rect x="60" y="400" width="160" height="40" rx="20"/></g></g>';
    marco.appendChild(svg);
    const grupos = $$('.tz', svg), luz = $('.luz', svg);
    const poner = () => {
      let n = -1;
      lis.forEach((li, i) => { const on = li.classList.contains('act'); grupos[i].classList.toggle('on', on); if (on) n = i; });
      luz.style.transform = `translateY(${[0, 20, 80, 215, 300, 390][n] ?? 0}px)`;
      luz.style.opacity = n < 0 ? 0 : 1;
    };
    lis.forEach(li => new MutationObserver(poner).observe(li, { attributes: true, attributeFilter: ['class'] }));
    poner();
  });

  /* ════════ 8 · PARA QUIÉN ES: un reflejo marca cada círculo al leerlo ════════ */
  escena('marcas', () => {
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('leido'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -28% 0px' });
    $$('#quien .lista li').forEach(li => io.observe(li));
  });

  /* ════════ 9 · INVERSIÓN: la luz de la ventana entra y se detiene sobre la etiqueta ════════ */
  escena('ventana', () => {
    const sec = $('#inversion'), ovalo = sec && $('.ovalo', sec);
    if (!ovalo) return;
    const luz = crear('div', 'ventana', '<b></b><b></b>'); luz.setAttribute('aria-hidden', 'true'); sec.prepend(luz);
    alVer(ovalo, () => sec.classList.add('entro'), { threshold: .6 });
  });

  /* ════════ 10 · BRILLAR ES REFLEJAR: la bola gira y sus reflejos cruzan el texto ════════ */
  escena('nosotros', () => {
    const sec = $('#nosotros'), arte = sec && $('.nos-arte', sec);
    if (!arte) return;
    const giro = crear('span', 'gira', Array.from({ length: 12 }, (_, i) => `<b style="top:${8 + (i * 29) % 84}%;animation-delay:${(-i * .53).toFixed(2)}s"></b>`).join(''));
    const cruce = crear('div', 'cruce', Array.from({ length: celular ? 9 : 18 }, () => `<b style="top:${rnd(12, 88).toFixed(0)}%;animation-delay:${(-rnd(0, 14)).toFixed(1)}s;animation-duration:${rnd(11, 17).toFixed(1)}s;rotate:${rnd(-35, 35).toFixed(0)}deg"></b>`).join(''));
    giro.setAttribute('aria-hidden', 'true'); cruce.setAttribute('aria-hidden', 'true');
    arte.appendChild(giro); sec.prepend(cruce);
    new IntersectionObserver(([e]) => sec.classList.toggle('en-vista', e.isIntersecting)).observe(sec);
  });

  /* ════════ 12 · CIERRE: regresa la bola y sus reflejos forman el eslogan ════════ */
  escena('cierre', () => {
    const sec = $('#cierre'), esl = sec && $('.eslogan', sec), bola = sec && $('.bola-gr', sec), btn = sec && $('.btn', sec);
    if (!esl) return;
    const foto = d.createElementNS('http://www.w3.org/2000/svg', 'image'), dibujo = $('.sw', bola);
    foto.setAttribute('class', 'bola-vuelve'); foto.setAttribute('x', 8); foto.setAttribute('y', 8); foto.setAttribute('width', 184); foto.setAttribute('height', 184);
    if (dibujo) dibujo.appendChild(foto);
    alVer(sec, () => foto.setAttribute('href', 'img/bola.webp'), { rootMargin: '600px 0px' });
    const mostrar = () => sec.classList.remove('esperando');
    /* el observador dice dónde está la sección sin forzar la maquetación; si ya está a la vista, se deja tal cual */
    const donde = new IntersectionObserver(([e]) => {
      donde.disconnect();
      if (e.boundingClientRect.top < innerHeight) return;
      sec.classList.add('esperando');
      alVer(esl, () => {
      sec.classList.add('regresa');
      try {
        const c = crear('canvas', 'cierre-reflejos'); c.setAttribute('aria-hidden', 'true'); sec.appendChild(c);
        const W = sec.clientWidth, H = sec.clientHeight, x = lienzo(c, W, H), o = sec.getBoundingClientRect();
        const rb = bola.getBoundingClientRect(), bx = rb.left - o.left + rb.width / 2, by = rb.top - o.top + rb.width;
        const re = esl.getBoundingClientRect(), dx = re.left - o.left, dy = re.top - o.top;
        const N = celular ? 420 : 900;
        const puntos = puntosDeTexto(esl, [...$$('.sp', esl), $('.firma', esl)], N).map(([a, b]) => ({
          x: a + dx, y: b + dy, ox: bx + rnd(-.45, .45) * rb.width, oy: by + rnd(-.45, .45) * rb.width,
          mx: rnd(0, W), my: rnd(0, H), g: rnd(-1.4, 1.4), r: Math.random(), color: Math.random() < .2 ? PLATA : CLARO
        }));
        const rbtn = btn.getBoundingClientRect(), tx = rbtn.right - o.left + 16, ty = rbtn.top - o.top + rbtn.height / 2;
        let t0 = 0;
        const paso = ahora => {
          if (!t0) t0 = ahora;
          const t = (ahora - t0) / 1000;
          x.clearRect(0, 0, W, H);
          const llena = suave(clamp(t / .9)), forma = clamp((t - .85) / 1.05), sale = 1 - clamp((t - 2) / .45);
          if (sale > 0) for (const p of puntos) {
            const e = suave(clamp(forma * 1.3 - p.r * .3));
            const ax = p.ox + (p.mx - p.ox) * llena, ay = p.oy + (p.my - p.oy) * llena;
            reflejo(x, ax + (p.x - ax) * e, ay + (p.y - ay) * e, 4.4, 3, p.g * (1 - e), p.color, sale * clamp(t / .25));
          }
          if (t > 1.9) mostrar();
          const viaje = clamp((t - 2.5) / .9);
          if (viaje > 0) { /* el último reflejo viaja hasta «COTIZA AQUÍ» */
            const e = suave(viaje), cx = (bx + tx) / 2 + 40, cy = Math.min(by, ty) - 60;
            const px = (1 - e) * (1 - e) * bx + 2 * (1 - e) * e * cx + e * e * tx, py = (1 - e) * (1 - e) * by + 2 * (1 - e) * e * cy + e * e * ty;
            reflejo(x, px, py, 14, 9, e * 3.4, CLARO, 1);
          }
          if (t < 3.5) requestAnimationFrame(paso);
        };
        requestAnimationFrame(paso);
        setTimeout(mostrar, 3200);
      } catch (err) { mostrar(); }
      }, { threshold: .6 });
    });
    donde.observe(sec);
  });
})();
