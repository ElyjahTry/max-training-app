// Keep this filename for existing installations of the root training app.
// Its older service worker can return the gym HTML on the first navigation.
(() => {
  const player = 'https://peremotka-jl7k4nx8s.elydatry.chatgpt.site/';
  const openPlayer = () => location.replace(player);
  if (!('serviceWorker' in navigator)) return openPlayer();
  // A small scoped worker also lets a saved shortcut launch while offline.
  // Storage, playback and sign-in stay on the private player origin.
  const registration = navigator.serviceWorker.register('/peremotka/sw.js', {
    scope: '/peremotka/', updateViaCache: 'none'
  });
  Promise.race([registration, new Promise(resolve => setTimeout(resolve, 900))])
    .then(openPlayer, openPlayer);
})();
