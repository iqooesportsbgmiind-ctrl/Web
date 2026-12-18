// Reuse the responsive CF/CL layout from src/index.css.
export function createArtwork(assetUrl) {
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
    img.src = assetUrl('LG/' + file);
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

// The A2 preview is a sandboxed srcdoc. Accept only its fixed Next signal.
export function connectA2Next(dialog, assetUrl) {
  const frame = dialog.querySelector('iframe');
  if (!frame) return;

  let artwork;
  const hidden = new Map();
  function onNext(event) {
    if (event.data !== 'movie:A2:next' || !event.source ||
        event.source !== frame.contentWindow || event.origin !== 'null' ||
        !dialog.open || dialog.dataset.preview !== 'A2.webp' || artwork) return;

    artwork = createArtwork(assetUrl);
    for (const child of dialog.children) {
      hidden.set(child, child.style.display);
      child.style.display = 'none';
    }
    dialog.append(artwork);
    dialog.focus();
    artwork.addEventListener('click', (tap) => {
      if (tap.target === artwork) dialog.close();
    });
  }

  window.addEventListener('message', onNext);
  return () => {
    window.removeEventListener('message', onNext);
    artwork?.remove();
    hidden.forEach((display, child) => { child.style.display = display; });
  };
}
