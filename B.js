<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0, interactive-widget=resizes-visual">
<title>Search Form</title>
<style>
  * {
    box-sizing: border-box;
    margin: 0;
    padding: 0;
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
  }

  :root,
  :root body,
  :root .form-wrapper {
    background: transparent !important;
  }

  body {
    display: flex;
    justify-content: center;
    align-items: center;
    min-height: 100vh;
    padding: 16px;
  }

  .form-wrapper {
    flex-shrink: 0;
    container-type: inline-size;
    --width-cut: 12px;
    --height-scale: calc(408 / 420);
    overflow-anchor: none;
    width: 100%;
    max-width: 420px;
    display: flex;
    flex-direction: column;
    gap: 12px;
  }

  .form-wrapper > * {
    flex-shrink: 0;
  }

  .form-wrapper > .input-box,
  .form-wrapper > .search-btn {
    position: relative;
    top: -5px;
    align-self: center;
    width: calc(100% - var(--width-cut) + 5px);
  }

  /* Keep height scaling based on the original 12px width reduction.
     tan(atan2(a, b)) also works where CSS cannot divide two lengths. */
  @supports (height: calc(1px * tan(atan2(1px, 1cqi)))) {
    .form-wrapper > .input-box,
    .form-wrapper > .search-btn {
      --height-scale: tan(atan2(calc(100cqi - var(--width-cut)), 100cqi));
    }
  }

  .input-box {
    --bar-height: 60px;
    --half-trim: calc(var(--bar-height) * (1 - var(--height-scale)) / 2);
    height: calc(var(--bar-height) * var(--height-scale));
    background-color: #ffffff;
    border: 1px solid #cbd2d9;
    border-radius: 16px;
    transition: border-color 0.15s ease;
  }

  .input-box:focus-within {
    border: 1.2px solid #1c1e21;
  }

  .input-box:has(> input[aria-invalid="true"]) {
    border: 1.2px solid #E64C3C;
  }

  .input-box input {
    width: 100%;
    height: 100%;
    border: none;
    outline: none;
    background: transparent;
    padding: calc(23px - var(--half-trim)) 52px calc(7px - var(--half-trim)) 16px;
    font-size: 16px;
    line-height: 20px;
    color: #1c1e21;
    border-radius: 16px;
    caret-color: #1c1e21;
  }

  /* Use the input's native text layout for both the dots and the caret. */
  .form-wrapper #categoryInput {
    color: #1c1e21 !important;
    -webkit-text-fill-color: currentColor !important;
    font-weight: 400 !important;
    letter-spacing: normal !important;
    font-kerning: auto;
    font-variant-ligatures: normal;
  }

  .form-wrapper #categoryInput:has(~ .category-eye > #toggleEyeBtn:not(:checked)) {
    -webkit-text-security: none !important;
  }

  .form-wrapper #categoryInput:not(:placeholder-shown):has(~ .category-eye > #toggleEyeBtn:checked) {
    -webkit-text-security: disc !important;
  }

  #categoryInput::placeholder {
    -webkit-text-security: none;
    color: transparent;
  }

  .form-wrapper .input-box:has(> #categoryInput) .category-dots,
  .form-wrapper .input-box:has(> #categoryInput)[data-category-dots]::after {
    display: none !important;
  }

  /* Paint only the character being previewed. The input keeps its own dots. */
  #categoryPreview {
    display: none;
    position: absolute;
    inset: 16px 40px 0 16px;
    align-items: center;
    overflow: hidden;
    pointer-events: none;
    white-space: pre;
    font-size: 16px;
    font-weight: 400;
    line-height: 20px;
    color: #1c1e21;
  }

  .category-eye:has(> #toggleEyeBtn:checked) ~ #categoryPreview:not([hidden]) {
    display: flex;
  }

  #categoryPreview::before,
  #categoryPreview > span::before {
    content: "•";
    -webkit-text-security: disc;
    visibility: hidden;
    flex: none;
  }

  #categoryPreview::before {
    content: attr(data-prefix);
    margin-left: var(--scroll-offset, 0px);
  }

  #categoryPreview > span {
    display: grid;
    position: relative;
    flex: none;
    background: #fff;
  }

  #categoryPreview > span::before,
  #categoryPreview > span > span {
    grid-area: 1 / 1;
    text-align: center;
  }

  /* The preview can be wider than one dot. Put the caret after the glyph. */
  #categoryInput:focus:has(~ .category-eye > #toggleEyeBtn:checked):has(~ #categoryPreview:not([hidden])) {
    caret-color: transparent;
  }

  #categoryInput:focus ~ #categoryPreview > span::after {
    content: "";
    position: absolute;
    inset: 0 auto 0 100%;
    border-left: 1px solid currentColor;
  }

  .input-box label {
    position: absolute;
    left: 16px;
    top: 50%;
    transform: translateY(-50%);
    font-size: 16px;
    line-height: 20px;
    color: #65676b;
    pointer-events: none;
    transition: top 0.15s ease, transform 0.15s ease, font-size 0.15s ease;
  }

  .input-box input:focus + label,
  .input-box input:not(:placeholder-shown) + label {
    top: calc(10px - var(--half-trim));
    transform: translateY(0);
    font-size: 12px;
    line-height: 16px;
    color: #65676b;
  }

  #moviesInput {
    padding-right: 16px;
  }

  #moviesInput + label {
    max-width: calc(100% - 32px);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  /* The reference has a 143px inner height and a 68.5px eye-centre inset.
     Scale the square tap target and its drawing from the field height. */
  .category-eye {
    position: absolute;
    top: 50%;
    right: 0;
    height: 76%;
    aspect-ratio: 1;
    transform: translate(-13%, -50%);
    z-index: 1;
    border-radius: 50%;
    color: #68696b;
    visibility: hidden;
  }

  .input-box:focus-within .category-eye,
  #categoryInput:not(:placeholder-shown) ~ .category-eye {
    visibility: visible;
  }

  .category-eye #toggleEyeBtn {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    padding: 0;
    display: block !important;
    visibility: inherit !important;
    opacity: 0 !important;
    pointer-events: auto;
    cursor: pointer;
    touch-action: manipulation;
    -webkit-tap-highlight-color: transparent;
  }

  .category-eye:has(:focus-visible) {
    outline: 2px solid #0064e0;
    outline-offset: -2px;
  }

  .category-eye:active {
    background-color: rgba(0, 0, 0, 0.1);
  }

  .category-eye svg {
    position: absolute;
    inset: 22%;
    width: 56%;
    height: 56%;
    pointer-events: none;
  }

  #toggleEyeBtn:checked ~ #eyeIcon,
  #toggleEyeBtn:not(:checked) ~ #eyeOffIcon {
    display: none !important;
  }

  #toggleEyeBtn:checked ~ #eyeOffIcon,
  #toggleEyeBtn:not(:checked) ~ #eyeIcon {
    display: block !important;
  }

  .search-btn {
    height: calc(46px * var(--height-scale));
    background-color: #0064e0;
    color: #ffffff;
    border: none;
    border-radius: 9999px;
    font-size: 16px;
    font-weight: 500;
    line-height: 20px;
    cursor: pointer;
    transition: background-color 0.15s ease, transform 0.1s ease;
    -webkit-tap-highlight-color: transparent;
  }

  .search-btn:disabled {
    cursor: default;
  }

  .search-btn:enabled:hover {
    background-color: #0055bf;
  }

  .search-btn:enabled:active {
    background-color: #004aa6;
    transform: scale(0.99);
  }
</style>
</head>
<body>

<form class="form-wrapper" novalidate onsubmit="return false;">
  <div class="input-box">
    <input type="text" id="moviesInput" minlength="6" maxlength="100" required placeholder=" " autocomplete="off" oninput="const movie = this.value;">
    <label for="moviesInput">Movies Series and Episodes</label>
  </div>

  <div class="input-box">
    <input type="text" id="categoryInput" minlength="6" maxlength="100" required placeholder=" " autocomplete="off" oninput="const category = this.value;">
    <label for="categoryInput">Cetogery</label>
    <span class="category-eye">
      <input type="checkbox" id="toggleEyeBtn" aria-label="Hide category" aria-controls="categoryInput" autocomplete="off">
      <svg id="eyeIcon" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round">
        <path d="M2 12C5.5 8.8 7.25 6 12 6S18.5 8.8 22 12C18.5 15.2 16.75 18 12 18S5.5 15.2 2 12Z"/>
        <circle cx="12" cy="12" r="3"/>
      </svg>
      <svg id="eyeOffIcon" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round">
        <defs>
          <clipPath id="categoryEyeCut">
            <path d="M0 0H24L0 24Z M24 4.2V24H4.2Z" fill="black" stroke="none"/>
          </clipPath>
        </defs>
        <g clip-path="url(#categoryEyeCut)">
          <path d="M2 12C5.5 8.8 7.25 6 12 6S18.5 8.8 22 12C18.5 15.2 16.75 18 12 18S5.5 15.2 2 12Z"/>
          <circle cx="12" cy="12" r="3"/>
        </g>
        <path d="M3 21L21 3" stroke-linecap="round"/>
      </svg>
    </span>
    <span id="categoryPreview" aria-hidden="true" hidden><span><span></span></span></span>
  </div>

  <button type="button" disabled class="search-btn">Search</button>
</form>

<script>
  const categoryInput = document.getElementById('categoryInput');
  const toggleEyeBtn = document.getElementById('toggleEyeBtn');

  (function () {
    function keepTyping(event) {
      if (event.button === 0 && document.activeElement === categoryInput) {
        event.preventDefault();
      }
    }
    toggleEyeBtn.addEventListener("pointerdown", keepTyping);
    toggleEyeBtn.addEventListener("mousedown", keepTyping);

    // Let older browsers lay out their own dots instead of drawing an overlay.
    if (!CSS.supports("-webkit-text-security", "disc") || !CSS.supports("selector(:has(*))")) {
      toggleEyeBtn.addEventListener("change", () => {
        const { selectionStart, selectionEnd, selectionDirection } = categoryInput;
        categoryInput.type = toggleEyeBtn.checked ? "password" : "text";
        categoryInput.setSelectionRange(selectionStart, selectionEnd, selectionDirection);
      });
    }

    // Standalone form. The embedded form gets this timer from movie-controls.js.
    const preview = document.getElementById('categoryPreview');
    const glyph = preview.firstElementChild.firstElementChild;
    const letters = typeof Intl.Segmenter === 'function'
      ? new Intl.Segmenter(undefined, { granularity: 'grapheme' }) : null;
    let previewTimer;

    function clearPreview() {
      clearTimeout(previewTimer);
      preview.hidden = true;
      glyph.textContent = '';
      preview.removeAttribute('data-prefix');
    }

    function alignPreview() {
      if (!preview.hidden) preview.style.setProperty('--scroll-offset', -categoryInput.scrollLeft + 'px');
    }

    categoryInput.addEventListener('input', (event) => {
      clearPreview();
      if (!toggleEyeBtn.checked || !event.data ||
          !['insertText', 'insertCompositionText', 'insertFromComposition'].includes(event.inputType)) return;
      const before = categoryInput.value.slice(0, categoryInput.selectionStart);
      if (!before.endsWith(event.data)) return;
      const chars = letters ? Array.from(letters.segment(before), unit => unit.segment) : Array.from(before);
      glyph.textContent = chars.pop();
      preview.dataset.prefix = '•'.repeat(chars.length);
      preview.hidden = false;
      alignPreview();
      previewTimer = setTimeout(clearPreview, 1000);
    });
    toggleEyeBtn.addEventListener('change', clearPreview);
    categoryInput.addEventListener('blur', clearPreview);
    categoryInput.addEventListener('scroll', alignPreview);
    document.addEventListener('visibilitychange', clearPreview);

    // Standalone form only. In the web preview, the image frame moves instead.
    const panel = categoryInput.closest(".form-wrapper");
    const moviesInput = document.getElementById("moviesInput");
    const action = panel.querySelector(".search-btn");
    const fields = [moviesInput, categoryInput];

    const firstEmpty = () => fields.find(field => !field.value.trim());
    action.addEventListener("click", () => {
      firstEmpty()?.focus({ preventScroll: true });
    });

    function syncButton() {
      action.disabled = !firstEmpty() && !fields.every(field =>
        field.value.trim().length >= field.minLength && field.value.length <= field.maxLength
      );
    }

    for (const field of fields) {
      for (const name of ["input", "change", "compositionend", "focus"]) {
        field.addEventListener(name, syncButton);
      }
    }
    window.addEventListener("pageshow", syncButton);
    panel.addEventListener("reset", () => {
      action.disabled = false;
      requestAnimationFrame(syncButton);
    });
    syncButton();

    let layoutWidth, layoutTop;
    let offsetY = 0;

    function alignPanel() {
      // Keep the image-relative offset across keyboard resize and dismissal.
      // A width change starts a new layout, for example after rotation.
      const top = panel.getBoundingClientRect().top + window.scrollY - offsetY;
      if (layoutWidth !== window.innerWidth) {
        layoutWidth = window.innerWidth;
        layoutTop = top;
      }
      offsetY = layoutTop - top - 25;
      panel.style.translate = "0 " + offsetY + "px";
    }

    alignPanel();
    window.addEventListener("resize", alignPanel);
    window.visualViewport?.addEventListener("resize", alignPanel);
  })();
</script>

</body>
</html>


window.__COLLAB_SOURCES__ = window.__COLLAB_SOURCES__ || { A: {}, B: {}, C: {} };

export function setCollabInput(game, movie, category) {
  window.__ACTIVE_COLLAB_GAME__ = game;
  window.__COLLAB_SOURCES__[game] = {
    movie: String(movie ?? '').trim(),
    category: String(category ?? '').trim(),
  };
}
