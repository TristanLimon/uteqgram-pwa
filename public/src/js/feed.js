var shareImageButton = document.querySelector('#share-image-button');
var createPostArea = document.querySelector('#create-post');
var closeCreatePostModalButton = document.querySelector('#close-create-post-modal-btn');
var sharedMomentsArea = document.querySelector('#shared-moments');
var form = document.querySelector('form');
var titleInput = document.querySelector('#title');
var locationInput = document.querySelector('#location');

// ===================== Cámara del dispositivo (DE) =====================
var videoPlayer = document.querySelector('#player');
var canvasElement = document.querySelector('#canvas');
var captureButton = document.querySelector('#capture-btn');
var retakeButton = document.querySelector('#retake-btn');
var imagePickerArea = document.querySelector('#pick-image');
var imagePicker = document.querySelector('#image-picker');
var picture = null;      // foto tomada, como imagen JPEG en texto (data URL)
var mediaStream = null;

var MAX_IMAGE_WIDTH = 640;

// Dibuja una imagen o un cuadro del video en el canvas, reducida para que pese poco
function drawToCanvas(source, width, height) {
  var scale = Math.min(1, MAX_IMAGE_WIDTH / width);
  canvasElement.width = Math.round(width * scale);
  canvasElement.height = Math.round(height * scale);
  canvasElement.getContext('2d').drawImage(source, 0, 0, canvasElement.width, canvasElement.height);
  canvasElement.style.display = 'block';
  picture = canvasElement.toDataURL('image/jpeg', 0.7);
}

function stopCamera() {
  if (mediaStream) {
    mediaStream.getTracks().forEach(function (track) { track.stop(); });
    mediaStream = null;
  }
  videoPlayer.srcObject = null;
  videoPlayer.style.display = 'none';
  captureButton.style.display = 'none';
}

function showImagePicker() {
  imagePickerArea.style.display = 'block';
}

function initializeMedia() {
  picture = null;
  canvasElement.style.display = 'none';
  retakeButton.style.display = 'none';
  imagePicker.value = '';
  showImagePicker();

  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
    console.log('[App] 📷 Este navegador no permite usar la cámara; se usará la galería.');
    return;
  }
  navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' }, audio: false })
    .then(function (stream) {
      mediaStream = stream;
      videoPlayer.srcObject = stream;
      videoPlayer.style.display = 'block';
      captureButton.style.display = 'inline-block';
    })
    .catch(function (err) {
      console.log('[App] 📷 No se pudo abrir la cámara:', err.name);
    });
}

captureButton.addEventListener('click', function () {
  drawToCanvas(videoPlayer, videoPlayer.videoWidth, videoPlayer.videoHeight);
  stopCamera();
  retakeButton.style.display = 'inline-block';
});

retakeButton.addEventListener('click', initializeMedia);

imagePicker.addEventListener('change', function (event) {
  var file = event.target.files[0];
  if (!file) { return; }
  var img = new Image();
  img.onload = function () {
    stopCamera();
    drawToCanvas(img, img.naturalWidth, img.naturalHeight);
    retakeButton.style.display = 'inline-block';
    URL.revokeObjectURL(img.src);
  };
  img.src = URL.createObjectURL(file);
});
// =======================================================================

function openCreatePostModal() {
  createPostArea.style.display = 'block';
  initializeMedia();
  setTimeout(function () {
    createPostArea.style.transform = 'translateY(0)';
  }, 1);
  if (deferredPrompt) {
    deferredPrompt.prompt();
    deferredPrompt.userChoice.then(function (choiceResult) {
      console.log(choiceResult.outcome);
      if (choiceResult.outcome === 'dismissed') {
        console.log('User cancelled installation');
      } else {
        console.log('User added to home screen');
      }
    });
    deferredPrompt = null;
  }
}

function closeCreatePostModal() {
  //createPostArea.style.display = 'none';
  createPostArea.style.transform = 'translateY(100vh)';
  stopCamera();
}

shareImageButton.addEventListener('click', openCreatePostModal);
closeCreatePostModalButton.addEventListener('click', closeCreatePostModal);

function clearCards() {
  while (sharedMomentsArea.hasChildNodes()) {
    sharedMomentsArea.removeChild(sharedMomentsArea.lastChild);
  }
}

function createCard(data) {
  var cardWrapper = document.createElement('div');
  cardWrapper.className = 'shared-moment-card mdl-card mdl-shadow--2dp';
  var cardTitle = document.createElement('div');
  cardTitle.className = 'mdl-card__title';
  cardTitle.style.backgroundImage = 'url("' + data.image + '")';
  cardTitle.style.backgroundSize = 'cover';
  cardTitle.style.height = '180px';
  cardWrapper.appendChild(cardTitle);
  var cardTitleTextElement = document.createElement('h2');
  cardTitleTextElement.style.color = 'white';
  cardTitleTextElement.className = 'mdl-card__title-text';
  cardTitleTextElement.textContent = data.title;
  cardTitle.appendChild(cardTitleTextElement);
  var cardSupportingText = document.createElement('div');
  cardSupportingText.className = 'mdl-card__supporting-text';
  cardSupportingText.textContent = data.location;
  cardSupportingText.style.textAlign = 'center';
  cardWrapper.appendChild(cardSupportingText);
  // material.min.js se carga con "defer"; puede no estar listo cuando llegan los posts
  if (window.componentHandler) {
    componentHandler.upgradeElement(cardWrapper);
  }
  sharedMomentsArea.appendChild(cardWrapper);
}

function updateUI(data) {
  clearCards();
  for (var i = 0; i < data.length; i++) {
    createCard(data[i]);
  }
}

var url = 'https://proyectocusro-default-rtdb.firebaseio.com/post.json';
var networkDataReceived = false;

// Convierte la respuesta de Firebase en una lista de posts válidos
// (ignora mensajes de error como {"error": "Permission denied"})
function toPostArray(data) {
  var dataArray = [];
  for (var key in data) {
    if (data[key] && typeof data[key] === 'object' && data[key].title) {
      dataArray.push(data[key]);
    }
  }
  return dataArray;
}

function checkResponse(res) {
  if (!res.ok) {
    throw new Error('Firebase respondió ' + res.status + ' (revisa las reglas de la base de datos)');
  }
  return res.json();
}

fetch(url)
  .then(checkResponse)
  .then(function (data) {
    networkDataReceived = true;
    console.log('From web', data);
    updateUI(toPostArray(data));
  })
  .catch(function (err) {
    console.log('[App] ❌ No se pudieron cargar los posts:', err.message);
  });

if ('indexedDB' in window) {
  readAllData('posts')
    .then(function (data) {
      if (!networkDataReceived) {
        console.log('From cache', data);
        updateUI(toPostArray(data));
      }
    });
}


// Vuelve a pedir los posts a Firebase y repinta las tarjetas (sin recargar la página)
function refreshPosts() {
  return fetch(url)
    .then(checkResponse)
    .then(function (data) {
      updateUI(toPostArray(data));
    });
}

// Manda a Firebase todos los posts que se guardaron sin internet
function syncPendingPosts() {
  return readAllData('sync-posts')
    .then(function (data) {
      if (data.length === 0) {
        console.log('[App] No hay posts pendientes por enviar.');
        return;
      }
      console.log('[App] Enviando ' + data.length + ' post(s) guardados sin conexión...');
      return Promise.all(data.map(function (dt) {
        console.log('[App] Enviando post:', dt.title);
        return sendPostToServer(dt)
          .then(function (res) {
            if (res.ok) {
              console.log('[App] ✅ Post enviado a Firebase:', dt.title);
              if ('serviceWorker' in navigator) {
                navigator.serviceWorker.ready.then(function (reg) {
                  return notifyPostPublished(reg, dt.title);
                }).catch(function (err) { console.log(err); });
              }
              return deleteItemFromData('sync-posts', dt.id);
            }
            throw new Error('Firebase respondió ' + res.status);
          });
      }))
        .then(function () {
          console.log('[App] Sincronización completa. Actualizando el feed...');
          var snackbarContainer = document.querySelector('#confirmation-toast');
          showToast(snackbarContainer, { message: 'Posts pendientes enviados!' });
          return refreshPosts();
        });
    })
    .catch(function (err) {
      console.log('[App] ❌ Error al enviar posts pendientes:', err);
    });
}

// Al reconectarse el internet se mandan solos los posts pendientes
window.addEventListener('online', function () {
  console.log('[App] 🌐 Conexión a internet detectada.');
  syncPendingPosts();
});

window.addEventListener('offline', function () {
  console.log('[App] 📴 Sin conexión a internet. Los posts se guardarán para enviarlos después.');
});

form.addEventListener('submit', function (event) {
  event.preventDefault();

  if (titleInput.value.trim() === '' || locationInput.value.trim() === '') {
    alert('Escribe un título y una ubicación.');
    return;
  }

  var postImage = picture; // foto tomada con la cámara o elegida (puede ser null)
  closeCreatePostModal();

  if ('serviceWorker' in navigator && 'SyncManager' in window) {
    navigator.serviceWorker.ready
      .then(function (sw) {
        var post = {
          id: new Date().toISOString(),
          title: titleInput.value,
          location: locationInput.value,
          image: postImage
        };
        writeData('sync-posts', post)
          .then(function () {
            if (!navigator.onLine) {
              console.log('[App] 💾 Sin internet: post guardado en IndexedDB (sync-posts):', post.title);
            }
            // Si Background Sync está desactivado en el navegador, no se detiene el envío
            return sw.sync.register('sync-new-posts').catch(function (err) {
              console.log('[App] Background Sync no disponible:', err.message);
            });
          })
          .then(function () {
            var snackbarContainer = document.querySelector('#confirmation-toast');
            if (navigator.onLine) {
              // Con internet se envía de inmediato; Background Sync queda como respaldo
              showToast(snackbarContainer, { message: 'Enviando tu post...' });
              return syncPendingPosts();
            }
            showToast(snackbarContainer, { message: 'Sin internet: tu post se enviará al reconectarte' });
          })
          .catch(function (err) {
            console.log(err);
          });
      });
  } else {
    // Safari / iPhone no tienen Background Sync (SyncManager).
    // Se guarda el post en IndexedDB y la propia página lo envía:
    // de inmediato si hay internet, o con el evento 'online' al reconectarse.
    var post = {
      id: new Date().toISOString(),
      title: titleInput.value,
      location: locationInput.value,
      image: postImage
    };
    writeData('sync-posts', post)
      .then(function () {
        var snackbarContainer = document.querySelector('#confirmation-toast');
        if (navigator.onLine) {
          showToast(snackbarContainer, { message: 'Enviando tu post...' });
          return syncPendingPosts();
        }
        console.log('[App] 💾 Sin internet: post guardado en IndexedDB (sync-posts):', post.title);
        showToast(snackbarContainer, { message: 'Sin internet: tu post se enviará al reconectarte' });
      })
      .catch(function (err) {
        console.log(err);
      });
  }
});

// Al abrir la app con internet se envían los posts que hayan quedado pendientes
// (en iPhone no hay Background Sync; en Chrome sirve si un envío anterior falló).
// Se usa PUT con el id, así que enviar dos veces no duplica posts.
if (navigator.onLine) {
  syncPendingPosts();
}

// Muestra un aviso; si la librería de diseño aún no carga, solo lo escribe en la consola
function showToast(container, data) {
  if (container && container.MaterialSnackbar) {
    container.MaterialSnackbar.showSnackbar(data);
  } else {
    console.log('[App]', data.message);
  }
}
