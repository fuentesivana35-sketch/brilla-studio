# Brilla Studio · página de ventas cinematográfica

Sitio estático (HTML, CSS y JavaScript, sin dependencias). El scroll reproduce un video de portada hecho con 160 cuadros WebP.

- `index.html` · estructura y textos
- `styles.css` · estilos (paleta y tipografías del manual de identidad 2026)
- `app.js` · animaciones e interacciones
- `config.js` · WhatsApp, fecha de cierre del precio de lanzamiento y mensajes por botón
- `assets/frames/` · cuadros del video de portada (escritorio y celular)

## Verlo en local

```
python -m http.server 4173
```

Abre http://localhost:4173 (no abras `index.html` con doble clic: los cuadros necesitan un servidor).

## Publicarlo

Es una carpeta estática: sirve en Vercel, Netlify o GitHub Pages sin paso de compilación. El sitio ya es indexable (sin `noindex`); si quieres ocultarlo de buscadores mientras lo revisas, añade `<meta name="robots" content="noindex">` en `fonte/index.src.html` y vuelve a compilar.
