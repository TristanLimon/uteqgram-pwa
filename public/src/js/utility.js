var dbPromise = idb.open('posts-store', 2, function (db) {
    if (!db.objectStoreNames.contains('posts')) {
        db.createObjectStore('posts', { keyPath: 'id' });
    }
    if (!db.objectStoreNames.contains('sync-posts')) {
        db.createObjectStore('sync-posts', { keyPath: 'id' });
    }
});

function writeData(st, data) {
    return dbPromise
        .then(function (db) {
            var tx = db.transaction(st, 'readwrite');
            var store = tx.objectStore(st);
            store.put(data);
            return tx.complete;
        });
}

function readAllData(st) {
    return dbPromise
        .then(function (db) {
            var tx = db.transaction(st, 'readonly');
            var store = tx.objectStore(st);
            return store.getAll();
        });
}

function clearAllData(st) {
    return dbPromise
        .then(function (db) {
            var tx = db.transaction(st, 'readwrite');
            var store = tx.objectStore(st);
            store.clear();
            return tx.complete;
        });
}

function deletefromdata(st, id) {
    return dbPromise
        .then(function (db) {
            var tx = db.transaction(st, 'readwrite');
            var store = tx.objectStore(st);
            store.delete(id);
            return tx.complete;
        })
        .then(function () {
            console.log('Item deleted!');
        });
}


function deleteItemFromData(st, id) {
    return deletefromdata(st, id);
}


// Envía un post guardado a Firebase.
// Se usa PUT con el id como llave para que, si el post se manda dos veces
// (desde la página y desde el Service Worker), no se dupliquen en Firebase.
function sendPostToServer(dt) {
    var key = dt.id.replace(/[.#$\[\]\/]/g, '-');
    return fetch('https://proyectocusro-default-rtdb.firebaseio.com/post/' + key + '.json', {
        method: 'PUT',
        headers: {
            'Content-Type': 'application/json',
            'Accept': 'application/json'
        },
        body: JSON.stringify({
            id: key,
            title: dt.title,
            location: dt.location,
            // Foto tomada con la cámara; si no hay, se usa la imagen principal
            image: dt.image || '/src/images/main-image.png'
        })
    });
}


// Notificación del sistema (DE). Solo se muestra si el usuario dio permiso.
// Se usa desde la página y desde el Service Worker (Background Sync).
function notifyPostPublished(registration, title) {
    if (typeof Notification === 'undefined' || Notification.permission !== 'granted') {
        return Promise.resolve();
    }
    return registration.showNotification('UTEQGram: post publicado', {
        body: '"' + title + '" ya está en el feed.',
        icon: '/src/images/icons/app-icon-192x192.png',
        badge: '/src/images/icons/app-icon-192x192.png',
        tag: 'post-publicado',
        renotify: true,
        vibrate: [100, 50, 200],
        data: { url: '/' }
    });
}
