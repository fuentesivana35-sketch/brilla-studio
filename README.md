# Brilla Studio · página de ventas cinematográfica

Sitio estático (HTML, CSS y JavaScript, sin dependencias). El scroll reproduce un video de portada hecho con 160 cuadros WebP.

- `index.html` · estructura y textos
- `styles.css` · estilos (paleta y tipografías del manual de identidad 2026)
- `app.js` · base: portada, pestañas, enlaces de WhatsApp
- `escenas.js` · animaciones añadidas (apertura, bola de demos, cierre, etc.); la página funciona sin él
- `video/` · un video mudo y su póster por demo, para computadora (`-d`) y celular (`-m`)
- `img/` · capturas, recorridos y miniaturas de las demos
- `app.min.js`, `escenas.min.js` · lo que carga la página; los genera `build.py`, no se editan a mano
- `config.js` · WhatsApp, fecha de cierre del precio de lanzamiento y mensajes por botón
- `assets/frames/` · cuadros del video de portada (escritorio y celular)

## Verlo en local

```
python -m http.server 4173
```

Abre http://localhost:4173 (no abras `index.html` con doble clic: los cuadros necesitan un servidor).

## Publicarlo

Es una carpeta estática: sirve en Vercel, Netlify o GitHub Pages sin paso de compilación. El sitio ya es indexable (sin `noindex`); si quieres ocultarlo de buscadores mientras lo revisas, añade `<meta name="robots" content="noindex">` en `fonte/index.src.html` y vuelve a compilar.
