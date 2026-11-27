importScripts('/src/js/idb.js');
importScripts('/src/js/utility.js');

var CACHE_STATIC_NAME = 'static-v21';
var CACHE_DYNAMIC_NAME = 'dynamic-v21';
var STATIC_FILES = [
  '/',
  '/index.html',
  '/offline.html',
  '/help/',
  '/help/index.html',
  '/src/js/idb.js',
  '/src/js/utility.js',
  '/src/js/app.js',
  '/src/css/help.css',
  '/src/vendor/material-icons.css',
  '/src/vendor/material-icons.ttf',
  '/src/vendor/material.indigo-pink.min.css',
  '/src/js/feed.js',
  // '/src/js/promise.js',
  // '/src/js/fetch.js',
  '/src/js/material.min.js',
  '/src/css/app.css',
  '/src/css/feed.css',
  '/src/images/main-image.jpg',
  '/src/images/main-image.png',
  '/manifest.json',
  '/src/images/icons/app-icon-192x192.png',
  '/src/images/icons/apple-touch-icon.png',
  'https://fonts.googleapis.com/css?family=Roboto:400,700',
  'https://fonts.googleapis.com/icon?family=Material+Icons',
  'https://cdnjs.cloudflare.com/ajax/libs/material-design-lite/1.3.0/material.indigo-pink.min.css'
];

self.addEventListener('install', function (event) {
  console.log('[Service Worker] Installing Service Worker ...', event);
  event.waitUntil(
    caches.open(CACHE_STATIC_NAME).then(function (cache) {
      console.log('[Service Worker] Precaching App Shell');
      // cache: 'reload' pide cada archivo al servidor, sin usar la caché HTTP del navegador
      return cache.addAll(STATIC_FILES.map(function (url) {
        return new Request(url, { cache: 'reload' });
      }));
    })
  );
  // Activa la versión nueva de inmediato, sin esperar a cerrar todas las pestañas
  self.skipWaiting();
});

self.addEventListener('activate', function (event) {
  console.log('[Service Worker] Activating Service Worker ....', event);
  event.waitUntil(
    caches.keys().then(function (keyList) {
      return Promise.all(keyList.map(function (key) {
        if (key !== CACHE_STATIC_NAME && key !== CACHE_DYNAMIC_NAME) {
          console.log('[Service Worker] Removing old cache.', key);
          return caches.delete(key);
        }
      }));
    })
  );
  return self.clients.claim();
});

function isInArray(string, array) {
  var cachePath;
  if (string.indexOf(self.origin) === 0) {
    console.log('matched ', string);
    cachePath = string.substring(self.origin.length);
  } else {
    cachePath = string;
  }
  return array.indexOf(cachePath) > -1;
}



self.addEventListener('fetch', function (event) {
  // Los POST/PUT a Firebase no se cachean, se dejan pasar directo a la red
  if (event.request.method !== 'GET') {
    return;
  }

  var url = 'https://proyectocusro-default-rtdb.firebaseio.com/post.json';

  if (event.request.url.indexOf(url) > -1) {
    event.respondWith(fetch(event.request)
      .then(function (res) {
        var clonedRes = res.clone();
        // Si Firebase responde con error, no se borra la copia offline
        if (!res.ok) {
          return res;
        }
        clearAllData('posts')
          .then(function () {
            return clonedRes.json();
          })
          .then(function (data) {
            for (var key in data) {
              writeData('posts', data[key]);
            }
          });
        return res;
      })
    );
  } else if (isInArray(event.request.url, STATIC_FILES)) {
    event.respondWith(
      caches.match(event.request)
    );
  } else {
    event.respondWith(
      caches.match(event.request)
        .then(function (response) {
          if (response) {
            return response;
          } else {
            return fetch(event.request)
              .then(function (res) {
                return caches.open(CACHE_DYNAMIC_NAME)
                  .then(function (cache) {
                    cache.put(event.request.url, res.clone());
                    return res;
                  })
              })
              .catch(function (err) {
                return caches.open(CACHE_STATIC_NAME)
                  .then(function (cache) {
                    if (event.request.headers.get('accept').includes('text/html')) {
                      return cache.match('/offline.html');
                    }
                  });
              });
          }
        })
    );
  }
});

self.addEventListener('sync', function (event) {
  console.log('[Service Worker] Background syncing', event);
  if (event.tag === 'sync-new-posts') {
    console.log('[Service Worker] Syncing new Posts');
    event.waitUntil(
      readAllData('sync-posts')
        .then(function (data) {
          console.log('[Service Worker] Posts pendientes por enviar:', data.length);
          // Se regresa Promise.all para que si falla (sin internet) Chrome reintente el sync
          return Promise.all(data.map(function (dt) {
            return sendPostToServer(dt)
              .then(function (res) {
                console.log('Sent data', res);
                if (res.ok) {
                  console.log('[Service Worker] Post sincronizado con Firebase:', dt.title);
                  notifyPostPublished(self.registration, dt.title);
                  return deleteItemFromData('sync-posts', dt.id);
                }
              })
              .catch(function (err) {
                console.log('Error while sending data', err);
                throw err; // Se relanza para que el sync se reintente al volver el internet
              });
          }));
        })
    );
  }
});

// Al tocar la notificación se abre (o se enfoca) la app
self.addEventListener('notificationclick', function (event) {
  event.notification.close();
  var url = (event.notification.data && event.notification.data.url) || '/';
  event.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true }).then(function (list) {
      for (var i = 0; i < list.length; i++) {
        if ('focus' in list[i]) {
          return list[i].focus();
        }
      }
      return clients.openWindow(url);
    })
  );
});
