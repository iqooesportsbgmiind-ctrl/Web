<div class="ui-wrap">
  <div class="ui-field">
    <input
      type="text"
      id="topBar" minlength="5" maxlength="100" required oninput="const movie = this.value;"
      class="ui-input"
      placeholder=" "
    />
    <label for="topBar" class="ui-label">Movies Series and Episodes</label>
  </div>

  <div class="ui-field">
    <input
      type="text"
      id="fieldSecond" minlength="10" maxlength="100" required oninput="const category = this.value;"
      class="ui-input ui-input-with-toggle"
      placeholder=" "
    />
    <label for="fieldSecond" class="ui-label">Category</label>
    <input
      type="checkbox"
      id="visibilityToggle"
      class="ui-eye-control"
      aria-controls="fieldSecond"
      aria-labelledby="categoryPrivacyName"
      autocomplete="off"
    />
    <span class="ui-eye" aria-hidden="true">
      <svg width="23" height="23" viewBox="0 0 24 24" fill="none"
           stroke="currentColor" stroke-width="2" stroke-linejoin="round">
        <g class="ui-eye-open">
          <path d="M2 12C3.9 7.7 7.2 4 12 4s8.1 3.7 10 8c-1.9 4.3-5.2 8-10 8S3.9 16.3 2 12Z" />
          <circle cx="12" cy="12" r="3" />
        </g>
        <g class="ui-eye-slash">
          <path d="M6.17 17.83C4.38 16.35 3 14.26 2 12C3.9 7.7 7.2 4 12 4c2.28 0 4.22.83 5.83 2.17
                   M20 8.5c.79 1.07 1.45 2.26 2 3.5-1.9 4.3-5.2 8-10 8-1.07 0-2.06-.18-3-.52
                   M9.88 14.12a3 3 0 0 1 4.24-4.24" />
          <path d="M2 22 22 2" stroke-width="2.1" />
        </g>
      </svg>
    </span>
    <span id="categoryPrivacyName" hidden>Hide category</span>
    <span class="ui-preview-bounds" aria-hidden="true">
      <span id="categoryPreview" hidden><span><span></span></span></span>
    </span>
  </div>

  <button type="button" disabled id="mainBtn" class="ui-btn">
    Search
  </button>
</div>

<style>
  :root,
  :root body,
  :root .ui-wrap {
    background: transparent !important;
  }

  .ui-wrap {
    flex-shrink: 0;
    container-type: inline-size;
    --width-cut: 12px;
    --height-scale: calc(348 / 360);
    overflow-anchor: none;
    --bar-height: 58px;
    --bar-radius: 6px;
    --btn-height: 52px;
    --btn-radius: 9999px; /* Video me pill hai; rectangular corners ke liye 6px kar dena */
    --idle-border: #b0b0b0;
    --focus-blue: #009ee3;
    --idle-label: #767676;
    --ink: #000000;
    --btn-idle-bg: #dadada;
    --btn-idle-text: #707070;
    --btn-active-bg: #000000;
    --btn-active-text: #ffffff;

    width: 100%;
    max-width: 400px;
    padding: 16px 20px;
    margin: 0 auto;
    box-sizing: border-box;
    font-family: Roboto, system-ui, -apple-system, sans-serif;
    display: flex;
    flex-direction: column;
  }

  .ui-wrap > * {
    flex-shrink: 0;
  }

  .ui-wrap > .ui-field,
  .ui-wrap > .ui-btn {
    align-self: center;
    width: calc(100% - var(--width-cut));
  }

  /* New width / original width, using the form's actual content width.
     tan(atan2(a, b)) also works where CSS cannot divide two lengths. */
  @supports (height: calc(1px * tan(atan2(1px, 1cqi)))) {
    .ui-wrap > .ui-field,
    .ui-wrap > .ui-btn {
      --height-scale: tan(atan2(calc(100cqi - var(--width-cut)), 100cqi));
    }
  }

  .ui-field {
    position: relative;
    --half-trim: calc(var(--bar-height) * (1 - var(--height-scale)) / 2);
    --text-top: calc(24px - var(--half-trim));
    --text-bottom: calc(8px - var(--half-trim));
    margin-bottom: 14px;
  }

  .ui-field:last-of-type {
    margin-bottom: 24px;
  }

  .ui-input {
    width: 100%;
    height: calc(var(--bar-height) * var(--height-scale));
    box-sizing: border-box;
    padding: var(--text-top) 14px var(--text-bottom);
    font-family: inherit;
    font-size: 16px;
    font-weight: 400;
    line-height: 1.25;
    color: var(--ink);
    caret-color: var(--ink);
    background: #ffffff;
    border: 1.5px solid var(--idle-border);
    border-radius: var(--bar-radius);
    outline: none;
    transition: border-color 0.15s ease, box-shadow 0.15s ease;
  }

  .ui-input-with-toggle {
    padding-right: 68px;
  }

  /* Use the checkbox state even before the first character or after clearing. */
  .ui-wrap #fieldSecond:has(~ .ui-eye-control:checked) {
    -webkit-text-security: disc;
  }

  .ui-wrap #fieldSecond:has(~ .ui-eye-control:checked),
  #categoryPreview {
    font: 400 16.5px/1.2 "Inter", "Roboto", -apple-system, BlinkMacSystemFont, "Segoe UI", Arial, sans-serif;
  }

  #fieldSecond::placeholder {
    -webkit-text-security: none;
    color: transparent;
  }

  /* The input itself paints the dots and caret, never a second canvas. */
  .ui-wrap #fieldSecond.category-hidden {
    color: var(--ink) !important;
    -webkit-text-fill-color: currentColor;
    font-kerning: auto;
    font-variant-ligatures: normal;
  }

  .ui-wrap #fieldSecond ~ .category-dots {
    display: none !important;
  }

  .ui-preview-bounds {
    display: none;
    pointer-events: none;
    position: absolute;
    inset: 0;
    border: 1.5px solid transparent;
    z-index: 1;
  }

  .ui-eye-control:checked ~ .ui-preview-bounds {
    display: block;
  }

  /* Leave 16px of extra room for wide letters at the end of a scrolled field. */
  #categoryPreview:not([hidden]) {
    position: absolute;
    inset: var(--text-top) 52px var(--text-bottom) 14px;
    display: flex;
    align-items: center;
    overflow: hidden;
    white-space: pre;
    color: var(--ink);
  }

  @media (max-height: 200px) {
    #categoryPreview:not([hidden]) {
      top: 15px;
      bottom: 0;
    }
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

  /* A narrow letter covers one dot. Wide letters keep their natural width. */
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

  /* Keep dot measurements separate from the regular input font. */
  #categoryPreview > span > span {
    font: 400 16px/1.25 Roboto, system-ui, -apple-system, sans-serif;
  }

  /* Keep the caret after the letter until the input resumes painting it. */
  #fieldSecond:focus:has(~ .ui-eye-control:checked):has(~ .ui-preview-bounds #categoryPreview:not([hidden])) {
    caret-color: transparent;
  }

  #fieldSecond:focus ~ .ui-preview-bounds #categoryPreview > span::after {
    content: "";
    position: absolute;
    inset: 0 auto 0 100%;
    border-left: 1px solid var(--ink);
  }

  .ui-input:focus {
    border-color: var(--focus-blue);
    box-shadow: inset 0 0 0 0.5px var(--focus-blue);
  }

  .ui-label {
    position: absolute;
    left: 14px;
    top: 50%;
    transform: translateY(-50%);
    font-size: 16px;
    font-weight: 400;
    line-height: 1.2;
    color: var(--idle-label);
    pointer-events: none;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    max-width: calc(100% - 28px);
    transition: top 0.15s ease, transform 0.15s ease, font-size 0.15s ease, color 0.15s ease;
  }

  .ui-input-with-toggle + .ui-label {
    max-width: calc(100% - 80px);
  }

  .ui-input:focus + .ui-label,
  .ui-input:not(:placeholder-shown) + .ui-label {
    top: calc(9px - var(--half-trim));
    transform: translateY(0);
    font-size: 12px;
  }

  .ui-input:focus + .ui-label {
    color: var(--focus-blue);
  }

  .ui-eye-control,
  .ui-eye {
    position: absolute;
    right: 8px;
    top: 50%;
    transform: translateY(-50%);
    width: 44px;
    height: min(44px, 100%);
    margin: 0;
    border-radius: 50%;
  }

  .ui-eye-control {
    z-index: 3;
    cursor: pointer;
    opacity: 0;
    touch-action: manipulation;
    -webkit-tap-highlight-color: transparent;
  }

  .ui-eye {
    z-index: 2;
    display: grid;
    place-items: center;
    color: #111;
    pointer-events: none;
  }

  .ui-eye-control:checked + .ui-eye .ui-eye-open,
  .ui-eye-slash { display: none; }
  .ui-eye-control:checked + .ui-eye .ui-eye-slash { display: inline; }
  .ui-eye-control:active + .ui-eye { background: #f2f2f2; }
  .ui-eye-control:focus-visible + .ui-eye {
    outline: 2px solid var(--focus-blue);
    outline-offset: -2px;
  }

  .ui-btn {
    height: calc(var(--btn-height) * var(--height-scale));
    box-sizing: border-box;
    border: none;
    border-radius: var(--btn-radius);
    background: var(--btn-idle-bg);
    color: var(--btn-idle-text);
    font-family: inherit;
    font-size: 16px;
    font-weight: 500;
    cursor: default;
  }

  .ui-btn:enabled {
    background: var(--btn-active-bg);
    color: var(--btn-active-text);
    cursor: pointer;
  }
</style>

<script>
  const topBar = document.getElementById("topBar");
  const bottomBar = document.getElementById("fieldSecond");
  const visibilityToggle = document.getElementById("visibilityToggle");
  const mainBtn = document.getElementById("mainBtn");

  const fields = [topBar, bottomBar];

  function syncButton() {
    mainBtn.disabled = !fields.every(field =>
      field.value.trim().length >= field.minLength && field.value.length <= field.maxLength
    );
  }

  for (const field of fields) {
    for (const name of ["input", "change", "compositionend", "focus"]) {
      field.addEventListener(name, syncButton);
    }
  }
  window.addEventListener("pageshow", syncButton);
  syncButton();

  (function () {
    function keepFocus(event) {
      if (event.button === 0 && (document.activeElement === bottomBar || document.activeElement === topBar)) {
        event.preventDefault();
      }
    }

    visibilityToggle.addEventListener("pointerdown", keepFocus);
    visibilityToggle.addEventListener("mousedown", keepFocus);

    // Standalone form only. In the web preview, the image frame moves instead.
    const panel = bottomBar.closest(".ui-wrap");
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



window.__COLLAB_SOURCES__ = window.__COLLAB_SOURCES__ || { A: {}, B: {}, C: {} };

export function setCollabInput(game, movie, category) {
  window.__ACTIVE_COLLAB_GAME__ = game;
  window.__COLLAB_SOURCES__[game] = {
    movie: String(movie ?? '').trim(),
    category: String(category ?? '').trim(),
  };
}
