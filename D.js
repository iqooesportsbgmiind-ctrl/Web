// Reuse the responsive CF/CL layout from src/index.css.
function createArtwork(baseUrl) {
  const layer = document.createElement('div');
  layer.className = 'reward-modal-backdrop';
  layer.style.background = 'transparent';
  layer.style.backdropFilter = 'none';

  const panel = document.createElement('section');
  panel.className = 'notification-popup';

  const image = (file) => {
    const img = document.createElement('img');
    img.alt = '';
    img.draggable = false;
    img.src = new URL(file, baseUrl).href;
    return img;
  };

  const base = image('PP.webp');
  base.className = 'popup-base-image';
  const overlay = document.createElement('span');
  overlay.className = 'collect-button';
  overlay.style.cursor = 'default';
  overlay.append(image('S.webp'));
  panel.append(base, overlay);
  layer.append(panel);
  return layer;
}

// A sandboxed srcdoc has an opaque origin. Match its actual window as well.
const popupPreviews = new Map([
  ['movie:A2:next', 'A2.webp'],
  ['movie:B2:search', 'B2.webp'],
  ['movie:C2:open', 'C2.webp'],
]);

window.addEventListener('message', (event) => {
  const preview = popupPreviews.get(event.data);
  if (!preview || event.origin !== 'null' || !event.source) return;

  const dialog = document.querySelector(
    `dialog.lg-image-preview[open][data-preview="${preview}"][data-artwork-base]`
  );
  if (!dialog || dialog.querySelector('iframe')?.contentWindow !== event.source ||
      dialog.querySelector('.reward-modal-backdrop')) return;

  const artwork = createArtwork(dialog.dataset.artworkBase);
  const previous = new Map();
  for (const child of dialog.children) {
    previous.set(child, child.style.display);
    child.style.display = 'none';
  }
  dialog.append(artwork);
  dialog.focus();
  artwork.addEventListener('click', (tap) => {
    if (tap.target === artwork) dialog.close();
  });
  dialog.addEventListener('close', () => {
    artwork.remove();
    previous.forEach((display, child) => { child.style.display = display; });
  }, { once: true });
});
