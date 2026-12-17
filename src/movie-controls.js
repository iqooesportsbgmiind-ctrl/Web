// Runs in an isolated movie-search frame. No storage, networking or parent messages.
(() => {
  const container = document.querySelector('.ui-stack, .form-wrapper, .ui-wrap');
  const [title, category] = container.querySelectorAll('input');
  const toggle = container.querySelector('#hideToggleBtn, #toggleEyeBtn, #visibilityToggle');
  const action = container.querySelector('.ui-action-btn, .search-btn, #mainBtn');
  const eye = document.getElementById('eyeIcon');
  const eyeOff = document.getElementById('eyeOffIcon');
  const info = container.querySelector('span.input-icon');
  const status = document.createElement('output');
  const categoryLabel = container.querySelector('label[for="' + category.id + '"]');

  categoryLabel.textContent = 'Category';
  for (const field of [title, category]) {
    field.type = 'search';
    field.autocomplete = 'off';
    field.enterKeyHint = 'search';
    field.maxLength = 120;
  }
  action.type = 'button';
  status.setAttribute('role', 'status');
  status.hidden = true;
  container.append(status);

  function notify(message) {
    status.textContent = message;
    status.hidden = false;
    status.scrollIntoView({ block: 'nearest' });
  }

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

  function update() {
    status.hidden = true;
    action.disabled = action.id === 'mainBtn' && !title.value.trim() && !category.value.trim();
  }

  function search(event) {
    event.preventDefault();
    if (!title.value.trim() && !category.value.trim()) {
      title.focus();
      notify('Enter a movie title or category.');
      return;
    }
    notify('Movie search ready. No data sent.');
  }

  displayCategory(false);
  update();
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
  for (const field of [title, category]) {
    field.addEventListener('input', update);
    field.addEventListener('keydown', (event) => {
      if (event.key === 'Enter' && !event.isComposing) search(event);
    });
  }
  action.addEventListener('click', search);
  container.addEventListener('submit', search);
  if (info) {
    const help = document.createElement('button');
    help.type = 'button';
    help.className = info.className;
    help.setAttribute('aria-label', 'Movie search help');
    help.append(...info.childNodes);
    help.addEventListener('click', () => notify('Search by movie, series, episode or category.'));
    info.replaceWith(help);
  }
})();
