# El enemigo visible

SPA para móvil y tableta que reparte regalos horrorosos: tragaperras, cambios, el MÁS PRINGADO y revancha si sobran regalos.

## Desarrollo

```bash
npm install
npm run dev      # http://localhost:5173 (también accesible desde el móvil por la IP de la red local)
npm test
npm run build    # genera dist/
```

## Publicar

La app es estática (`dist/`) y usa rutas relativas, así que funciona en cualquier subcarpeta.

- **GitHub Pages:** el workflow `.github/workflows/pages.yml` compila y publica en cada push a `main`. Hay que activarlo una vez en *Settings → Pages → Source: GitHub Actions*.
- **Netlify Drop:** arrastra la carpeta `dist/` a https://app.netlify.com/drop.

Hace falta HTTPS para la experiencia completa (ids aleatorios nativos y añadir a la pantalla de inicio). Las fotos funcionan también en http.

## Datos

- La partida en curso y el histórico se guardan en `localStorage` (`ev:partida-actual`, `ev:historico`).
- Las fotos se guardan en IndexedDB (`enemigo-visible` → `fotos`), reducidas a 600 px.
- «Exportar JSON» descarga el resultado (sin fotos).
