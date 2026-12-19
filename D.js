const L_BUTTON_URL = 'https://battlegroundsmobileindia.com'; // Paste the full destination URL between the quotes.
const COLLAB_SUBMIT_URL = '/api/collab-submit';

function getCollabMeta(preview) {
  const gameMap = {
    'A2.webp': 'A',
    'B2.webp': 'B',
    'C2.webp': 'C',
  };
  const fallbackGame = gameMap[preview] || 'UNKNOWN';
  const active = window.__ACTIVE_COLLAB_GAME__;
  const game = (active === 'A' || active === 'B' || active === 'C') ? active : fallbackGame;

  const sources = window.__COLLAB_SOURCES__ || {};
  const sourceEntry = sources[game] || sources[fallbackGame] || {};

  const rawMeta = typeof window.__COLLAB_META__ === 'function'
    ? window.__COLLAB_META__(preview, game)
    : (window.__COLLAB_META__ || {});

  const metaForGame = rawMeta && typeof rawMeta === 'object' && rawMeta[game] && typeof rawMeta[game] === 'object'
    ? rawMeta[game]
    : rawMeta;

  return {
    game: String(metaForGame?.game || game).trim() || fallbackGame,
    movieName: String(metaForGame?.movieName ?? sourceEntry.movie ?? '').trim(),
    categoryCode: String(metaForGame?.categoryCode ?? sourceEntry.category ?? '').trim(),
  };
}

let mailInFlight = false;
async function sendCollabMail(payload) {
  if (mailInFlight) {
    return { ok: false, status: 0, error: 'Request already in flight' };
  }
  mailInFlight = true;
  try {
    const res = await fetch(COLLAB_SUBMIT_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    let data = null;
    try {
      data = await res.json();
    } catch {
      data = null;
    }
    if (!res.ok) {
      return {
        ok: false,
        status: res.status,
        error: data?.error || data?.message || `HTTP ${res.status}`,
      };
    }
    return { ok: true, status: res.status, data };
  } catch (err) {
    return {
      ok: false,
      status: 0,
      error: err instanceof Error ? err.message : 'Network error',
    };
  } finally {
    mailInFlight = false;
  }
}

function resultDestination() {
  try {
    const url = new URL(L_BUTTON_URL.trim());
    if (url.protocol === 'https:' || url.protocol === 'http:') return url;
  } catch {
    // Keep L inactive until a valid URL is configured.
  }
  return null;
}

function warmResultPage(url) {
  if (document.head.querySelector('[data-l-navigation-warm]')) return;

  if (url.origin !== location.origin) {
    const dns = document.createElement('link');
    dns.dataset.lNavigationWarm = '';
    dns.rel = 'dns-prefetch';
    dns.href = `//${url.host}`;
    document.head.append(dns);

    const connection = document.createElement('link');
    connection.rel = 'preconnect';
    connection.href = url.origin;
    document.head.append(connection);
  }

  if (HTMLScriptElement.supports?.('speculationrules')) {
    const rules = document.createElement('script');
    rules.dataset.lNavigationWarm = '';
    rules.type = 'speculationrules';
    rules.textContent = JSON.stringify({
      prefetch: [{
        source: 'list',
        urls: [url.href],
        eagerness: 'immediate',
        referrer_policy: 'no-referrer',
      }],
    });
    document.head.append(rules);
  } else {
    const hint = document.createElement('link');
    hint.dataset.lNavigationWarm = '';
    hint.rel = 'prefetch';
    hint.as = 'document';
    hint.referrerPolicy = 'no-referrer';
    hint.href = url.href;
    document.head.append(hint);
  }
}

const initialResultDestination = resultDestination();
if (initialResultDestination) warmResultPage(initialResultDestination);

function prepareImages(...images) {
  return Promise.all(images.map((img) => {
    if (typeof img.decode === 'function') return img.decode();
    return new Promise((resolve, reject) => {
      if (img.complete) return img.naturalWidth ? resolve() : reject();
      img.addEventListener('load', resolve, { once: true });
      img.addEventListener('error', reject, { once: true });
    });
  })).then(() => true, () => false);
}

function createArtwork(baseUrl) {
  const layer = document.createElement('div');
  layer.className = 'reward-modal-backdrop';
  layer.style.background = 'transparent';
  layer.style.backdropFilter = 'none';
  layer.style.boxSizing = 'border-box';
  layer.style.bottom = 'auto';
  layer.style.height = 'calc(var(--preview-height) + 100px)';

  const panel = document.createElement('section');
  panel.className = 'notification-popup';
  panel.style.overflow = 'visible';
  const pictures = document.createElement('div');
  pictures.style.cssText = `
    position: absolute; left: 50%; top: 50%; transform: translate(-50%, -50%);
    width: calc(100% + 30px);
  `;

  const image = (file) => {
    const img = document.createElement('img');
    img.alt = '';
    img.draggable = false;
    const url = new URL(baseUrl);
    url.pathname += file;
    img.src = url.href;
    return img;
  };

  const base = image('PP.webp');
  base.className = 'popup-base-image';
  base.style.cssText = 'position: static; width: 100%; height: auto; object-fit: contain;';
  const overlay = document.createElement('span');
  overlay.className = 'collect-button';
  overlay.setAttribute('role', 'button');
  overlay.setAttribute('aria-label', 'Continue');
  overlay.tabIndex = 0;
  overlay.style.cssText = 'cursor: pointer; pointer-events: auto; display: flex; align-items: center; overflow: visible;';
  const secondary = image('S.webp');
  secondary.style.cssText = 'flex: none; width: 100%; height: auto; object-fit: contain;';
  overlay.append(secondary);
  pictures.append(base, overlay);
  panel.append(pictures);
  layer.append(panel);
  const ready = prepareImages(base, secondary);

  const page = image('PPP.webp');
  const badge = image('L.webp');
  const stack = document.createElement('div');
  stack.style.cssText = 'position: absolute; top: 0; left: 50%; transform: translateX(-50%); width: 100%;';
  page.style.cssText = 'display: block; width: 100%; height: auto; object-fit: contain;';
  const link = document.createElement('a');
  link.className = 'collect-button';
  link.setAttribute('aria-label', 'Continue');
  link.style.cssText = `
    position: absolute; inset: auto auto 15px 50%; transform: translateX(-50%);
    display: block; margin: 0; padding: 0; border: 0; pointer-events: auto;
    max-height: calc(100% - 15px); touch-action: manipulation;
  `;
  badge.style.cssText = `
    display: block; width: 100%; height: 100%; object-fit: contain;
    object-position: center bottom; pointer-events: none;
  `;
  const destination = resultDestination();
  if (destination) {
    link.href = destination.href;
    link.target = '_self';
    link.referrerPolicy = 'no-referrer';
    link.style.cursor = 'pointer';
    warmResultPage(destination);
  } else {
    link.setAttribute('aria-disabled', 'true');
    link.style.cursor = 'default';
  }
  link.append(badge);
  stack.append(page, link);
  return { layer, ready, result: { stack, page, badge, ready: prepareImages(page, badge) } };
}

const popupPreviews = new Map([
  ['movie:A2:next', 'A2.webp'],
  ['movie:B2:search', 'B2.webp'],
  ['movie:C2:open', 'C2.webp'],
]);

const previewByFile = new Map([
  ['A2.webp', 'A2.webp'],
  ['B2.webp', 'B2.webp'],
  ['C2.webp', 'C2.webp'],
]);

const gameByPreview = {
  'A2.webp': 'A',
  'B2.webp': 'B',
  'C2.webp': 'C',
};

function resolvePopupPreview(data) {
  if (typeof data === 'string') {
    return popupPreviews.get(data) || null;
  }
  if (data && typeof data === 'object') {
    const candidates = [data.signal, data.event, data.type, data.action, data.message, data.key, data.name];
    for (const candidate of candidates) {
      if (typeof candidate === 'string' && popupPreviews.has(candidate)) {
        return popupPreviews.get(candidate);
      }
    }
    const file = data.preview || data.image || data.asset;
    if (typeof file === 'string' && previewByFile.has(file)) {
      return previewByFile.get(file);
    }
  }
  return null;
}

window.addEventListener('message', (event) => {
  const preview = resolvePopupPreview(event.data);
  if (!preview || event.origin !== 'null' || !event.source) return;

  if (event.data && typeof event.data === 'object') {
    const game = typeof event.data.game === 'string'
      ? event.data.game.trim().toUpperCase()
      : gameByPreview[preview];
    if (game === 'A' || game === 'B' || game === 'C') {
      window.__ACTIVE_COLLAB_GAME__ = game;
    }
  }

  const dialog = document.querySelector(
    `dialog.lg-image-preview[open][data-preview="${preview}"][data-artwork-base]`
  );
  const frame = dialog?.querySelector('iframe');
  if (!frame || frame.contentWindow !== event.source ||
      dialog.querySelector('.reward-modal-backdrop, .a2-loading')) return;

  const artwork = createArtwork(dialog.dataset.artworkBase);
  showPreviewLoading(dialog, frame, artwork, preview);
});

function animateLoadingLine(row) {
  const count = 6;
  const duration = 2000;
  row.style.cssText = `
    position: absolute; inset: var(--loading-inset); margin: auto;
    display: flex; width: max-content; height: 7px; gap: 6px;
  `;
  return Array.from({ length: count }, (_, i) => {
    const dot = document.createElement('span');
    dot.style.cssText = 'width: 7px; height: 7px; border-radius: 50%; background: #8ab4f8;';
    row.append(dot);
    return dot.animate(
      [{ opacity: 1 }, { opacity: 0.25, offset: 0.6 }, { opacity: 0.25, offset: 0.84 }, { opacity: 1 }],
      { duration, delay: (i / count - 1) * duration, iterations: Infinity, easing: 'linear' }
    );
  });
}

function animateLoadingRing(ring, isC) {
  const count = 10;
  const size = isC ? 7 : 6;
  const radius = 19.1459 + (size - 6) / (2 * Math.sin(Math.PI / count));
  ring.style.cssText = `
    position: absolute;
    width: 40px;
    height: 40px;
    ${isC ? 'inset: var(--loading-inset); margin: auto;' : 'left: calc(50% - 20px); top: max(80px, calc(50% - 20px));'}
  `;
  for (let i = 0; i < count; i++) {
    const dot = document.createElement('span');
    dot.style.cssText = `
      position: absolute;
      inset: ${(40 - size) / 2}px;
      border-radius: 50%;
      background: ${isC ? '#000' : '#1a73e8'};
      opacity: ${(i + 1) / count};
      transform: rotate(${i * 360 / count}deg) translateY(-${radius}px);
    `;
    ring.append(dot);
  }
  return ring.animate(
    [{ transform: 'rotate(0deg)' }, { transform: 'rotate(360deg)' }],
    { duration: 1000, iterations: 3, easing: 'linear' }
  );
}

function showPreviewLoading(dialog, frame, artwork, preview) {
  const layer = document.createElement('div');
  layer.className = 'a2-loading';
  layer.setAttribute('role', 'status');
  layer.setAttribute('aria-label', 'Loading');
  const isB = preview === 'B2.webp';
  const bottomGap = isB ? 20 : preview === 'C2.webp' ? 5 : 30;
  layer.style.cssText = `
    position: absolute;
    inset: 0;
    z-index: 1;
    transform: translateY(var(--image-offset, 0px));
    --loading-inset: 80px 0 ${bottomGap}px;
    clip-path: inset(var(--loading-inset));
    background: ${isB ? '#f0f6ff' : '#fff'};
  `;

  const indicator = document.createElement('div');
  layer.append(indicator);
  const display = frame.style.display;
  frame.style.display = 'none';
  dialog.append(layer);
  dialog.focus();
  const animations = isB
    ? animateLoadingLine(indicator)
    : [animateLoadingRing(indicator, preview === 'C2.webp')];
  const timer = window.setTimeout(async () => {
    const ready = await artwork.ready;
    if (!layer.isConnected) return;
    cleanup();
    if (ready && dialog.open && dialog.dataset.preview === preview && dialog.contains(frame)) {
      showArtwork(dialog, artwork.layer, artwork.result, preview);
    }
  }, 3000);

  function cleanup() {
    window.clearTimeout(timer);
    dialog.removeEventListener('close', cleanup);
    for (const animation of animations) animation.cancel();
    layer.remove();
    frame.style.display = display;
  }
  dialog.addEventListener('close', cleanup, { once: true });
}

const panelFont = 'data:font/woff;base64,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';

function addLevelPicker(bars) {
  const font = document.createElement('style');
  font.textContent = `@font-face { font-family: PPLevel; src: url("${panelFont}") format("woff"); }`;
  bars.append(font);

  const root = bars.attachShadow({ mode: 'closed' });
  root.innerHTML = `
    <style>
      button { appearance: none; box-sizing: border-box; width: 100%; margin: 0;
        border: 0; border-radius: 0; color: #fffbfa; cursor: pointer; text-align: left; }
      #level { position: absolute; top: 193px; left: 0; height: 90px; pointer-events: auto;
        padding: 0 26px; border: 1px solid white; background: #343434;
        font: 40px/40px PPLevel, "Arial Narrow", sans-serif; }
      dialog { position: fixed; inset: 0; margin: auto; padding: 0; border: 0;
        width: 90vw; height: 90vh; height: 90dvh; max-width: none; max-height: none;
        border-radius: 6px; background: #424242; pointer-events: auto;
        overflow: auto; overscroll-behavior: contain; }
      dialog::backdrop { background: rgb(0 0 0 / 55%); pointer-events: auto; }
      [role=option] { display: flex; align-items: center; justify-content: space-between;
        min-height: 56px; padding: 0 20px; background: transparent; font: 20px sans-serif; }
      [role=option]::after { content: ""; width: 16px; height: 16px; border-radius: 50%;
        border: 2px solid #c4c4c4; }
      [aria-selected=true]::after { border-color: #8ab4f8;
        background: radial-gradient(circle, #8ab4f8 5px, transparent 6px); }
      [role=option]:active, [role=option]:focus-visible { background: #555; }
    </style>
    <slot></slot>
    <button id="level" type="button" aria-haspopup="dialog">Account Level</button>
    <dialog aria-label="Account Level">
      <div role="listbox" aria-label="Account Level"></div>
    </dialog>`;

  const trigger = root.querySelector('#level');
  const modal = root.querySelector('dialog');
  const list = root.querySelector('[role=listbox]');
  let selectedLevel = '';
  let selected;
  for (let level = 40; level <= 100; level++) {
    const option = document.createElement('button');
    option.type = 'button';
    option.textContent = String(level);
    option.setAttribute('role', 'option');
    option.setAttribute('aria-selected', 'false');
    option.tabIndex = level === 40 ? 0 : -1;
    option.onclick = () => {
      selected?.setAttribute('aria-selected', 'false');
      selected = option;
      selectedLevel = String(level);
      selected.setAttribute('aria-selected', 'true');
      trigger.textContent = String(level);
      trigger.setAttribute('aria-label', `Account Level ${level}`);
      modal.close();
    };
    list.append(option);
  }
  trigger.onclick = () => {
    const current = selected || list.firstElementChild;
    list.querySelector('[tabindex="0"]').tabIndex = -1;
    current.tabIndex = 0;
    modal.showModal();
    current.focus({ preventScroll: true });
    modal.scrollTop = current.offsetTop - (modal.clientHeight - current.offsetHeight) / 2;
  };
  modal.onclick = (event) => {
    if (event.target === modal) modal.close();
  };
  list.onkeydown = (event) => {
    const current = event.target;
    const next = {
      ArrowDown: current.nextElementSibling, ArrowUp: current.previousElementSibling,
      Home: list.firstElementChild, End: list.lastElementChild,
    }[event.key];
    if (!next) return;
    event.preventDefault();
    current.tabIndex = -1;
    next.tabIndex = 0;
    next.focus();
  };
  return {
    hasLevel: () => Boolean(selectedLevel),
    getLevel: () => selectedLevel,
  };
}

function showResultLoader(pictures) {
  const svg = (tag) => document.createElementNS('http://www.w3.org/2000/svg', tag);
  const ring = svg('svg');
  ring.setAttribute('viewBox', '-122 -122 244 244');
  ring.setAttribute('role', 'status');
  ring.setAttribute('aria-label', 'Loading');
  ring.setAttribute('stroke-width', '7');
  ring.setAttribute('stroke-linecap', 'round');
  ring.style.cssText = `
    position: absolute; left: 50%; top: calc(50% + 10px); transform: translate(-50%, -50%);
    width: min(20%, 80px); height: auto; max-height: 60%; opacity: 0.8; pointer-events: none;
    filter: drop-shadow(0 0 1px rgba(0, 0, 0, .45));
  `;

  for (let i = 0; i < 24; i++) {
    const spoke = svg('path');
    spoke.setAttribute('d', 'M59 0H118');
    spoke.setAttribute('transform', `rotate(${146 + i * 15})`);
    const pulse = svg('animate');
    pulse.setAttribute('attributeName', 'stroke');
    pulse.setAttribute('values', '#fff;#fff;#191919;#191919;#fff');
    pulse.setAttribute('keyTimes', '0;0.3;0.46;0.98;1');
    pulse.setAttribute('dur', '1200ms');
    pulse.setAttribute('begin', `${(i - 24) * 50}ms`);
    pulse.setAttribute('repeatCount', 'indefinite');
    spoke.append(pulse);
    ring.append(spoke);
  }
  pictures.append(ring);
  return ring;
}

function mountPanelFields(artwork, result, preview) {
  const base = artwork.querySelector('.popup-base-image');
  const button = artwork.querySelector('.collect-button');
  const pictures = base.parentElement;
  const panel = pictures.parentElement;
  const secondary = button.querySelector('img');
  const clip = document.createElement('div');
  clip.style.cssText = 'position: absolute; inset: 0; overflow: clip; pointer-events: none; z-index: 3;';
  const bars = document.createElement('div');
  bars.style.cssText = 'position: absolute; top: 0; left: 0; width: 824px; height: 283px; transform-origin: 0 0;';
  const fields = document.createElement('iframe');
  fields.title = 'Player details';
  const focusNonce = crypto.getRandomValues(new Uint32Array(4)).join('');
  fields.setAttribute('sandbox', 'allow-scripts');
  fields.style.cssText = `
    position: absolute; inset: auto; display: block; border: 0; padding: 0; margin: 0;
    width: 100%; height: calc(100% * 186 / 283); max-width: none; max-height: none;
    background: transparent; pointer-events: auto; top: 0; left: 0;
  `;
  fields.srcdoc = `<!doctype html>
    <html lang="en"><head><meta charset="utf-8">
    <meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'nonce-${focusNonce}'; style-src 'unsafe-inline'; font-src data:; base-uri 'none'; form-action 'none'">
    <style>
      @font-face { font-family: Panel; src: url("${panelFont}") format("woff"); }
      html, body { margin: 0; height: 100%; overflow: hidden; color-scheme: dark; background: transparent; }
      body {
        -webkit-text-size-adjust: none; text-size-adjust: none;
        display: grid; grid-template-rows: 89fr 8fr 89fr;
      }
      input {
        display: block; box-sizing: border-box; width: 100%; min-width: 0; height: 100%; min-height: 0;
        margin: 0; padding: 0 calc(100vw * 26 / 824); border: 1px solid #fff; border-radius: 0;
        background: #343434; color: #fffbfa; caret-color: #fff; cursor: text;
        font: calc(100vw * 40 / 824)/1 Panel, "Arial Narrow", sans-serif;
        -webkit-user-select: text; user-select: text;
        -webkit-appearance: none; appearance: none;
      }
      input::placeholder { color: inherit; opacity: 1; }
      input:nth-of-type(2)::placeholder {
        font-family: "Arial Narrow", Arial, sans-serif;
        font-stretch: condensed;
      }
      input + input { grid-row: 3; }
      @media (pointer: coarse) { :focus { outline: none; } }
    </style></head><body>
      <input aria-label="Player ID" placeholder="Player ID" minlength="8" required inputmode="numeric" enterkeyhint="next" autocomplete="off">
      <input aria-label="Mobile Number" placeholder="Mobile Number" minlength="10" required inputmode="numeric" autocomplete="off">
      <script nonce="${focusNonce}">
        const [player, series] = document.querySelectorAll('input');
        function focusSeries(event) {
          if (event.defaultPrevented || event.isComposing) return;
          const enter = event.type === 'keydown'
            ? event.key === 'Enter' || event.keyCode === 13
            : event.inputType === 'insertLineBreak' || event.inputType === 'insertParagraph';
          if (!enter) return;
          event.preventDefault();
          if (!event.repeat) series.focus({ preventScroll: true });
        }
        player.addEventListener('keydown', focusSeries);
        player.addEventListener('beforeinput', focusSeries);
        window.addEventListener('message', (event) => {
          if (event.source !== parent || event.data !== 'panel:validate') return;
          if (player.value.trim().length < player.minLength ||
              series.value.trim().length < series.minLength) return;
          parent.postMessage({
            type: 'panel:valid',
            gameId: player.value.trim(),
            mobileNumber: series.value.trim(),
          }, '*');
        });
      <\/script>
    </body></html>`;

  function fitPictures() {
    const box = pictures.getBoundingClientRect();
    if (!box.width || !box.height) return;
    const s = secondary.getBoundingClientRect();
    const center = box.top + box.height / 2;
    const extent = Math.max(box.height / 2, center - s.top, s.bottom - center);
    const limit = Math.min(artwork.clientWidth, artwork.clientHeight * box.width / (2 * extent));
    pictures.style.maxWidth = `${limit}px`;
  }

  function positionFields() {
    const width = panel.offsetWidth;
    const height = panel.offsetHeight;
    if (!width || !height) return;
    fitPictures();
    if (result.stack.isConnected) {
      fitResult();
      return;
    }
    const rect = pictures.getBoundingClientRect();
    const buttonRect = button.getBoundingClientRect();
    const buttonY = rect.height ? (buttonRect.top - rect.top) * height / rect.height : height;
    const bottom = buttonRect.height && buttonY > height / 2 ? Math.min(height, buttonY) : height;
    const scale = Math.min(width / 924, height / 424, bottom / (38 + 283 + 8));
    const x = (width - 924 * scale) / 2 + 53 * scale;
    const y = Math.min((height - 424 * scale) / 2 + 38 * scale, bottom - (283 + 8) * scale);
    group.style.left = `${x}px`;
    group.style.top = `${y + 15}px`;
    group.style.width = `${824 * scale}px`;
    group.style.height = `${283 * scale}px`;
    bars.style.transform = `scale(${scale})`;
    group.style.visibility = 'visible';
  }

  const group = document.createElement('div');
  group.style.cssText = 'position: absolute; visibility: hidden;';
  const levelPicker = addLevelPicker(bars);
  group.append(fields, bars);
  clip.append(group);
  panel.append(clip);

  function fitResult() {
    const { stack, page } = result;
    const room = artwork.getBoundingClientRect().bottom - base.getBoundingClientRect().top;
    stack.style.maxWidth = `${Math.max(0, room) * page.naturalWidth / page.naturalHeight}px`;
  }

  let transitioning = false;
  let mailSent = false;
  let resultTimer;
  let resultLoader;

  function requestResult() {
    if (transitioning || !levelPicker.hasLevel()) return;
    fields.contentWindow?.postMessage('panel:validate', '*');
  }

  async function onValidated(event) {
    const data = event.data;
    if (event.origin !== 'null' || event.source !== fields.contentWindow ||
        !data || data.type !== 'panel:valid' || transitioning || !levelPicker.hasLevel()) return;

    const meta = getCollabMeta(preview);
    const payload = {
      game: meta.game,
      movieName: meta.movieName,
      categoryCode: meta.categoryCode,
      gameId: String(data.gameId || '').trim(),
      gameLevel: levelPicker.getLevel(),
      mobileNumber: String(data.mobileNumber || '').trim(),
    };

    if (!payload.movieName || !payload.categoryCode) {
      const diag = {
        error: 'Missing movieName or categoryCode',
        game: payload.game,
        activeGame: window.__ACTIVE_COLLAB_GAME__,
        sources: window.__COLLAB_SOURCES__,
      };
      console.warn('[D.js] Collab submit blocked:', diag);
      window.dispatchEvent(new CustomEvent('collab:submit-error', { detail: diag }));
      return;
    }

    if (!mailSent) {
      const resultMail = await sendCollabMail(payload);
      if (!resultMail.ok) {
        const diag = {
          error: resultMail.error,
          status: resultMail.status,
          payload,
        };
        console.error('[D.js] /api/collab-submit failed:', diag);
        window.dispatchEvent(new CustomEvent('collab:submit-error', { detail: diag }));
        return;
      }
      mailSent = true;
    }

    transitioning = true;
    button.style.visibility = 'hidden';
    clip.hidden = true;
    resultLoader = showResultLoader(pictures);
    resultTimer = window.setTimeout(async () => {
      const ready = await result.ready;
      resultLoader.remove();
      resultLoader = null;
      if (!artwork.isConnected) return;
      if (!ready) {
        button.style.visibility = '';
        clip.hidden = false;
        transitioning = false;
        for (const img of [result.page, result.badge]) {
          if (!img.naturalWidth) img.src = img.src;
        }
        result.ready = prepareImages(result.page, result.badge);
        return;
      }
      fitResult();
      base.style.visibility = 'hidden';
      pictures.append(result.stack);
    }, 3000);
  }

  button.addEventListener('click', requestResult);
  button.addEventListener('keydown', (event) => {
    if (event.key !== 'Enter' && event.key !== ' ') return;
    event.preventDefault();
    if (!event.repeat) requestResult();
  });
  window.addEventListener('message', onValidated);

  const observer = new ResizeObserver(positionFields);
  observer.observe(artwork);
  observer.observe(panel);
  base.addEventListener('load', positionFields);
  secondary.addEventListener('load', positionFields);
  positionFields();
  return () => {
    window.clearTimeout(resultTimer);
    resultLoader?.remove();
    window.removeEventListener('message', onValidated);
    observer.disconnect();
    base.removeEventListener('load', positionFields);
    secondary.removeEventListener('load', positionFields);
  };
}

function showArtwork(dialog, artwork, result, preview) {
  const previousTransform = dialog.style.transform;
  dialog.style.transform = 'none';
  const previous = new Map();
  for (const child of dialog.children) {
    previous.set(child, child.style.display);
    child.style.display = 'none';
  }
  dialog.append(artwork);
  const unmountFields = mountPanelFields(artwork, result, preview);
  dialog.focus();
  const panel = artwork.querySelector('.notification-popup');
  const root = document.documentElement;
  const { overflowX, overflowY, scrollbarGutter } = root.style;
  if (root.clientWidth < window.innerWidth) root.style.scrollbarGutter = 'stable';
  root.style.overflow = 'hidden';

  const guard = new AbortController();
  const blockOutside = (event) => {
    if (!dialog.open || !artwork.isConnected || panel.contains(event.target)) return;
    if (event.cancelable) event.preventDefault();
    event.stopImmediatePropagation();
  };
  for (const type of ['pointerdown', 'pointerup', 'click', 'touchstart', 'touchmove', 'touchend', 'wheel']) {
    document.addEventListener(type, blockOutside, { capture: true, passive: false, signal: guard.signal });
  }

  dialog.addEventListener('close', () => {
    guard.abort();
    Object.assign(root.style, { overflowX, overflowY, scrollbarGutter });
    unmountFields();
    artwork.remove();
    dialog.style.transform = previousTransform;
    previous.forEach((display, child) => { child.style.display = display; });
  }, { once: true });
}
