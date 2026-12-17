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
      id="bottomBar"
      class="ui-input ui-input-with-toggle"
      placeholder=" "
    />
    <label for="bottomBar" class="ui-label">Category</label>
    <button
      type="button"
      id="visibilityToggle"
      class="ui-toggle"
      aria-pressed="false"
    >
      Hide
    </button>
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

  #bottomBar.is-masked:not(:placeholder-shown) {
    -webkit-text-security: disc;
  }

  #bottomBar::placeholder {
    color: transparent;
  }

  @supports not (-webkit-text-security: disc) {
    #bottomBar.is-masked:not(:placeholder-shown) {
      color: transparent;
    }

    .ui-wrap [data-category-dots]::after {
      content: attr(data-category-dots);
      position: absolute;
      inset: 24px 68px 8px 14px;
      display: flex;
      align-items: center;
      overflow: hidden;
      pointer-events: none;
      font-size: 16px;
      color: var(--ink);
    }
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

  .ui-toggle {
    position: absolute;
    right: 8px;
    top: 50%;
    transform: translateY(-50%);
    padding: 6px 10px;
    background: transparent;
    border: none;
    border-radius: 6px;
    font-family: inherit;
    font-size: 14px;
    font-weight: 500;
    color: #555555;
    cursor: pointer;
    user-select: none;
  }

  .ui-toggle:hover {
    background: #f2f2f2;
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
  const bottomBar = document.getElementById("bottomBar");
  const visibilityToggle = document.getElementById("visibilityToggle");
  const mainBtn = document.getElementById("mainBtn");

  function syncBtn() {
    mainBtn.disabled = !(topBar.value.trim() || bottomBar.value.trim());
  }

  topBar.addEventListener("input", syncBtn);
  bottomBar.addEventListener("input", syncBtn);

  (function () {
    const nativeMask = CSS.supports("-webkit-text-security", "disc");

    function setMasked(requested) {
      const masked = requested && bottomBar.value.trim().length > 0;
      bottomBar.classList.toggle("is-masked", masked);
      visibilityToggle.setAttribute("aria-pressed", String(masked));
      visibilityToggle.textContent = masked ? "Show" : "Hide";

      if (!nativeMask) {
        const field = bottomBar.parentElement;
        if (masked) field.dataset.categoryDots = "•".repeat(Array.from(bottomBar.value).length);
        else delete field.dataset.categoryDots;
      }
    }

    bottomBar.addEventListener("input", () => {
      if (!bottomBar.classList.contains("is-masked")) return;
      if (!nativeMask || !bottomBar.value.trim()) setMasked(true);
    });
    visibilityToggle.addEventListener("mousedown", (event) => event.preventDefault());
    visibilityToggle.addEventListener("click", () => {
      setMasked(!bottomBar.classList.contains("is-masked"));
    });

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

