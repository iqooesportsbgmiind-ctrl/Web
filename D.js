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
    // Center the original image in its slot and shrink only when needed.
    Object.assign(img.style, {
      position: 'absolute',
      inset: '0',
      margin: 'auto',
      width: 'auto',
      height: 'auto',
      maxWidth: '100%',
      maxHeight: '100%',
      objectFit: 'scale-down',
    });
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
  const frame = dialog?.querySelector('iframe');
  if (!frame || frame.contentWindow !== event.source ||
      dialog.querySelector('.reward-modal-backdrop, .a2-loading')) return;

  const artwork = createArtwork(dialog.dataset.artworkBase);
  if (preview === 'A2.webp') {
    showA2Loading(dialog, frame, artwork);
  } else {
    showArtwork(dialog, artwork);
  }
});

function showA2Loading(dialog, frame, artwork) {
  const layer = document.createElement('div');
  layer.className = 'a2-loading';
  layer.setAttribute('role', 'status');
  layer.setAttribute('aria-label', 'Loading');
  // Follow the image offset and leave the top 80 CSS pixels visible.
  layer.style.cssText = `
    position: absolute;
    inset: 0;
    z-index: 1;
    transform: translateY(var(--image-offset, 0px));
    clip-path: inset(80px 0 30px);
    background: #fff;
  `;

  const ring = document.createElement('div');
  ring.style.cssText = `
    position: absolute;
    width: 40px;
    height: 40px;
    left: calc(50% - 20px);
    top: max(80px, calc(50% - 20px));
  `;
  for (let i = 0; i < 10; i++) {
    const dot = document.createElement('span');
    dot.style.cssText = `
      position: absolute;
      inset: 17px;
      border-radius: 50%;
      background: #1a73e8;
      opacity: ${(i + 1) / 10};
      transform: rotate(${i * 36}deg) translateY(-19.1459px);
    `;
    ring.append(dot);
  }
  layer.append(ring);

  const display = frame.style.display;
  frame.style.display = 'none';
  dialog.append(layer);
  dialog.focus();
  const spin = ring.animate(
    [{ transform: 'rotate(0deg)' }, { transform: 'rotate(360deg)' }],
    { duration: 1000, iterations: 3, easing: 'linear' }
  );
  const timer = window.setTimeout(() => {
    cleanup();
    if (dialog.open && dialog.dataset.preview === 'A2.webp' && dialog.contains(frame)) {
      showArtwork(dialog, artwork);
    }
  }, 3000);

  function cleanup() {
    window.clearTimeout(timer);
    dialog.removeEventListener('close', cleanup);
    spin.cancel();
    layer.remove();
    frame.style.display = display;
  }
  dialog.addEventListener('close', cleanup, { once: true });
}

function showArtwork(dialog, artwork) {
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
}
