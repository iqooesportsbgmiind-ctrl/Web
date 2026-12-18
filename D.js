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
