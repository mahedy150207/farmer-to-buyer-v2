if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./service-worker.js')
      .catch(error => console.error('PWA service worker registration failed:', error));
  });
}

let installPrompt = null;

window.addEventListener('beforeinstallprompt', event => {
  event.preventDefault();
  installPrompt = event;

  const button = document.createElement('button');
  button.type = 'button';
  button.textContent = 'অ্যাপ ইনস্টল করুন';
  button.setAttribute('aria-label', 'কৃষি বাজার অ্যাপ ইনস্টল করুন');
  button.style.cssText = 'position:fixed;right:16px;bottom:16px;z-index:1000;border:0;border-radius:999px;padding:12px 18px;background:#146c38;color:#fff;font:600 15px sans-serif;box-shadow:0 4px 16px #0003;cursor:pointer';
  button.addEventListener('click', async () => {
    if (!installPrompt) return;
    await installPrompt.prompt();
    await installPrompt.userChoice;
    installPrompt = null;
    button.remove();
  });
  document.body.append(button);
});

window.addEventListener('appinstalled', () => {
  installPrompt = null;
  document.querySelector('[aria-label="কৃষি বাজার অ্যাপ ইনস্টল করুন"]')?.remove();
});
