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
  let hidden = false;
  category.setAttribute('aria-label', 'Category');
  function displayCategory(requested) {
    const hide = requested && category.value.trim().length > 0;
    hidden = hide;
    category.classList.toggle('category-hidden', hide);
    categoryLabel.textContent = hide ? '•'.repeat(Array.from(category.value).length) : 'Category';
    toggle.setAttribute('aria-controls', category.id);
    toggle.setAttribute('aria-pressed', String(hide));
    toggle.setAttribute('aria-label', hide ? 'Show category' : 'Hide category');
    if (eye && eyeOff) {
      eye.style.display = hide ? 'none' : 'block';
      eyeOff.style.display = hide ? 'block' : 'none';
    } else {
      toggle.textContent = hide ? 'Show' : 'Hide';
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
  toggle.addEventListener('click', () => displayCategory(!hidden));
  category.addEventListener('focus', () => displayCategory(false));
  category.addEventListener('click', () => displayCategory(false));
  category.addEventListener('input', () => displayCategory(false));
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
