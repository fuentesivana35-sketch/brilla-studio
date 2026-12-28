(() => {
  const C = window.BRILLA || {};
  const d = document;
  const $ = (s, r = d) => r.querySelector(s);
  const $$ = (s, r = d) => [...r.querySelectorAll(s)];
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const ALTO_TOP = 64; // misma altura que --alto-top en styles.css
  d.documentElement.classList.add('js');
  const reduzir = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const celular = matchMedia('(max-width: 760px)').matches;
  const fino = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const mqEsc = matchMedia('(min-width: 900px)');

  /* ── WhatsApp: el HTML ya trae los enlaces completos; esto los sincroniza con config.js ── */
  if (C.whatsapp) $$('[data-wa]').forEach(a => {
    const msg = (C.mensajes || {})[a.dataset.wa];
    if (msg) a.href = 'https://wa.me/' + C.whatsapp + '?text=' + encodeURIComponent(msg);
  });

  /* ── Enlaces internos: antes de saltar se calculan todas las secciones, para caer en el lugar exacto ── */
  d.addEventListener('click', e => { if (e.target.closest('a[href^="#"]')) d.documentElement.classList.add('abiertas'); }, true);
  if (location.hash) d.documentElement.classList.add('abiertas');

  /* ── Fecha de cierre del precio de lanzamiento + cuenta regresiva real ── */
  (() => {
    const aviso = $('[data-aviso-fecha]'), chip = $('[data-dias]');
    const f = C.fechaCierre;
    if (!aviso) return;
    if (!f || !f.iso) { aviso.hidden = true; return; }
    $('[data-fecha-cierre]').textContent = f.texto;
    const [y, m, dd] = f.iso.split('-').map(Number);
    const fin = new Date(y, m - 1, dd, 23, 59, 59);
    const dias = Math.ceil((fin - new Date()) / 86400000);
    if (dias <= 0) {
      aviso.textContent = 'El precio de lanzamiento ya cerró. Escríbenos por WhatsApp y te decimos el precio vigente.';
      return;
    }
    chip.textContent = dias === 1 ? 'Último día del precio de lanzamiento' : `Quedan ${dias} días`;
    chip.hidden = false;
  })();

  /* ── Palabras y letras que suben al aparecer ── */
  $$('.titular.rv').forEach(h => {
    const words = h.textContent.trim().split(/\s+/);
    h.setAttribute('aria-label', words.join(' '));
    h.innerHTML = words.map((w, i) => `<span class="w" aria-hidden="true"><span style="--i:${i}">${w}</span></span>`).join(' ');
    h.classList.add('split');
  });
  const esl = $('.eslogan');
  if (esl) {
    esl.setAttribute('aria-label', 'Tu marca merece brillar.');
    let n = 0;
    $$('.sp', esl).forEach(sp => {
      sp.setAttribute('aria-hidden', 'true');
      sp.innerHTML = [...sp.textContent].map(ch => ch === ' ' ? ' ' : `<span class="ch" style="--i:${n++}">${ch}</span>`).join('');
    });
    $('.firma', esl).setAttribute('aria-hidden', 'true');
  }
  $$('.esc').forEach(ul => $$('li', ul).forEach((li, i) => li.style.setProperty('--i', i)));

  const io = new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) { e.target.classList.add('vis'); io.unobserve(e.target); }
  }), { rootMargin: '0px 0px -8% 0px', threshold: 0.01 });
  $$('.rv, .esc, .eslogan, .split').forEach(el => io.observe(el));

  /* ── Desplazamiento que reproduce el video ──
     El póster ya está pintado al cargar. Los 160 cuadros solo empiezan a bajar con la primera
     interacción (o en reposo a los 12 s): así no compiten con la carga inicial de la página. */
  const cine = $('.cine');
  const canvas = cine && $('.cine-canvas', cine);
  const momentos = $$('.momento', cine || d);
  const tcEl = $('[data-tc]');
  let cineAtual = 0, cineAlvo = 0, arrancado = false;
  let desenhar = () => {}, prioridad = () => {}, ajustarCanvas = () => {};
  const total = C.frames ? C.frames.total : 1;
  if (cine && canvas && C.frames && total) {
    const ctx = canvas.getContext('2d');
    const padrao = celular ? C.frames.mobile : C.frames.desktop;
    const src = i => padrao.replace('{n}', String(i + 1).padStart(4, '0'));
    const quadros = new Array(total);
    let desenhado = -1;

    const carregar = i => {
      if (quadros[i]) return quadros[i];
      const img = new Image();
      img.decoding = 'async';
      img.src = src(i);
      img.onload = () => { if (Math.round(cineAtual) === i || desenhado === -1) desenhar(i, true); };
      return (quadros[i] = img);
    };
    const pronto = i => quadros[i] && quadros[i].complete && quadros[i].naturalWidth;
    const maisProximo = i => {
      for (let x = 0; x < total; x++) { if (pronto(i - x)) return i - x; if (pronto(i + x)) return i + x; }
      return -1;
    };
    desenhar = (i, forcar) => {
      const j = maisProximo(i);
      if (j < 0 || (j === desenhado && !forcar)) return;
      const img = quadros[j], cw = canvas.width, ch = canvas.height;
      const esc = Math.max(cw / img.naturalWidth, ch / img.naturalHeight);
      const w = img.naturalWidth * esc, h = img.naturalHeight * esc;
      const z = cine.zoom; // acercamiento a la libreta (lo calcula escenas.js, en fracciones del lienzo)
      if (z) { const x0 = (cw - w) / 2, y0 = (ch - h) / 2; ctx.drawImage(img, x0 + z.x * cw, y0 + z.y * ch, w * z.s, h * z.s); }
      else ctx.drawImage(img, (cw - w) / 2, (ch - h) / 2, w, h);
      desenhado = j;
    };
    // los cuadros cercanos al punto actual tienen prioridad
    prioridad = i => { for (let n = 0; n < 4 && i + n < total; n++) carregar(i + n); };

    const arrancar = () => {
      if (arrancado || reduzir) return;
      arrancado = true;
      if (listo) ajustar();
      const fila = [];
      for (const passo of [8, 4, 2, 1]) for (let i = 0; i < total; i += passo) if (!fila.includes(i)) fila.push(i);
      let k = 0;
      const lote = () => { for (let n = 0; n < 6 && k < fila.length; n++) carregar(fila[k++]); if (k < fila.length) setTimeout(lote, 60); };
      lote();
    };
    ['pointerdown', 'pointermove', 'touchstart', 'wheel', 'keydown', 'scroll'].forEach(ev => addEventListener(ev, arrancar, { once: true, passive: true }));
    setTimeout(() => (window.requestIdleCallback ? requestIdleCallback(arrancar, { timeout: 4000 }) : arrancar()), 12000);

    const ajustar = () => {
      const dpr = Math.min(devicePixelRatio || 1, 2);
      canvas.width = Math.round(canvas.clientWidth * dpr);
      canvas.height = Math.round(canvas.clientHeight * dpr);
      desenhado = -1;
      desenhar(Math.round(cineAtual), true);
    };
    addEventListener('resize', ajustar);
    cine.addEventListener('brilla:zoom', () => desenhar(Math.round(cineAtual), true));
    ajustarCanvas = ajustar;
  }

  /* ── Elementos que se mueven con el scroll ── */
  const top = $('.top'), wa = $('.wa-flot');
  const temas = $$('[data-tema]');
  const escenas = $('.s-escenas');
  const cuadros = $$('.cuadro');
  const pasos = $('.pasos');
  const lis = pasos ? $$('li', pasos) : [];
  const artes = reduzir ? [] : $$('.s-pasos .arte, .nos-arte .arte');

  const ioCuadros = new IntersectionObserver(es => es.forEach(e => { if (!d.documentElement.classList.contains('anim')) e.target.classList.toggle('activo', e.isIntersecting); }), { rootMargin: '-30% 0px -30% 0px' });
  if (!mqEsc.matches || reduzir) cuadros.forEach(c => ioCuadros.observe(c));

  const vivas = new Set();
  if (!reduzir) {
    const ioP = new IntersectionObserver(es => es.forEach(e => e.isIntersecting ? vivas.add(e.target) : vivas.delete(e.target)));
    $$('main .recorrido').forEach(img => ioP.observe(img.parentElement));
  }

  /* Las posiciones se miden una vez (y al cambiar el tamaño de la página) y se guardan:
     durante el scroll no se lee el layout, solo se escribe. */
  let M = null, pend = false, listo = false, lastY = scrollY, vel = 0, lastSp = -1, temaActual = '';
  const abs = (el, sy) => { const r = el.getBoundingClientRect(); return { t: r.top + sy, h: r.height }; };
  /* Leer la geometría de algo que está dentro de una sección con render diferido obliga al navegador a
     maquetar toda esa sección. Por eso lo de adentro solo se mide cuando la sección ya se está mostrando
     (lo avisa contentvisibilityautostatechange); mientras tanto se conserva la última medida. */
  const abiertas = new WeakSet(), memo = new Map();
  const dentro = (el, f) => {
    const sec = el.closest('main>section');
    if (!sec || abiertas.has(sec)) memo.set(el, f());
    return memo.get(el);
  };
  const medir = () => {
    const sy = scrollY;
    M = {
      doc: d.documentElement.scrollHeight,
      cine: cine ? abs(cine, sy) : null,
      temas: temas.map(el => ({ ...abs(el, sy), tema: el.dataset.tema })),
      escenas: escenas ? abs(escenas, sy) : null,
      pasos: pasos ? abs(pasos, sy) : null,
      lis: lis.map(li => { const m = dentro(li, () => abs(li, sy).t); return m === undefined ? Infinity : m; }),
      pantallas: $$('main .recorrido').map(img => {
        const box = img.parentElement;
        const m = dentro(img, () => ({ ...abs(box, sy), max: Math.max(0, img.offsetHeight - box.offsetHeight) }));
        return m ? { box, img, ...m } : null;
      }).filter(Boolean),
      artes: artes.map(a => { const m = dentro(a, () => abs(a.parentElement, sy)); return m ? { a, ...m } : null; }).filter(Boolean),
    };
  };
  const pedir = () => { if (listo && !pend) { pend = true; requestAnimationFrame(cuadro); } };
  const invalidar = () => { M = null; pedir(); };

  function cuadro() {
    pend = false;
    if (!M) medir();
    const sy = scrollY, vh = innerHeight;
    vel = sy - lastY; lastY = sy;

    // portada: el scroll reproduce el video
    if (M.cine) {
      const p = clamp((sy - M.cine.t) / ((M.cine.h - vh) || 1) / (+cine.dataset.fin || 1));
      cineAlvo = p * (total - 1);
      cineAtual += reduzir ? cineAlvo - cineAtual : (cineAlvo - cineAtual) * 0.18;
      if (Math.abs(cineAlvo - cineAtual) < 0.05) cineAtual = cineAlvo;
      if (arrancado) prioridad(Math.round(cineAlvo));
      desenhar(Math.round(cineAtual));
      const pp = cineAtual / ((total - 1) || 1);
      if (!reduzir) momentos.forEach(m => {
        const de = parseFloat(m.dataset.de || 0), ate = parseFloat(m.dataset.ate || 1);
        m.classList.toggle('ativo', pp >= de && (pp < ate || (ate >= 1 && pp >= 1)));
      });
      cine.classList.toggle('andou', pp > 0.02);
      if (tcEl) tcEl.textContent = '00:0' + Math.min(8, Math.floor(pp * 8));
      if (Math.abs(cineAlvo - cineAtual) > 0.05) pedir();
      if (wa) { const ver = M.cine.t + M.cine.h - sy - vh < 120; wa.classList.toggle('vis', ver); top.classList.toggle('con-wa', ver); }
    }

    // barra de avance y color del encabezado
    const sp = clamp(sy / ((M.doc - vh) || 1));
    if (Math.abs(sp - lastSp) > 0.001) { lastSp = sp; top.style.setProperty('--sp', sp.toFixed(4)); }
    const y = sy + ALTO_TOP / 2;
    for (const s of M.temas) {
      if (s.t <= y && y < s.t + s.h) {
        if (s.tema !== temaActual) { temaActual = s.tema; top.dataset.t = temaActual; d.body.dataset.tema = temaActual; }
        break;
      }
    }

    // cinta de película: los cuadros se iluminan al avanzar (escritorio)
    if (M.escenas && mqEsc.matches && !reduzir && !d.documentElement.classList.contains('anim')) {
      const p = clamp((vh * 0.8 - (M.escenas.t - sy)) / (M.escenas.h * 0.75));
      const i = Math.min(cuadros.length - 1, Math.floor(p * cuadros.length));
      cuadros.forEach((c, k) => c.classList.toggle('activo', k <= i));
    }

    // línea de tiempo de "Cómo trabajamos"
    if (M.pasos) {
      const linea = vh * 0.68, t = M.pasos.t - sy;
      pasos.style.setProperty('--fill', clamp((linea - t - 44) / ((M.pasos.h - 88) || 1)).toFixed(3));
      lis.forEach((li, k) => li.classList.toggle('act', reduzir || M.lis[k] - sy + 30 < linea));
    }

    // pantallas de celular que se recorren + parallax suave
    if (!reduzir) {
      for (const s of M.pantallas) {
        if (!vivas.has(s.box)) continue;
        const p = clamp((vh - (s.t - sy)) / (vh + s.h));
        s.img.style.transform = `translate3d(0,${(-p * s.max).toFixed(1)}px,0)`;
      }
      for (const s of M.artes) {
        const t = s.t - sy;
        if (t + s.h < -100 || t > vh + 100) continue;
        s.a.style.setProperty('--py', ((t + s.h / 2 - vh / 2) / vh * -48).toFixed(1) + 'px');
      }
    }
  }
  addEventListener('scroll', pedir, { passive: true });
  addEventListener('resize', invalidar);
  $$('main>section').forEach(s => s.addEventListener('contentvisibilityautostatechange', e => { if (e.skipped) abiertas.delete(s); else abiertas.add(s); invalidar(); }));
  /* No se mide nada hasta que las fuentes estén listas: medir antes obliga al navegador a calcular
     toda la página con la tipografía de reserva y otra vez con la definitiva. */
  const arrancarMedidas = () => {
    if (listo) return;
    listo = true;
    if ('ResizeObserver' in window) {
      let primera = true;
      new ResizeObserver(() => { if (primera) { primera = false; return; } invalidar(); }).observe(d.body);
    }
    ajustarCanvas();
    pedir();
  };
  if (d.fonts && d.fonts.ready) { d.fonts.ready.then(() => requestAnimationFrame(arrancarMedidas)); setTimeout(arrancarMedidas, 2500); }
  else arrancarMedidas();

  /* ── Franja de palabras: corre sola y se acelera con el scroll ── */
  const franja = $('.franja-in');
  if (franja && !reduzir) {
    let x = 0, visible = false, suave = 0, mitad = 0;
    new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) { mitad = franja.scrollWidth / 2; loop(); } }).observe(franja.parentElement);
    const loop = () => {
      if (!visible) return;
      suave += (vel - suave) * 0.1;
      x -= 0.7 + Math.abs(suave) * 0.5 * (suave < 0 ? -1 : 1);
      x = ((x % mitad) + mitad) % mitad - mitad;
      franja.style.transform = `translate3d(${x.toFixed(1)}px,0,0)`;
      requestAnimationFrame(loop);
    };
  }

  /* ── Comparador "por trámite" vs "en escenas" ── */
  const comp = $('[data-comp]');
  if (comp) {
    const rango = $('input', comp);
    const poner = v => comp.style.setProperty('--p', v);
    let tocado = false;
    rango.addEventListener('input', () => { tocado = true; poner(rango.value); });
    if (!reduzir) {
      const ioC = new IntersectionObserver(([e]) => {
        if (!e.isIntersecting) return;
        ioC.disconnect();
        const t0 = performance.now();
        const paso = t => {
          if (tocado) return;
          const k = clamp((t - t0) / 1600), v = 50 + Math.sin(k * Math.PI * 2) * 30 * (1 - k);
          poner(v.toFixed(1)); rango.value = v;
          if (k < 1) requestAnimationFrame(paso);
        };
        setTimeout(() => requestAnimationFrame(paso), 400);
      }, { threshold: 0.6 });
      ioC.observe(comp);
    }
  }

  /* ── Pestañas (cada grupo es independiente): demostraciones y sitio web / landing ── */
  $$('[role=tablist]').forEach(lista => {
    const tabs = $$('[role=tab]', lista);
    const elegir = (tab, origen) => {
      tabs.forEach(t => {
        const on = t === tab;
        t.setAttribute('aria-selected', on);
        t.tabIndex = on ? 0 : -1;
        $('#' + t.getAttribute('aria-controls')).hidden = !on;
      });
      if (origen) d.dispatchEvent(new CustomEvent('brilla:demo', { detail: { clave: tab.dataset.demo, origen } }));
    };
    /* sin JavaScript se ven todos los paneles; con él, solo el elegido */
    elegir(tabs.find(t => t.getAttribute('aria-selected') === 'true') || tabs[0]);
    lista.elegir = elegir;
    tabs.forEach((t, i) => {
      t.addEventListener('click', () => { elegir(t, 'lista'); invalidar(); });
      t.addEventListener('keydown', e => {
        if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
        const n = tabs[(i + (e.key === 'ArrowRight' ? 1 : -1) + tabs.length) % tabs.length];
        elegir(n, 'lista'); n.focus(); invalidar();
      });
    });
  });

  /* flechas del selector y nichos: eligen la demostración sin mover el foco de lugar */
  const listaDemos = $('.tabs-demo');
  if (listaDemos) {
    const tabs = $$('[role=tab]', listaDemos);
    const actual = () => tabs.findIndex(t => t.getAttribute('aria-selected') === 'true');
    $$('.selector .flecha').forEach(f => f.addEventListener('click', () => {
      listaDemos.elegir(tabs[(actual() + +f.dataset.paso + tabs.length) % tabs.length], 'flecha'); invalidar();
    }));
    $$('.chips [data-ir]').forEach(b => b.addEventListener('click', () => {
      const t = tabs.find(x => x.dataset.demo === b.dataset.ir);
      if (!t) return;
      listaDemos.elegir(t, 'nicho'); invalidar();
      $('.demo-escena').scrollIntoView({ block: 'start', behavior: reduzir ? 'auto' : 'smooth' });
    }));
    $('.demo-escena').addEventListener('load', invalidar, true);
  }

  /* ── Bola disco en contorno: gira con el scroll y se mece como péndulo ── */
  const bolas = [];
  $$('[data-bola]').forEach(host => {
    const L = +host.dataset.largo || 80, R = 92, c = 100;
    let lat = '';
    for (const a of [0, 22.5, 45, 67.5]) {
      const y = R * Math.sin(a * Math.PI / 180), w = R * Math.cos(a * Math.PI / 180);
      lat += `<line x1="${c - w}" x2="${c + w}" y1="${c - y}" y2="${c - y}"/>`;
      if (a) lat += `<line x1="${c - w}" x2="${c + w}" y1="${c + y}" y2="${c + y}"/>`;
    }
    host.innerHTML = `<svg viewBox="0 ${-L} 200 ${200 + L}" aria-hidden="true" focusable="false"><g class="sw"><line x1="100" x2="100" y1="${-L}" y2="${c - R}"/><circle cx="${c}" cy="${c}" r="${R}"/>${lat}${[0, 1, 2, 3, 4, 5].map(() => `<ellipse cx="${c}" cy="${c}" rx="10" ry="${R}"/>`).join('')}</g></svg>`;
    bolas.push({ host, sw: $('.sw', host), el: $$('ellipse', host), L, pendulo: 'pendulo' in host.dataset, visible: false });
  });
  let px = 0;
  if (bolas.length && !reduzir) {
    addEventListener('pointermove', e => { px = e.clientX / innerWidth - 0.5; }, { passive: true });
    const ioB = new IntersectionObserver(es => es.forEach(e => { const b = bolas.find(x => x.host === e.target); b.visible = e.isIntersecting; if (e.isIntersecting) animar(); }));
    bolas.forEach(b => ioB.observe(b.host));
    let corriendo = false;
    function animar() {
      if (corriendo) return;
      corriendo = true;
      const paso = t => {
        const activas = bolas.filter(b => b.visible);
        if (!activas.length) { corriendo = false; return; }
        for (const b of activas) {
          const th = scrollY * 0.004 + t * 0.00028;
          b.el.forEach((e, k) => e.setAttribute('rx', (92 * Math.abs(Math.sin(th + k * Math.PI / 6))).toFixed(2)));
          const ang = b.pendulo ? Math.sin(t * 0.0009) * 2.4 + px * 5 : Math.sin(t * 0.0007) * 1.6;
          b.sw.setAttribute('transform', `rotate(${ang.toFixed(2)} 100 ${-b.L})`);
        }
        requestAnimationFrame(paso);
      };
      requestAnimationFrame(paso);
    }
  } else bolas.forEach(b => b.el.forEach((e, k) => e.setAttribute('rx', (92 * Math.abs(Math.sin(0.5 + k * Math.PI / 6))).toFixed(2))));

  /* ── Destellos de luz del cierre (rectángulos del manual) ── */
  const dc = $('.destellos-c');
  if (dc) {
    const rnd = (a, b) => a + Math.random() * (b - a);
    dc.innerHTML = Array.from({ length: celular ? 22 : 44 }, () =>
      `<i style="left:${rnd(celular ? 4 : 46, 98).toFixed(1)}%;top:${rnd(celular ? 4 : 22, 96).toFixed(1)}%;--w:${rnd(3, 11).toFixed(1)}px;--h:${rnd(2, 4.5).toFixed(1)}px;--r:${rnd(-70, 70).toFixed(0)}deg;--d:${rnd(3.5, 7).toFixed(1)}s;--dl:${(-rnd(0, 7)).toFixed(1)}s;--dx:${rnd(-26, 26).toFixed(0)}px"></i>`).join('');
  }

  /* ── Inclinación 3D de las pantallas de demo y botones magnéticos (solo puntero fino) ── */
  if (fino && !reduzir) {
    $$('[data-tilt]').forEach(el => {
      el.addEventListener('pointermove', e => {
        const r = el.getBoundingClientRect();
        el.style.setProperty('--ry', (((e.clientX - r.left) / r.width - 0.5) * 9).toFixed(2) + 'deg');
        el.style.setProperty('--rx', (((e.clientY - r.top) / r.height - 0.5) * -7).toFixed(2) + 'deg');
      });
      el.addEventListener('pointerleave', () => { el.style.setProperty('--rx', '0deg'); el.style.setProperty('--ry', '0deg'); });
    });
    $$('.btn').forEach(b => {
      b.addEventListener('pointermove', e => {
        const r = b.getBoundingClientRect();
        b.style.setProperty('--mx', clamp((e.clientX - r.left - r.width / 2) * 0.22, -10, 10).toFixed(1) + 'px');
        b.style.setProperty('--my', clamp((e.clientY - r.top - r.height / 2) * 0.3, -8, 8).toFixed(1) + 'px');
      });
      b.addEventListener('pointerleave', () => { b.style.setProperty('--mx', '0px'); b.style.setProperty('--my', '0px'); });
    });

    /* ── Chispas que siguen al puntero ── */
    const caja = $('.chispas');
    let ult = 0, lx = 0, ly = 0;
    addEventListener('pointermove', e => {
      if (e.pointerType !== 'mouse' || (e.target.closest && e.target.closest('.cine'))) return; // la portada tiene sus propios reflejos
      const t = performance.now();
      if (t - ult < 70 || Math.hypot(e.clientX - lx, e.clientY - ly) < 22) return;
      ult = t; lx = e.clientX; ly = e.clientY;
      const i = d.createElement('i');
      const sobreClaro = d.body.dataset.tema === 'claro';
      i.style.cssText = `left:${e.clientX}px;top:${e.clientY}px;--w:${(4 + Math.random() * 6).toFixed(1)}px;--h:${(2 + Math.random() * 1.5).toFixed(1)}px;--r:${(Math.random() * 140 - 70).toFixed(0)}deg;--dx:${(Math.random() * 30 - 15).toFixed(0)}px;--dy:${(8 + Math.random() * 22).toFixed(0)}px;--c:${sobreClaro ? 'var(--vino)' : 'var(--claro)'}`;
      i.addEventListener('animationend', () => i.remove());
      caja.appendChild(i);
      if (caja.childElementCount > 24) caja.firstChild.remove();
    }, { passive: true });
  }
  window.BRILLA_LISTA = true; // escenas.js solo arranca si la base funcionó
})();
