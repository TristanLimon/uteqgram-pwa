# UTEQGram — Aplicación Web Progresiva (PWA)

Red social sencilla para compartir momentos (foto, título y ubicación), desarrollada como proyecto de la materia **Aplicaciones Web Progresivas (AWP)**.

**Aplicación publicada:** https://proyectocusro.web.app

## Características

| Requisito | Cómo se cumple |
|---|---|
| Pantallas y Home | Feed (`/`, Home), Ayuda (`/help/`) y página sin conexión (`/offline.html`). Formulario de nuevo post. |
| Vistas del lado del cliente | Las tarjetas del feed se generan con JavaScript en el navegador (`createCard` / `updateUI` en `feed.js`). |
| Datos remotos | Firebase Realtime Database (`/post`) vía API REST (`fetch` GET y PUT). |
| Datos locales | IndexedDB (`posts-store`: almacenes `posts` y `sync-posts`) y Cache Storage del Service Worker. |
| Offline | Service Worker con App Shell en caché, caché dinámica, página `offline.html` y posts pendientes que se envían al volver la conexión (Background Sync en Chrome, evento `online` en Safari/iPhone). |
| Instalable | `manifest.json`, íconos (incl. `apple-touch-icon`) y etiquetas para iOS. |
| Cámara (dispositivo) | `getUserMedia` para tomar una foto; alternativa con `<input type="file" capture>` (galería). La foto se reduce a 640 px JPEG. |
| Notificaciones | Permiso con el botón "Habilitar notificaciones"; aviso del sistema cuando un post se publica (desde la página o el Service Worker) y apertura de la app al tocarla. |

## Estructura

```
public/                 ← carpeta publicada
  index.html            ← Home / Feed
  help/index.html       ← Ayuda
  offline.html          ← Página sin conexión
  manifest.json         ← Manifiesto de la PWA
  sw.js                 ← Service Worker (caché, offline, sync, notificaciones)
  src/js/app.js         ← Registro del SW, instalación y permiso de notificaciones
  src/js/feed.js        ← Feed, formulario, cámara y envío de posts
  src/js/utility.js     ← IndexedDB, envío a Firebase y notificación
  src/js/idb.js         ← Librería IndexedDB con promesas
database.rules.json     ← Reglas de Firebase Realtime Database
firebase.json           ← Configuración de Firebase Hosting
```

## Ejecutar en local

```bash
npm install
npm start          # http://localhost:8080
npm test           # revisa la sintaxis de los scripts
```

El Service Worker solo funciona en `localhost` o con HTTPS.

## Publicar

```bash
npm install -g firebase-tools
firebase login
firebase deploy    # publica la app (Hosting) y las reglas de la base de datos
```

## Instalar en el teléfono

- **iPhone (Safari):** Compartir → "Agregar a pantalla de inicio".
- **Android (Chrome):** menú ⋮ → "Instalar app".
