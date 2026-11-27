var deferredPrompt;

if ('serviceWorker' in navigator) {
  // Si ya había una versión vieja al mando, recarga una sola vez cuando se active la nueva
  var hadController = !!navigator.serviceWorker.controller;
  var reloaded = false;
  navigator.serviceWorker.addEventListener('controllerchange', function () {
    if (hadController && !reloaded) {
      reloaded = true;
      window.location.reload();
    }
  });
  navigator.serviceWorker.register('/sw.js').catch(function (error) {
    console.error('No se pudo registrar el service worker:', error);
  });
}

window.addEventListener('beforeinstallprompt', function (event) {
  console.log('beforeinstallprompt fired');
  event.preventDefault();
  deferredPrompt = event;
  return false;
});
document.querySelectorAll('.enable-notifications').forEach(function (button) {
  button.addEventListener('click', function () {
    if (!('Notification' in window)) { alert('Este navegador no admite notificaciones.'); return; }
    Notification.requestPermission().then(function (permission) {
      if (permission === 'granted') {
        return navigator.serviceWorker.ready.then(function (registration) {
          return registration.showNotification('UTEQGram', {body: 'Las notificaciones locales están habilitadas.', icon: '/src/images/icons/app-icon-192x192.png'});
        });
      }
      alert('Las notificaciones no están habilitadas. Puedes cambiar el permiso en el navegador.');
    }).catch(function (error) { console.error(error); });
  });
});
