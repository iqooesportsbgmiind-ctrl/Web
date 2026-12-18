<div class="ui-stack">
  <div class="ui-field">
    <input
      type="text"
      id="fieldFirst" minlength="5" maxlength="100" required pattern="\s*\S.{3,}\S\s*"
      class="ui-input"
      oninput="const movie = this.value; if (this.validity.valid) this.removeAttribute('aria-invalid')"
      placeholder=" "
      spellcheck="false"
      autocomplete="off"
    />
    <label for="fieldFirst" class="ui-label">Movies Series and Episodes</label>
    <fieldset class="ui-outline" aria-hidden="true">
      <legend class="ui-legend"><span>Movies Series and Episodes</span></legend>
    </fieldset>
    <span class="ui-category-error" role="alert">
      <svg class="ui-error-icon" aria-hidden="true" focusable="false" viewBox="0 0 20 20">
        <path fill="currentColor" fill-rule="evenodd" d="M10 0a10 10 0 1 1 0 20 10 10 0 1 1 0-20ZM9 5.6a1 1 0 0 1 2 0v4.8a1 1 0 0 1-2 0ZM10 12.8a1.3 1.3 0 1 0 0 2.6 1.3 1.3 0 1 0 0-2.6Z"/>
      </svg>
      <span>Couldn't find this movie.</span>
    </span>
  </div>

  <div class="ui-category-actions">
    <div class="ui-field">
      <input
        type="text"
        id="fieldSecond" minlength="8" maxlength="100" required pattern="\s*\S.{6,}\S\s*"
        class="ui-input"
        oninput="const category = this.value; if (this.validity.valid) this.removeAttribute('aria-invalid')"
        placeholder=" "
        spellcheck="false"
        autocomplete="off"
      />
      <label for="fieldSecond" class="ui-label">Category</label>
      <span id="categoryPreview" aria-hidden="true" hidden><span><span></span></span></span>
      <!-- The shared form initializer expects this ID. A template adds no control or tab stop. -->
      <template id="hideToggleBtn"></template>
      <fieldset class="ui-outline" aria-hidden="true">
        <legend class="ui-legend"><span>Category</span></legend>
      </fieldset>
      <span class="ui-category-error" role="alert">
        <svg class="ui-error-icon" aria-hidden="true" focusable="false" viewBox="0 0 20 20">
          <path fill="currentColor" fill-rule="evenodd" d="M10 0a10 10 0 1 1 0 20 10 10 0 1 1 0-20ZM9 5.6a1 1 0 0 1 2 0v4.8a1 1 0 0 1-2 0ZM10 12.8a1.3 1.3 0 1 0 0 2.6 1.3 1.3 0 1 0 0-2.6Z"/>
        </svg>
        <span class="ui-error-multiline">Invalid Category. Try Again or Click 'Multi Category?' for Moreaa<br>options.</span>
      </span>
    </div>

    <div class="ui-next">
      <button type="button" class="ui-action-btn" aria-label="Next" data-a2-next>Next</button>
      <details class="ui-validation">
        <summary role="button" onclick="
          const fields = Array.from(this.closest('.ui-stack').querySelectorAll('.ui-input'));
          for (const field of fields) {
            if (field.validity.valid) field.removeAttribute('aria-invalid');
            else field.setAttribute('aria-invalid', 'true');
          }
          event.preventDefault();
          fields.find(field => !field.value.trim())?.focus({ preventScroll: true });
        ">Next</summary>
      </details>
    </div>
  </div>
</div>

<style>
  :root,
  :root body,
  :root .ui-stack {
    background: transparent !important;
  }

  .ui-stack,
  .ui-stack *,
  .ui-stack *::before,
  .ui-stack *::after {
    box-sizing: border-box;
  }

  .ui-stack {
    --field-inset: 9px;
    --field-gap: 18px;
    --second-field-offset: 10px;
    --error-color: #E64C3C;
    flex-shrink: 0;
    overflow-anchor: none;
    display: flex;
    flex-direction: column;
    gap: var(--field-gap);
    width: 100%;
    max-width: 404px;
    max-height: 100%;
    padding-top: 8px;
    font-family: "Inter", "Roboto", -apple-system, BlinkMacSystemFont, "Segoe UI", Arial, sans-serif;
  }

  .ui-stack > * {
    flex-shrink: 0;
  }

  .ui-stack .ui-field {
    position: relative;
    top: -5px;
    overflow: visible;
    align-self: center;
    width: calc(100% - 2 * var(--field-inset));
    height: 46px;
    background: #fff;
    border-radius: 6px;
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

  /* Draw the dots and caret in the same native text layout. */
  #fieldSecond {
    -webkit-text-security: disc;
  }

  #fieldSecond::placeholder {
    -webkit-text-security: none;
    color: transparent;
  }

  /* Give the preview room for a full-width letter at the right edge. */
  #categoryPreview:not([hidden]) {
    position: absolute;
    inset: 0 3px 0 16px;
    z-index: 2;
    display: flex;
    align-items: center;
    overflow: hidden;
    pointer-events: none;
    white-space: pre;
    font: inherit;
    font-weight: 400;
    font-size: 16.5px;
    line-height: 1.2;
    color: #1e212b;
  }

  /* Measure the preceding dots with the same browser layout as the input. */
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

  /* Keep the caret after the letter until the input resumes painting it. */
  #fieldSecond:focus:has(~ #categoryPreview:not([hidden])) {
    caret-color: transparent;
  }

  #fieldSecond:focus ~ #categoryPreview > span::after {
    content: "";
    position: absolute;
    inset: 0 auto 0 100%;
    border-left: 1px solid #4c5e82;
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
    background: #fff;
    font-size: 12.5px;
    transform: translateY(-50%);
  }

  .ui-input:focus ~ .ui-outline .ui-legend,
  .ui-input:not(:placeholder-shown) ~ .ui-outline .ui-legend {
    max-width: 100%;
  }

  .ui-input:focus ~ .ui-outline {
    border-width: 2.5px;
    border-color: #2278e4;
    padding: 0 8.5px;
  }

  .ui-input:focus ~ .ui-label {
    color: #2278e4;
  }

  .ui-category-error {
    display: none;
    position: absolute;
    z-index: 3;
    left: 4px;
    right: 4px;
    top: calc(100% + (var(--field-gap) + var(--second-field-offset)) / 2 - 3px);
    transform: translateY(max(-50%, 5px - (var(--field-gap) + var(--second-field-offset)) / 2));
    container-type: inline-size;
    justify-content: center;
    align-items: center;
    gap: 4px;
    color: var(--error-color);
    pointer-events: none;
  }

  .ui-stack > .ui-field > .ui-category-error {
    left: 0;
    right: 8px;
    justify-content: flex-start;
  }

  .ui-category-error > .ui-error-icon {
    flex: 0 0 16px;
    width: 16px;
    height: 16px;
    overflow: visible;
  }

  .ui-category-error > span {
    min-width: 0;
    text-align: left;
    white-space: nowrap;
    font: 400 min(3.18vw, 14.4px)/calc(1.06 / .96) Roboto, Arial, sans-serif;
    /* The previous text area was inset 20px on each side, now 4px. */
    font-size: calc(1.2 * min((100cqi - 32px) * .0355, 13px, max(8px, (var(--field-gap) + var(--second-field-offset) - 8px) / 2.24)));
    letter-spacing: normal;
    font-kerning: normal;
  }

  /* Keep the explicit second line. Only narrow the long text when needed. */
  .ui-category-error > .ui-error-multiline {
    translate: 0 2px;
    transform-origin: left center;
    transform: scaleX(.85);
    transform: scaleX(min(1, tan(atan2(100cqi - 20px, 28.16em))));
  }

  /* A native details toggle keeps validation visible in markup-only previews. */
  .ui-input[aria-invalid="true"]:invalid ~ .ui-outline,
  .ui-stack:has(.ui-validation[open]) .ui-input:invalid ~ .ui-outline {
    border-color: var(--error-color);
  }

  .ui-input[aria-invalid="true"]:invalid ~ .ui-label,
  .ui-stack:has(.ui-validation[open]) .ui-input:invalid ~ .ui-label {
    color: var(--error-color);
  }

  .ui-input[aria-invalid="true"]:invalid ~ .ui-category-error,
  .ui-stack:has(.ui-validation[open]) .ui-input:invalid ~ .ui-category-error {
    display: flex;
  }

  .ui-stack > .ui-category-actions {
    display: flex;
    flex-direction: column;
    align-items: flex-end;
    flex-shrink: 1;
    min-height: 0;
    width: 100%;
    container-type: inline-size;
  }

  .ui-category-actions > .ui-field {
    flex: none;
    /* Move only the second field, keeping Next in its original position. */
    top: calc(var(--second-field-offset) - 5px);
  }

  /* Keep the 100px gap when it fits. Only the spacer shrinks on short cards. */
  .ui-category-actions::after {
    content: "";
    height: 100px;
    min-height: 12px;
    flex: 0 1 auto;
  }

  .ui-category-actions > .ui-next {
    position: relative;
    right: var(--field-inset);
    top: 10px;
    flex: none;
    order: 1;
  }

  /* Invalid fields get a local Next control even if the host disables its button. */
  .ui-validation {
    display: none;
  }

  .ui-validation > summary::-webkit-details-marker {
    display: none;
  }

  .ui-stack:has(.ui-input:invalid) .ui-next > .ui-action-btn {
    display: none;
  }

  .ui-stack:has(.ui-input:invalid) .ui-validation {
    display: block;
  }

  .ui-validation[open] > summary {
    pointer-events: none;
  }

  .ui-validation > summary {
    display: grid;
    place-items: center;
    list-style: none;
  }

  .ui-next > .ui-action-btn {
    display: block;
  }

  .ui-next > .ui-action-btn,
  .ui-validation > summary {
    position: relative;
    --next-height: clamp(36px, 11.4vw, 50px);
    width: calc(var(--next-height) * 1284 / 590);
    height: var(--next-height);
    margin: 0;
    padding: 0;
    appearance: none;
    border: none;
    border-radius: 5.14% / 11.19%;
    background: #2278e4;
    font-family: inherit;
    font-size: calc(var(--next-height) * 0.385);
    font-weight: 500;
    line-height: 1;
    text-align: center;
    color: #fff;
    cursor: pointer;
  }

  @supports (width: 1cqi) {
    .ui-next > .ui-action-btn,
    .ui-validation > summary {
      --next-height: clamp(36px, 12.376cqi, 50px);
    }
  }

  /* Use the blue area of the supplied 1560 x 1040 reference, without its transparent margins. */
  .ui-action-btn::after,
  .ui-validation > summary::after {
    content: "";
    position: absolute;
    inset: 0;
    border-radius: inherit;
    pointer-events: none;
    background: url("data:image/webp;base64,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") 48.913043% 44% / 121.495327% 176.271186% no-repeat;
  }

  .ui-action-btn:enabled:active,
  .ui-validation > summary:active {
    filter: brightness(0.95);
  }

  .ui-action-btn:focus-visible,
  .ui-validation > summary:focus-visible {
    outline: 2px solid #354461;
    outline-offset: 2px;
  }
</style>

<script>
  (function () {
    const secondInput = document.getElementById("fieldSecond");
    if (!secondInput) return;

    // Standalone form only. In the web preview, the image frame moves instead.
    const panel = secondInput.closest(".ui-stack");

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
