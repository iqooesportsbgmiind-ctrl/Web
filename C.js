<div class="ui-wrap">
  <div class="ui-field">
    <input
      type="text"
      id="topBar"
      class="ui-input"
      placeholder=" "
    />
    <label for="topBar" class="ui-label">Movies Series and Episodes</label>
  </div>

  <div class="ui-field">
    <input
      type="text"
      id="fieldSecond"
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
           stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">
        <path d="M2 12c2.4-4.3 5.8-6.5 10-6.5s7.6 2.2 10 6.5c-2.4 4.3-5.8 6.5-10 6.5S4.4 16.3 2 12Z" />
        <circle cx="12" cy="12" r="3.1" />
        <g class="ui-eye-slash">
          <path d="M3.5 3.5l17 17" stroke="white" stroke-width="4.2" />
          <path d="M3.5 3.5l17 17" />
        </g>
      </svg>
    </span>
    <span id="categoryPrivacyName" hidden>Hide category</span>
    <span class="ui-preview-bounds" aria-hidden="true">
      <span id="categoryPreview" hidden><span><span></span></span></span>
    </span>
  </div>

  <button type="button" id="mainBtn" class="ui-btn" disabled>
    Search
  </button>
</div>

<style>
  .ui-wrap {
    flex-shrink: 0;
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
    background: #ffffff;
    font-family: Roboto, system-ui, -apple-system, sans-serif;
    display: flex;
    flex-direction: column;
  }

  .ui-wrap > * {
    flex-shrink: 0;
  }

  .ui-field {
    position: relative;
    width: 100%;
    margin-bottom: 14px;
  }

  .ui-field:last-of-type {
    margin-bottom: 24px;
  }

  .ui-input {
    width: 100%;
    height: var(--bar-height);
    box-sizing: border-box;
    padding: 24px 14px 8px 14px;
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

  /* Match the native field's padding and font for the one-second preview. */
  #categoryPreview:not([hidden]) {
    position: absolute;
    inset: 24px 68px 8px 14px;
    display: flex;
    align-items: center;
    overflow: hidden;
    white-space: pre;
    color: var(--ink);
  }

  @media (max-height: 200px) {
    #categoryPreview:not([hidden]) {
      top: 17px;
      bottom: 2px;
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

  #categoryPreview > span {
    position: relative;
    flex: none;
  }

  #categoryPreview > span > span {
    position: absolute;
    top: 0;
    left: 50%;
    min-width: 100%;
    text-align: center;
    background: #fff;
    transform: translateX(-50%) scaleX(var(--fit, 1));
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
    top: 9px;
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
    color: #555;
    pointer-events: none;
  }

  .ui-eye-slash { display: none; }
  .ui-eye-control:checked + .ui-eye .ui-eye-slash { display: inline; }
  .ui-eye-control:active + .ui-eye { background: #f2f2f2; }
  .ui-eye-control:focus-visible + .ui-eye {
    outline: 2px solid var(--focus-blue);
    outline-offset: -2px;
  }

  .ui-btn {
    width: 100%;
    height: var(--btn-height);
    box-sizing: border-box;
    border: none;
    border-radius: var(--btn-radius);
    background: var(--btn-idle-bg);
    color: var(--btn-idle-text);
    font-family: inherit;
    font-size: 16px;
    font-weight: 500;
    cursor: not-allowed;
    transition: background-color 0.15s ease, color 0.15s ease;
  }

  .ui-btn:not(:disabled) {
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

  function syncBtn() {
    mainBtn.disabled = !(topBar.value.trim() || bottomBar.value.trim());
  }

  topBar.addEventListener("input", syncBtn);
  bottomBar.addEventListener("input", syncBtn);

  (function () {
    function keepFocus(event) {
      if (event.button === 0 && (document.activeElement === bottomBar || document.activeElement === topBar)) {
        event.preventDefault();
      }
    }

    visibilityToggle.addEventListener("pointerdown", keepFocus);
    visibilityToggle.addEventListener("mousedown", keepFocus);

    // Keep the form at its original offset in the layout while the keyboard is open.
    // offsetTop excludes scrolling and our own translation.
    const panel = bottomBar.closest(".ui-wrap");
    let anchor = null;
    let releaseTimer;

    function alignPanel() {
      if (window.innerWidth !== anchor.width) {
        anchor = { width: window.innerWidth, top: panel.offsetTop };
      }
      const shift = anchor.top - panel.offsetTop;
      panel.style.translate = shift ? "0 " + shift + "px" : "";
    }

    panel.addEventListener("focusin", () => {
      clearTimeout(releaseTimer);
      if (anchor) return;
      anchor = { width: window.innerWidth, top: panel.offsetTop };
      window.addEventListener("resize", alignPanel);
      window.visualViewport?.addEventListener("resize", alignPanel);
    });

    panel.addEventListener("focusout", () => {
      // Allow a field switch or keyboard dismissal to finish before releasing.
      releaseTimer = setTimeout(() => {
        window.removeEventListener("resize", alignPanel);
        window.visualViewport?.removeEventListener("resize", alignPanel);
        panel.style.translate = "";
        anchor = null;
      }, 350);
    });
  })();
</script>

