<div class="ui-stack">
  <div class="ui-field">
    <input
      type="text"
      id="fieldFirst"
      class="ui-input"
      placeholder=" "
      spellcheck="false"
      autocomplete="off"
    />
    <label for="fieldFirst" class="ui-label">Movies Series and Episodes</label>
    <fieldset class="ui-outline" aria-hidden="true">
      <legend class="ui-legend"><span>Movies Series and Episodes</span></legend>
    </fieldset>
  </div>

  <div class="ui-field">
    <input
      type="text"
      id="fieldSecond"
      class="ui-input ui-input-with-btn"
      placeholder=" "
      spellcheck="false"
      autocomplete="off"
    />
    <label for="fieldSecond" class="ui-label">Category</label>
    <button
      type="button"
      id="hideToggleBtn"
      class="ui-toggle-btn"
      aria-pressed="false"
    >
      Hide
    </button>
    <fieldset class="ui-outline" aria-hidden="true">
      <legend class="ui-legend"><span>Category</span></legend>
    </fieldset>
  </div>

  <button type="button" class="ui-action-btn">Search</button>
</div>

<style>
  /* Optional: page ka background video jaisa light tint rakhna ho toh uncomment karein
  body {
    background-color: #f3f5fb;
  }
  */

  .ui-stack,
  .ui-stack *,
  .ui-stack *::before,
  .ui-stack *::after {
    box-sizing: border-box;
  }

  .ui-stack {
    flex-shrink: 0;
    overflow-anchor: none;
    display: flex;
    flex-direction: column;
    gap: 18px;
    width: 100%;
    max-width: 404px;
    padding-top: 8px;
    font-family: "Inter", "Roboto", -apple-system, BlinkMacSystemFont, "Segoe UI", Arial, sans-serif;
  }

  .ui-stack > * {
    flex-shrink: 0;
  }

  .ui-field {
    position: relative;
    width: 100%;
    height: 56px;
  }

  .ui-input {
    position: relative;
    z-index: 1;
    width: 100%;
    height: 100%;
    margin: 0;
    padding: 0 16px;
    border: none;
    outline: none;
    background: transparent;
    font-family: inherit;
    font-size: 16.5px;
    font-weight: 400;
    line-height: 1.2;
    color: #1e212b;
    caret-color: #4c5e82;
  }

  .ui-input-with-btn {
    padding-right: 68px;
  }

  #fieldSecond.is-masked:not(:placeholder-shown) {
    -webkit-text-security: disc;
    letter-spacing: 0.03em;
  }

  #fieldSecond::placeholder {
    color: transparent;
  }

  @supports not (-webkit-text-security: disc) {
    #fieldSecond.is-masked:not(:placeholder-shown) {
      color: transparent;
    }

    .ui-stack [data-category-dots]::after {
      content: attr(data-category-dots);
      position: absolute;
      inset: 0 68px 0 16px;
      display: flex;
      align-items: center;
      overflow: hidden;
      pointer-events: none;
      font-size: 16.5px;
      color: #1e212b;
    }
  }

  .ui-label {
    position: absolute;
    left: 16px;
    top: 50%;
    z-index: 2;
    max-width: calc(100% - 32px);
    overflow: hidden;
    text-overflow: ellipsis;
    transform: translateY(-50%);
    font-family: inherit;
    font-size: 16.5px;
    font-weight: 400;
    line-height: 1;
    color: #555963;
    white-space: nowrap;
    pointer-events: none;
    transition:
      top 160ms ease,
      transform 160ms ease,
      font-size 160ms ease,
      color 160ms ease;
  }

  .ui-label[for="fieldSecond"] {
    line-height: 1.5;
  }

  .ui-outline {
    position: absolute;
    top: -6px;
    right: 0;
    bottom: 0;
    left: 0;
    min-width: 0;
    margin: 0;
    padding: 0 10px;
    border: 1px solid #5f636b;
    border-radius: 6px;
    background: transparent;
    pointer-events: none;
  }

  .ui-legend {
    float: unset;
    display: block;
    width: auto;
    max-width: 0.01px;
    height: 12px;
    margin: 0;
    padding: 0;
    font-family: inherit;
    font-size: 12.5px;
    font-weight: 400;
    line-height: 12px;
    white-space: nowrap;
    visibility: hidden;
    overflow: hidden;
    transition: max-width 0ms;
  }

  .ui-legend > span {
    display: inline-block;
    padding: 0 5px;
  }

  .ui-input:focus ~ .ui-label,
  .ui-input:not(:placeholder-shown) ~ .ui-label {
    top: 0;
    font-size: 12.5px;
    transform: translateY(-50%);
  }

  .ui-input:focus ~ .ui-outline .ui-legend,
  .ui-input:not(:placeholder-shown) ~ .ui-outline .ui-legend {
    max-width: 100%;
  }

  .ui-input:focus ~ .ui-outline {
    border-width: 2.5px;
    border-color: #4c5e82;
    padding: 0 8.5px;
  }

  .ui-input:focus ~ .ui-label {
    color: #4c5e82;
  }

  .ui-toggle-btn {
    position: absolute;
    right: 10px;
    top: 50%;
    z-index: 3;
    transform: translateY(-50%);
    padding: 6px 9px;
    border: none;
    border-radius: 4px;
    background: transparent;
    font-family: inherit;
    font-size: 14px;
    font-weight: 500;
    line-height: 1;
    color: #4c5e82;
    cursor: pointer;
  }

  .ui-toggle-btn:hover {
    background-color: rgba(76, 94, 130, 0.08);
  }

  .ui-toggle-btn:focus-visible {
    outline: 2px solid #4c5e82;
    outline-offset: 1px;
  }

  .ui-action-btn {
    width: 100%;
    height: 50px;
    margin: 0;
    padding: 0 20px;
    border: none;
    border-radius: 6px;
    background-color: #4c5e82;
    font-family: inherit;
    font-size: 16px;
    font-weight: 500;
    color: #ffffff;
    cursor: pointer;
  }

  .ui-action-btn:hover {
    background-color: #3f5070;
  }

  .ui-action-btn:active {
    background-color: #354461;
  }

  .ui-action-btn:focus-visible {
    outline: 2px solid #354461;
    outline-offset: 2px;
  }
</style>

<script>
  (function () {
    const secondInput = document.getElementById("fieldSecond");
    const toggleBtn = document.getElementById("hideToggleBtn");
    if (!secondInput || !toggleBtn) return;

    const nativeMask = CSS.supports("-webkit-text-security", "disc");

    function setMasked(requested) {
      const masked = requested && secondInput.value.trim().length > 0;
      secondInput.classList.toggle("is-masked", masked);
      toggleBtn.setAttribute("aria-pressed", String(masked));
      toggleBtn.textContent = masked ? "Show" : "Hide";

      if (!nativeMask) {
        const field = secondInput.parentElement;
        if (masked) field.dataset.categoryDots = "•".repeat(Array.from(secondInput.value).length);
        else delete field.dataset.categoryDots;
      }
    }

    secondInput.addEventListener("input", () => {
      if (!secondInput.classList.contains("is-masked")) return;
      if (!nativeMask || !secondInput.value.trim()) setMasked(true);
    });
    toggleBtn.addEventListener("mousedown", (event) => event.preventDefault());
    toggleBtn.addEventListener("click", () => {
      setMasked(!secondInput.classList.contains("is-masked"));
    });

    // Keep the form at its original offset in the layout while the keyboard is open.
    // offsetTop excludes scrolling and our own translation.
    const panel = secondInput.closest(".ui-stack");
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
