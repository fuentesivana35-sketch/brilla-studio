(() => {
  const C = window.BRILLA || {};
  const d = document;
  const $ = (s, r = d) => r.querySelector(s);
  const $$ = (s, r = d) => [...r.querySelectorAll(s)];
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  d.documentElement.classList.add('js');
  const reduzir = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const celular = matchMedia('(max-width: 760px)').matches;
  const fino = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const escritorio = () => matchMedia('(min-width: 900px)').matches;

  /* ── WhatsApp: el HTML ya trae los enlaces completos; esto los sincroniza con config.js ── */
  if (C.whatsapp) $$('[data-wa]').forEach(a => {
    const msg = (C.mensajes || {})[a.dataset.wa];
    if (msg) a.href = 'https://wa.me/' + C.whatsapp + '?text=' + encodeURIComponent(msg);
  });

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

  /* ── Desplazamiento que reproduce el video ── */
  const cine = $('.cine');
  const canvas = cine && $('.cine-canvas', cine);
  const momentos = $$('.momento', cine || d);
  const tcEl = $('[data-tc]');
  let cineP = 0, cineAtual = 0, cineAlvo = 0;
  let desenhar = () => {}, quadroAtual = () => 0;
  if (cine && canvas && C.frames && C.frames.total) {
    const ctx = canvas.getContext('2d');
    const total = C.frames.total;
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
    carregar(0);
    if (!reduzir) {
      const fila = [];
      for (const passo of [8, 4, 2, 1]) for (let i = 0; i < total; i += passo) if (!fila.includes(i)) fila.push(i);
      let k = 0;
      const lote = () => { for (let n = 0; n < 6 && k < fila.length; n++) carregar(fila[k++]); if (k < fila.length) setTimeout(lote, 40); };
      lote();
    }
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
      ctx.drawImage(img, (cw - w) / 2, (ch - h) / 2, w, h);
      desenhado = j;
    };
    const ajustar = () => {
      const dpr = Math.min(devicePixelRatio || 1, 2);
      canvas.width = Math.round(canvas.clientWidth * dpr);
      canvas.height = Math.round(canvas.clientHeight * dpr);
      desenhado = -1;
      desenhar(Math.round(cineAtual), true);
    };
    addEventListener('resize', ajustar);
    ajustar();
    quadroAtual = () => Math.round(cineAtual);
  }

  const progressoCine = () => {
    const r = cine.getBoundingClientRect();
    return clamp(-r.top / ((cine.offsetHeight - innerHeight) || 1));
  };

  /* ── Encabezado que cambia de color según la sección, barra de avance, WhatsApp flotante ── */
  const top = $('.top'), wa = $('.wa-flot');
  const temas = $$('[data-tema]');
  let temaActual = '';
  const aplicarTema = () => {
    const y = (parseFloat(getComputedStyle(d.documentElement).getPropertyValue('--alto-top')) || 64) / 2;
    for (const s of temas) {
      const r = s.getBoundingClientRect();
      if (r.top <= y && r.bottom > y) {
        if (s.dataset.tema !== temaActual) { temaActual = s.dataset.tema; top.dataset.t = temaActual; d.body.dataset.tema = temaActual; }
        return;
      }
    }
  };

  /* ── Cinta de película: los cuadros se iluminan al avanzar ── */
  const escenas = $('.s-escenas');
  const cuadros = $$('.cuadro');
  const ioCuadros = new IntersectionObserver(es => es.forEach(e => e.target.classList.toggle('activo', e.isIntersecting)), { rootMargin: '-30% 0px -30% 0px' });
  if (!escritorio() || reduzir) cuadros.forEach(c => ioCuadros.observe(c));
  const moverCinta = () => {
    if (!escenas || !escritorio() || reduzir) return;
    const r = escenas.getBoundingClientRect();
    const p = clamp((innerHeight * 0.8 - r.top) / (r.height * 0.75));
    const i = Math.min(cuadros.length - 1, Math.floor(p * cuadros.length));
    cuadros.forEach((c, k) => c.classList.toggle('activo', k <= i));
  };

  /* ── Línea de tiempo de "Cómo trabajamos" ── */
  const pasos = $('.pasos');
  const lis = pasos ? $$('li', pasos) : [];
  const moverPasos = () => {
    if (!pasos) return;
    const r = pasos.getBoundingClientRect();
    const linea = innerHeight * 0.68;
    pasos.style.setProperty('--fill', clamp((linea - r.top - 44) / ((r.height - 88) || 1)).toFixed(3));
    lis.forEach(li => li.classList.toggle('act', li.getBoundingClientRect().top + 30 < linea || reduzir));
  };

  /* ── Pantallas de celular que se recorren con el scroll + parallax suave ── */
  const vivas = new Set();
  if (!reduzir) {
    const ioP = new IntersectionObserver(es => es.forEach(e => e.isIntersecting ? vivas.add(e.target) : vivas.delete(e.target)));
    $$('main .recorrido').forEach(img => ioP.observe(img.parentElement));
  }
  const moverPantallas = () => vivas.forEach(box => {
    const img = $('.recorrido', box), r = box.getBoundingClientRect();
    const p = clamp((innerHeight - r.top) / (innerHeight + r.height));
    img.style.transform = `translate3d(0,${-p * (img.offsetHeight - box.offsetHeight)}px,0)`;
  });
  const artes = reduzir ? [] : $$('.s-pasos .arte, .nos-arte .arte');
  const moverArtes = () => artes.forEach(a => {
    const r = a.parentElement.getBoundingClientRect();
    if (r.bottom < -100 || r.top > innerHeight + 100) return;
    a.style.setProperty('--py', ((r.top + r.height / 2 - innerHeight / 2) / innerHeight * -48).toFixed(1) + 'px');
  });

  /* ── Bucle de scroll: un solo requestAnimationFrame ── */
  let pend = false, lastY = scrollY, vel = 0;
  const pedir = () => { if (!pend) { pend = true; requestAnimationFrame(cuadro); } };
  function cuadro() {
    pend = false;
    vel = scrollY - lastY; lastY = scrollY;
    // cine
    if (cine) {
      cineP = progressoCine();
      cineAlvo = cineP * ((C.frames ? C.frames.total : 1) - 1);
      cineAtual += reduzir ? cineAlvo - cineAtual : (cineAlvo - cineAtual) * 0.18;
      if (Math.abs(cineAlvo - cineAtual) < 0.05) cineAtual = cineAlvo;
      desenhar(Math.round(cineAtual));
      const pp = cineAtual / ((C.frames ? C.frames.total : 1) - 1 || 1);
      if (!reduzir) momentos.forEach(m => {
        const de = parseFloat(m.dataset.de || 0), ate = parseFloat(m.dataset.ate || 1);
        m.classList.toggle('ativo', pp >= de && (pp < ate || (ate >= 1 && pp >= 1)));
      });
      cine.classList.toggle('andou', pp > 0.02);
      if (tcEl) tcEl.textContent = '00:0' + Math.min(8, Math.floor(pp * 8));
      if (Math.abs(cineAlvo - cineAtual) > 0.05) pedir();
    }
    top.style.setProperty('--sp', clamp(scrollY / ((d.documentElement.scrollHeight - innerHeight) || 1)).toFixed(4));
    aplicarTema();
    if (wa && cine) wa.classList.toggle('vis', cine.getBoundingClientRect().bottom - innerHeight < 120);
    moverCinta(); moverPasos(); moverPantallas(); moverArtes();
  }
  addEventListener('scroll', pedir, { passive: true });
  addEventListener('resize', pedir);
  pedir();

  /* ── Franja de palabras: corre sola y se acelera con el scroll ── */
  const franja = $('.franja-in');
  if (franja && !reduzir) {
    let x = 0, visible = false, suave = 0;
    new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) loop(); }).observe(franja.parentElement);
    const loop = () => {
      if (!visible) return;
      suave += (vel - suave) * 0.1;
      x -= 0.7 + Math.abs(suave) * 0.5 * (suave < 0 ? -1 : 1);
      const mitad = franja.scrollWidth / 2;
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
    rango.addEventListener('input', () => { tocado = true; poner(rango.value); });
    let tocado = false;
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
    const elegir = tab => tabs.forEach(t => {
      const on = t === tab;
      t.setAttribute('aria-selected', on);
      t.tabIndex = on ? 0 : -1;
      $('#' + t.getAttribute('aria-controls')).hidden = !on;
    });
    tabs.forEach((t, i) => {
      t.addEventListener('click', () => { elegir(t); pedir(); });
      t.addEventListener('keydown', e => {
        if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
        const n = tabs[(i + (e.key === 'ArrowRight' ? 1 : -1) + tabs.length) % tabs.length];
        elegir(n); n.focus(); pedir();
      });
    });
  });

  /* ── Precio que se cuenta al aparecer ── */
  const cuenta = $('[data-cuenta]');
  if (cuenta && !reduzir) {
    const fin = +cuenta.dataset.cuenta;
    const ioN = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      ioN.disconnect();
      const t0 = performance.now();
      const paso = t => {
        const k = clamp((t - t0) / 1400), v = Math.round(fin * (1 - Math.pow(1 - k, 3)));
        cuenta.textContent = v.toLocaleString('en-US');
        if (k < 1) requestAnimationFrame(paso);
      };
      requestAnimationFrame(paso);
    }, { threshold: 0.8 });
    ioN.observe(cuenta);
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
      if (e.pointerType !== 'mouse') return;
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
})();
