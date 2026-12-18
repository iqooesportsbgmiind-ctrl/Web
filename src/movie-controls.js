// Runs in an isolated movie-search frame. Sends validated selections to its parent.
(() => {
  const container = document.querySelector('.ui-stack, .form-wrapper, .ui-wrap');
  const [title, category] = container.querySelectorAll('input:not([type=checkbox])');
  const fields = [title, category];
  const action = container.querySelector('.ui-action-btn, .search-btn, #mainBtn');
  action.type = 'button';
  // Register popup taps in the allowed script because card markup is sanitized.
  const isA2Next = action.hasAttribute('data-a2-next');
  const isB2Search = action.classList.contains('search-btn');
  let popupSignal;
  if (isA2Next) popupSignal = 'movie:A2:next';
  else if (isB2Search) popupSignal = 'movie:B2:search';
  else if (action.id === 'mainBtn') popupSignal = 'movie:C2:open';

  if (popupSignal) {
    action.addEventListener('click', () => {
      if (!isA2Next) syncButton();
      if (action.disabled || !action.getClientRects().length) return;
      if (isB2Search && !validateSearch()) return;
      if (!fields.every(meetsRequirements) || firstEmpty()) {
        firstEmpty()?.focus({ preventScroll: true });
        return;
      }
      window.parent.postMessage({ type: popupSignal, movie: title.value.trim(), category: category.value.trim() }, '*');
    });
  }
  for (const field of fields) {
    field.type = 'search';
    field.autocomplete = 'off';
  }
  title.enterKeyHint = 'next';
  category.enterKeyHint = isA2Next ? 'go' : 'search';

  const focusOnEmpty = action.matches('.ui-action-btn, .search-btn');
  const firstEmpty = () => fields.find(field => !field.value.trim());
  if (isB2Search) {
    const clearSearchErrors = (keep = null) => {
      for (const field of fields) {
        if (field !== keep) field.removeAttribute('aria-invalid');
      }
    };
    for (const field of fields) {
      field.addEventListener('blur', event => clearSearchErrors(event.relatedTarget));
    }
    container.addEventListener('reset', () => clearSearchErrors());
  } else if (focusOnEmpty) {
    action.addEventListener('click', () => {
      firstEmpty()?.focus({ preventScroll: true });
    });
  }

  function meetsRequirements(field) {
    return field.value.trim().length >= field.minLength && field.value.length <= field.maxLength;
  }

  function validateSearch() {
    const invalid = fields.filter(field => !meetsRequirements(field));
    if (!invalid.length) return true;
    invalid[0].focus({ preventScroll: true });
    for (const field of invalid) field.setAttribute('aria-invalid', 'true');
    return false;
  }

  function syncButton() {
    if (isB2Search) {
      // Keep Search tappable so it can focus the first incomplete bar.
      action.disabled = false;
      for (const field of fields) {
        if (meetsRequirements(field)) field.removeAttribute('aria-invalid');
      }
      return;
    }
    action.disabled = !(focusOnEmpty && firstEmpty()) && !fields.every(meetsRequirements);
  }

  function handleEnter(event) {
    if (event.defaultPrevented || event.isComposing) return;
    const enter = event.type === 'keydown'
      ? event.key === 'Enter' || event.keyCode === 13
      : event.inputType === 'insertLineBreak' || event.inputType === 'insertParagraph';
    if (!enter) return;

    event.preventDefault();
    if (event.repeat) return;
    if (event.currentTarget === title) {
      category.focus({ preventScroll: true });
    } else if (!action.disabled) {
      action.click();
    }
  }

  for (const field of fields) {
    for (const name of ['input', 'change', 'compositionend', 'focus']) {
      field.addEventListener(name, syncButton);
    }
    field.addEventListener('keydown', handleEnter);
    // Some Android keyboards send a line break without an Enter keydown.
    field.addEventListener('beforeinput', handleEnter);
  }
  window.addEventListener('pageshow', syncButton);
  container.addEventListener('reset', () => {
    action.disabled = !focusOnEmpty;
    requestAnimationFrame(syncButton);
  });
  container.addEventListener('submit', event => event.preventDefault());
  syncButton();

  const toggle = container.querySelector('#hideToggleBtn, #toggleEyeBtn, #visibilityToggle');
  const eye = document.getElementById('eyeIcon');
  const eyeOff = document.getElementById('eyeOffIcon');
  const categoryLabel = container.querySelector('label[for="' + category.id + '"]');

  categoryLabel.textContent = 'Category';

  // Hide the chosen category as a whole. Editing it always shows the movie filter.
  category.classList.remove('masked-text', 'is-masked');
  category.setAttribute('aria-label', 'Category');
  const dots = document.createElement('canvas');
  dots.className = 'category-dots';
  dots.setAttribute('aria-hidden', 'true');
  dots.hidden = true;
  category.parentElement.appendChild(dots);
  const pen = dots.getContext('2d');
  const letters = typeof Intl.Segmenter === 'function'
    ? new Intl.Segmenter(undefined, { granularity: 'grapheme' }) : null;
  let hidden = false;
  const bPreview = category.id === 'categoryInput' && !!document.getElementById('categoryPreview');
  let previewEnd = -1;
  let previewTimer;

  // Keep the real search field in charge of editing, selection and horizontal scrolling.
  function drawCategory() {
    if (!hidden || bPreview) return;
    const style = getComputedStyle(category);
    const left = parseFloat(style.paddingLeft);
    const top = parseFloat(style.paddingTop);
    const width = category.clientWidth - left - parseFloat(style.paddingRight);
    const height = category.clientHeight - top - parseFloat(style.paddingBottom);
    if (width <= 0 || height <= 0) return;
    const scale = window.devicePixelRatio || 1;
    dots.style.left = (category.offsetLeft + category.clientLeft + left) + 'px';
    dots.style.top = (category.offsetTop + category.clientTop + top) + 'px';
    dots.style.width = width + 'px';
    dots.style.height = height + 'px';
    const w = Math.round(width * scale);
    const h = Math.round(height * scale);
    if (dots.width !== w) dots.width = w;
    if (dots.height !== h) dots.height = h;
    pen.setTransform(w / width, 0, 0, h / height, 0, 0);
    pen.clearRect(0, 0, width, height);
    pen.font = style.fontWeight + ' ' + style.fontSize + ' ' + style.fontFamily;
    pen.textBaseline = 'middle';
    pen.fillStyle = getComputedStyle(dots).color;
    const radius = category.id === 'bottomBar' ? 3.6 : 3;
    const spacing = parseFloat(style.letterSpacing) || 0;
    const value = category.value;
    let x = -category.scrollLeft;
    let end = 0;
    for (const part of letters ? letters.segment(value) : value) {
      const letter = letters ? part.segment : part;
      end += letter.length;
      const advance = pen.measureText(letter).width + spacing;
      if (x + advance > 0) {
        if (end === previewEnd) {
          pen.fillText(letter, x, height / 2);
        } else {
          pen.beginPath();
          pen.arc(x + advance / 2, height / 2, Math.min(radius, advance * 0.43), 0, Math.PI * 2);
          pen.fill();
        }
      }
      x += advance;
      if (x >= width) break;
    }
  }

  function endPreview() {
    clearTimeout(previewTimer);
    previewEnd = -1;
    drawCategory();
  }

  function displayCategory(requested) {
    hidden = requested && !!pen && category.value.trim().length > 0;
    category.classList.toggle('category-hidden', hidden);
    dots.hidden = !hidden;
    if (!hidden) dots.width = 0;
    endPreview();
    toggle.setAttribute('aria-controls', category.id);
    toggle.setAttribute('aria-pressed', String(hidden));
    toggle.setAttribute('aria-label', hidden ? 'Show category' : 'Hide category');
    if (eye && eyeOff) {
      eye.style.display = hidden ? 'none' : 'block';
      eyeOff.style.display = hidden ? 'block' : 'none';
    } else {
      toggle.textContent = hidden ? 'Show' : 'Hide';
    }
  }

  displayCategory(false);
  // Present the latest typed character at its natural width for one second.
  if (category.id === 'fieldSecond' || bPreview) {
    const preview = document.getElementById('categoryPreview');
    if (preview) {
      const cell = preview.firstElementChild;
      const glyph = cell.firstElementChild;
      let timer;

      function clearPreview() {
        clearTimeout(timer);
        preview.hidden = true;
        glyph.textContent = '';
        preview.removeAttribute('data-prefix');
      }

      function alignPreview() {
        if (preview.hidden) return;
        preview.style.setProperty('--scroll-offset', -category.scrollLeft + 'px');
        glyph.style.setProperty('--fit', Math.min(1, cell.offsetWidth / (glyph.offsetWidth || 1)));
      }

      category.addEventListener('input', (event) => {
        clearPreview();
        if (bPreview && !toggle.checked) return;
        const end = category.selectionStart;
        if (!end || !event.data || !['insertText', 'insertCompositionText', 'insertFromComposition'].includes(event.inputType)) return;
        const beforeCaret = category.value.slice(0, end);
        const units = letters ? letters.segment(beforeCaret) : beforeCaret;
        let count = 0;
        let last = '';
        for (const unit of units) {
          last = letters ? unit.segment : unit;
          count++;
        }
        if (!last || !beforeCaret.endsWith(event.data)) return;
        preview.dataset.prefix = '•'.repeat(count - 1);
        glyph.textContent = last;
        preview.hidden = false;
        alignPreview();
        timer = setTimeout(clearPreview, 1000);
      });
      if (bPreview) toggle.addEventListener('change', clearPreview);
      category.addEventListener('scroll', alignPreview);
      category.addEventListener('blur', clearPreview);
      document.addEventListener('visibilitychange', clearPreview);
    }
  }

  // Keep taps on Hide/Show from moving focus away from the active search field.
  let editing = null;
  function keepKeyboard(event) {
    if (event.button !== 0) return;
    const active = document.activeElement;
    if (active === category || active === title) {
      editing = active;
      event.preventDefault();
    } else if (event.type === 'pointerdown') {
      editing = null;
    }
  }
  toggle.addEventListener('pointerdown', keepKeyboard);
  toggle.addEventListener('mousedown', keepKeyboard);
  toggle.addEventListener('pointercancel', () => { editing = null; });
  toggle.addEventListener('click', (event) => {
    if (event.detail && editing && document.activeElement !== editing) {
      editing.focus({ preventScroll: true });
    }
    editing = null;
    displayCategory(!hidden);
  });
  category.addEventListener('input', (event) => {
    if (!hidden) return;
    if (!category.value.trim()) return displayCategory(false);
    if (bPreview) return;
    clearTimeout(previewTimer);
    previewEnd = -1;
    if (event.data && ['insertText', 'insertCompositionText', 'insertFromComposition'].includes(event.inputType)) {
      previewEnd = category.selectionStart;
      previewTimer = setTimeout(endPreview, 500);
    }
    drawCategory();
  });
  category.addEventListener('blur', endPreview);
  category.addEventListener('scroll', drawCategory);
  if (typeof ResizeObserver === 'function') {
    new ResizeObserver(drawCategory).observe(category);
  } else {
    window.addEventListener('resize', drawCategory);
  }
})();
